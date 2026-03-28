-- Create orders table used by app/cart checkout.
create extension if not exists pgcrypto;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  delivery_address text not null,
  items jsonb not null,
  subtotal numeric(12,2) not null,
  delivery numeric(12,2) not null,
  tax numeric(12,2) not null,
  total numeric(12,2) not null,
  currency text not null default 'GHS',
  status text not null default 'pending',
  tracking_number text,
  tracking_note text,
  shipped_date timestamptz,
  out_for_delivery_date timestamptz,
  delivered_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders
  add column if not exists order_code text;

alter table public.orders
  add column if not exists customer_phone text;

alter table public.orders
  add column if not exists tracking_number text;

alter table public.orders
  add column if not exists tracking_note text;

alter table public.orders
  add column if not exists shipped_date timestamptz;

alter table public.orders
  add column if not exists out_for_delivery_date timestamptz;

alter table public.orders
  add column if not exists delivered_date timestamptz;

alter table public.orders
  add column if not exists updated_at timestamptz;

alter table public.orders
  alter column order_code set default concat('GT-', upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)));

update public.orders
set order_code = concat('GT-', upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)))
where order_code is null;

alter table public.orders
  alter column order_code set not null;

-- Update updated_at automatically on any change
create or replace function update_orders_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists orders_update_timestamp on public.orders;
create trigger orders_update_timestamp
  before update on public.orders
  for each row
  execute function update_orders_updated_at();

create unique index if not exists orders_order_code_key on public.orders(order_code);
create index if not exists orders_customer_email_idx on public.orders(customer_email);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists messages_created_at_idx on public.messages(created_at desc);
create index if not exists messages_is_read_idx on public.messages(is_read);

alter table public.messages enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'messages'
      and policyname = 'messages_insert_public'
  ) then
    create policy messages_insert_public
      on public.messages
      for insert
      to anon, authenticated
      with check (true);
  end if;
end
$$;

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  total_orders integer not null default 0,
  total_spent numeric(12,2) not null default 0,
  last_order_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists customers_last_order_at_idx on public.customers(last_order_at desc);
create index if not exists customers_created_at_idx on public.customers(created_at desc);

alter table public.orders enable row level security;

-- Allow storefront clients (anon/authenticated) to place orders.
do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'orders'
      and policyname = 'orders_insert_public'
  ) then
    create policy orders_insert_public
      on public.orders
      for insert
      to anon, authenticated
      with check (true);
  end if;
end
$$;

-- Optional: allow users to read their own records only after auth is implemented.
-- create policy orders_select_authenticated
--   on public.orders
--   for select
--   to authenticated
--   using (true);

-- Refresh PostgREST schema cache so the REST API sees the new table immediately.
notify pgrst, 'reload schema';
