-- Dine in / takeout and the cash tendered for a sale.
-- Run once in the Supabase SQL editor. Do not edit 001 or 002.

alter table public.orders
  add column if not exists service_type text;

alter table public.orders
  drop constraint if exists orders_service_type_check;

alter table public.orders
  add constraint orders_service_type_check
  check (service_type is null or service_type in ('Dine in', 'Takeout'));

alter table public.orders
  add column if not exists cash_received numeric(12,2);

alter table public.orders
  drop constraint if exists orders_cash_received_check;

alter table public.orders
  add constraint orders_cash_received_check
  check (cash_received is null or cash_received >= 0);
