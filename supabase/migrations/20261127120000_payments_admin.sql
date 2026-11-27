-- =============================================================================
-- 4. Admin dashboard stats + Stripe payment bookkeeping.
--    Payment functions are callable by the service role only (the Stripe
--    webhook and refund code run server-side with the secret key).
-- =============================================================================

-- admin_dashboard_stats(): one round trip for the admin dashboard tiles.
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'restaurants',   (select count(*) from public.restaurants),
    'dishes',        (select count(*) from public.dishes),
    'categories',    (select count(*) from public.categories),
    'customers',     (select count(*) from public.profiles where role = 'customer'),
    'orders',        (select count(*) from public.orders),
    'pending',       (select count(*) from public.orders where status = 'pending'),
    'in_process',    (select count(*) from public.orders where status = 'in_process'),
    'delivered',     (select count(*) from public.orders where status = 'delivered'),
    'rejected',      (select count(*) from public.orders where status = 'rejected'),
    'cancelled',     (select count(*) from public.orders where status = 'cancelled'),
    'revenue_cents', (select coalesce(sum(subtotal_cents), 0) from public.orders where status = 'delivered')
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- mark_order_paid(order, stripe session, amount) -> outcome
--   'paid'              payment recorded
--   'already_processed' same session seen before (webhook retry)
--   'refund_needed'     recorded, but the order was cancelled/rejected meanwhile
--   'duplicate'         order already paid by another session: refund this one
--   'amount_mismatch'   amount differs from the order total: refund this one
-- Business outcomes are returned, not raised, so Stripe does not retry forever.
-- -----------------------------------------------------------------------------
create or replace function public.mark_order_paid(
  p_order_id     bigint,
  p_session_id   text,
  p_amount_cents bigint
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order not found' using errcode = 'P0002';
  end if;

  if v_order.stripe_session_id = p_session_id then
    return 'already_processed';
  end if;

  if v_order.payment_method <> 'card' or v_order.payment_status <> 'unpaid' then
    return 'duplicate';
  end if;

  if p_amount_cents is distinct from v_order.subtotal_cents::bigint then
    return 'amount_mismatch';
  end if;

  update public.orders
     set payment_status = 'paid', stripe_session_id = p_session_id
   where id = p_order_id;

  insert into public.order_status_history (order_id, status, note)
  values (p_order_id, v_order.status, 'Card payment received');

  if v_order.status in ('cancelled', 'rejected') then
    return 'refund_needed';
  end if;
  return 'paid';
end;
$$;

-- mark_order_refunded(order, note): record a completed Stripe refund.
create or replace function public.mark_order_refunded(p_order_id bigint, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.order_status;
begin
  update public.orders
     set payment_status = 'refunded'
   where id = p_order_id and payment_status = 'paid'
  returning status into v_status;

  if found then
    insert into public.order_status_history (order_id, status, note)
    values (p_order_id, v_status, left(coalesce(nullif(trim(p_note), ''), 'Payment refunded'), 500));
  end if;
end;
$$;

revoke execute on function
  public.admin_dashboard_stats(),
  public.mark_order_paid(bigint, text, bigint),
  public.mark_order_refunded(bigint, text)
from public, anon, authenticated;

grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function
  public.mark_order_paid(bigint, text, bigint),
  public.mark_order_refunded(bigint, text)
to service_role;
