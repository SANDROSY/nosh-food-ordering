-- =============================================================================
-- 2. Auth wiring, authorisation helpers, Row Level Security, order RPCs.
--    Principle: deny by default, grant the minimum.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- is_admin(): SECURITY DEFINER so policies on profiles don't recurse.
-- Blocked admins (status = false) are not admins.
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status
  );
$$;

-- -----------------------------------------------------------------------------
-- Signup: create the profile. Role is ALWAYS 'customer' here; metadata from the
-- client can never grant admin.
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, phone, address)
  values (
    new.id,
    new.email,
    left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120),
    left(nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), 30),
    left(nullif(trim(new.raw_user_meta_data ->> 'address'), ''), 500)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in sync when a user changes their email.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- -----------------------------------------------------------------------------
-- Privilege-escalation guard: signed-in non-admins cannot change role, status,
-- id or email on any profile (including their own). Requests with no user
-- (SQL editor, service role) are trusted - that is how the first admin is made.
-- -----------------------------------------------------------------------------
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    if new.role   is distinct from old.role
    or new.status is distinct from old.status
    or new.id     is distinct from old.id
    or new.email  is distinct from old.email then
      raise exception 'not allowed to change role, status, id or email'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- -----------------------------------------------------------------------------
-- Order status history: every status change is logged automatically.
-- An optional note is passed through the transaction-local setting app.status_note.
-- -----------------------------------------------------------------------------
create or replace function public.log_order_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, note, created_by)
    values (
      new.id,
      new.status,
      nullif(current_setting('app.status_note', true), ''),
      (select auth.uid())
    );
  end if;
  return new;
end;
$$;

create trigger log_order_status
  after insert or update of status on public.orders
  for each row execute function public.log_order_status();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.categories           enable row level security;
alter table public.restaurants          enable row level security;
alter table public.dishes               enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;

-- Defence in depth on top of RLS: anon only ever reads the catalogue.
revoke all on all tables in schema public from anon;
grant select on public.categories, public.restaurants, public.dishes to anon;

-- profiles: own row or admin. No INSERT policy: rows come from the signup trigger.
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "profiles: update own or admin" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

create policy "profiles: admin delete" on public.profiles
  for delete to authenticated
  using ((select public.is_admin()));

-- categories: public read, admin write
create policy "categories: public read" on public.categories
  for select to anon, authenticated using (true);
create policy "categories: admin insert" on public.categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "categories: admin update" on public.categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "categories: admin delete" on public.categories
  for delete to authenticated using ((select public.is_admin()));

-- restaurants: public sees active ones; admin sees and writes all
create policy "restaurants: public read active" on public.restaurants
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "restaurants: admin insert" on public.restaurants
  for insert to authenticated with check ((select public.is_admin()));
create policy "restaurants: admin update" on public.restaurants
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "restaurants: admin delete" on public.restaurants
  for delete to authenticated using ((select public.is_admin()));

-- dishes: public read for active restaurants (unavailable dishes still listed as sold out)
create policy "dishes: public read" on public.dishes
  for select to anon, authenticated
  using (
    exists (select 1 from public.restaurants r where r.id = restaurant_id and r.is_active)
    or (select public.is_admin())
  );
create policy "dishes: admin insert" on public.dishes
  for insert to authenticated with check ((select public.is_admin()));
create policy "dishes: admin update" on public.dishes
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "dishes: admin delete" on public.dishes
  for delete to authenticated using ((select public.is_admin()));

-- orders: customers read their own. They create and cancel ONLY through
-- place_order() / cancel_order() below, so prices are always computed by the DB.
create policy "orders: read own or admin" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "orders: admin update" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "orders: admin delete" on public.orders
  for delete to authenticated using ((select public.is_admin()));

-- order_items: visible with the parent order; admin-only writes
create policy "order_items: read with order" on public.order_items
  for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
    or (select public.is_admin())
  );
create policy "order_items: admin update" on public.order_items
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "order_items: admin delete" on public.order_items
  for delete to authenticated using ((select public.is_admin()));

-- order_status_history: customers see their own order's timeline
create policy "history: read with order" on public.order_status_history
  for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
    or (select public.is_admin())
  );
create policy "history: admin insert" on public.order_status_history
  for insert to authenticated with check ((select public.is_admin()));
create policy "history: admin delete" on public.order_status_history
  for delete to authenticated using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- place_order(items, address, payment_method) -> order id
-- items: [{"dish_id": 1, "quantity": 2}, ...]
-- Prices come from the dishes table, never from the client.
-- -----------------------------------------------------------------------------
create or replace function public.place_order(
  p_items            jsonb,
  p_delivery_address text,
  p_payment_method   public.payment_method default 'cod'
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := (select auth.uid());
  v_address  text := trim(coalesce(p_delivery_address, ''));
  v_order_id bigint;
  v_cart     jsonb;
  v_lines    int;
  v_found    int;
  v_subtotal bigint;
begin
  if v_uid is null then
    raise exception 'must be signed in' using errcode = '42501';
  end if;

  if not exists (select 1 from public.profiles where id = v_uid and status) then
    raise exception 'account is blocked' using errcode = '42501';
  end if;

  if char_length(v_address) = 0 or char_length(v_address) > 500 then
    raise exception 'delivery address is required (max 500 characters)' using errcode = '22023';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'items must be a non-empty array of at most 50 lines' using errcode = '22023';
  end if;

  -- Every element must be an object with an integer dish_id and quantity 1..99.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where jsonb_typeof(e) <> 'object'
       or jsonb_typeof(e -> 'dish_id') is distinct from 'number'
       or jsonb_typeof(e -> 'quantity') is distinct from 'number'
       or (e ->> 'dish_id')  !~ '^[0-9]{1,15}$'
       or (e ->> 'quantity') !~ '^[0-9]{1,2}$'
       or (e ->> 'quantity')::int < 1
  ) then
    raise exception 'each item needs an integer dish_id and a quantity between 1 and 99' using errcode = '22023';
  end if;

  -- Merge duplicate dish lines.
  select jsonb_agg(jsonb_build_object('dish_id', dish_id, 'quantity', quantity))
    into v_cart
  from (
    select (e ->> 'dish_id')::bigint as dish_id, sum((e ->> 'quantity')::int) as quantity
    from jsonb_array_elements(p_items) e
    group by 1
  ) s;

  if exists (select 1 from jsonb_to_recordset(v_cart) c(dish_id bigint, quantity int) where c.quantity > 99) then
    raise exception 'quantity per dish cannot exceed 99' using errcode = '22023';
  end if;

  v_lines := jsonb_array_length(v_cart);

  select count(*), sum(d.price_cents::bigint * c.quantity)
    into v_found, v_subtotal
  from jsonb_to_recordset(v_cart) c(dish_id bigint, quantity int)
  join public.dishes d      on d.id = c.dish_id and d.is_available
  join public.restaurants r on r.id = d.restaurant_id and r.is_active;

  if v_found <> v_lines then
    raise exception 'one or more dishes are unavailable' using errcode = '22023';
  end if;

  if v_subtotal > 2147483647 then
    raise exception 'order total too large' using errcode = '22023';
  end if;

  perform set_config('app.status_note', 'Order placed', true);

  insert into public.orders (user_id, payment_method, subtotal_cents, delivery_address)
  values (v_uid, p_payment_method, v_subtotal::int, v_address)
  returning id into v_order_id;

  insert into public.order_items (order_id, dish_id, title_snapshot, unit_price_cents, quantity)
  select v_order_id, d.id, d.title, d.price_cents, c.quantity
  from jsonb_to_recordset(v_cart) c(dish_id bigint, quantity int)
  join public.dishes d on d.id = c.dish_id;

  perform set_config('app.status_note', '', true);
  return v_order_id;
end;
$$;

-- cancel_order(id): a customer may cancel their own order while it is pending.
create or replace function public.cancel_order(p_order_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('app.status_note', 'Cancelled by customer', true);

  update public.orders
     set status = 'cancelled'
   where id = p_order_id
     and user_id = (select auth.uid())
     and status = 'pending';

  if not found then
    raise exception 'order not found or can no longer be cancelled' using errcode = 'P0002';
  end if;

  perform set_config('app.status_note', '', true);
end;
$$;

-- set_order_status(id, status, note): admin status change with a note that is
-- shown to the customer in the order timeline.
create or replace function public.set_order_status(
  p_order_id bigint,
  p_status   public.order_status,
  p_note     text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  perform set_config('app.status_note', left(coalesce(trim(p_note), ''), 500), true);

  update public.orders set status = p_status where id = p_order_id;
  if not found then
    raise exception 'order not found' using errcode = 'P0002';
  end if;

  perform set_config('app.status_note', '', true);
end;
$$;

-- -----------------------------------------------------------------------------
-- Function privileges: RPCs callable by signed-in users only.
-- -----------------------------------------------------------------------------
revoke execute on function
  public.is_admin(),
  public.handle_new_user(),
  public.handle_user_email_change(),
  public.guard_profile_update(),
  public.log_order_status(),
  public.place_order(jsonb, text, public.payment_method),
  public.cancel_order(bigint),
  public.set_order_status(bigint, public.order_status, text)
from public, anon;

-- anon needs is_admin() because catalogue policies call it (it returns false for anon).
grant execute on function public.is_admin() to anon, authenticated;

grant execute on function
  public.place_order(jsonb, text, public.payment_method),
  public.cancel_order(bigint),
  public.set_order_status(bigint, public.order_status, text)
to authenticated;
