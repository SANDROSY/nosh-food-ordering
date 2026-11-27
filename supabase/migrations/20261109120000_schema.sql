-- =============================================================================
-- 1. Core schema: enums, tables, foreign keys, indexes.
--    Access control lives in 20261109120100_auth_rls.sql.
--    Money is stored as integer cents; format only at display time.
-- =============================================================================

create type public.user_role      as enum ('customer', 'admin');
create type public.order_status   as enum ('pending', 'in_process', 'delivered', 'rejected', 'cancelled');
create type public.payment_method as enum ('cod', 'card');
create type public.payment_status as enum ('unpaid', 'paid', 'refunded');

-- -----------------------------------------------------------------------------
-- profiles: 1:1 with auth.users. Created by the handle_new_user() trigger.
-- Credentials live in Supabase Auth; there is no password column.
-- -----------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text,                                   -- mirrored from auth.users for the admin users list
  full_name  text check (char_length(full_name) <= 120),
  phone      text check (char_length(phone) <= 30),
  address    text check (char_length(address) <= 500),
  role       public.user_role not null default 'customer',
  status     boolean not null default true,          -- false = blocked
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Catalogue
-- -----------------------------------------------------------------------------
create table public.categories (
  id         bigint generated always as identity primary key,
  name       text not null unique check (char_length(name) between 1 and 80),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

create table public.restaurants (
  id          bigint generated always as identity primary key,
  category_id bigint not null references public.categories (id) on delete restrict,
  name        text not null check (char_length(name) between 1 and 120),
  email       text,
  phone       text,
  url         text,
  open_time   text,
  close_time  text,
  open_days   text,
  address     text,
  image_path  text,                                  -- object key in the restaurant-images bucket
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index restaurants_category_id_idx on public.restaurants (category_id);

create table public.dishes (
  id            bigint generated always as identity primary key,
  restaurant_id bigint not null references public.restaurants (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 120),
  description   text,
  price_cents   integer not null check (price_cents >= 0),
  image_path    text,                                -- object key in the dish-images bucket
  is_available  boolean not null default true,
  created_at    timestamptz not null default now()
);
create index dishes_restaurant_id_idx on public.dishes (restaurant_id);

-- -----------------------------------------------------------------------------
-- Orders: one row per checkout, with line items in order_items.
-- -----------------------------------------------------------------------------
create table public.orders (
  id                bigint generated always as identity primary key,
  user_id           uuid not null references public.profiles (id) on delete restrict,
  status            public.order_status   not null default 'pending',
  payment_method    public.payment_method not null default 'cod',
  payment_status    public.payment_status not null default 'unpaid',
  subtotal_cents    integer not null check (subtotal_cents >= 0),
  delivery_address  text not null check (char_length(delivery_address) between 1 and 500),
  stripe_session_id text unique,
  created_at        timestamptz not null default now()
);
create index orders_user_id_created_at_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status);

create table public.order_items (
  id               bigint generated always as identity primary key,
  order_id         bigint not null references public.orders (id) on delete cascade,
  dish_id          bigint references public.dishes (id) on delete set null,
  title_snapshot   text not null,                    -- title/price frozen at order time
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity         integer not null check (quantity > 0)
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_dish_id_idx on public.order_items (dish_id);

create table public.order_status_history (
  id         bigint generated always as identity primary key,
  order_id   bigint not null references public.orders (id) on delete cascade,
  status     public.order_status not null,
  note       text check (char_length(note) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_status_history_order_id_idx on public.order_status_history (order_id, created_at);
create index order_status_history_created_by_idx on public.order_status_history (created_by);
