-- KKOPI.Tea Management Suite — run once in Supabase SQL Editor.
-- Creates Auth profiles, menu products/add-ons, POS orders and expenses.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'admin' check (role in ('admin','manager','staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'admin')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created_kkopi on auth.users;
create trigger on_auth_user_created_kkopi after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid(); $$;

create or replace function public.is_manager_or_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.current_user_role() in ('admin','manager'), false); $$;

create or replace function public.is_staff_or_above()
returns boolean language sql stable security definer set search_path = public
as $$ select auth.uid() is not null and exists (select 1 from public.profiles where id = auth.uid()); $$;

create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if new.role is distinct from old.role and not public.is_manager_or_admin() then
    raise exception 'Only an administrator or manager can change account roles';
  end if;
  return new;
end; $$;
drop trigger if exists protect_profile_role_kkopi on public.profiles;
create trigger protect_profile_role_kkopi before update on public.profiles
for each row execute procedure public.protect_profile_role();

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Beverage','Food')),
  subcategory text not null,
  temperature text check (temperature in ('Hot','Iced') or temperature is null),
  amount numeric(12,2) not null default 0 check (amount >= 0),
  is_available boolean not null default true,
  track_stock boolean not null default false,
  stock_quantity numeric(12,2) not null default 0 check (stock_quantity >= 0),
  low_stock_threshold numeric(12,2) not null default 5 check (low_stock_threshold >= 0),
  image_url text,
  size_label text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_category_subcategory_check check (
    (category = 'Beverage' and subcategory in ('Iced Latte','Bubble Tea','Fruit Tea','Frappe','Amerikano','Non Caffeine','Ube Series','Choco Series'))
    or (category = 'Food' and subcategory = 'WAFFLY')
  )
);
create index if not exists products_category_idx on public.products(category);
create index if not exists products_available_idx on public.products(is_available);

create table if not exists public.addons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  price numeric(12,2) not null check (price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.addons(name,price) values
 ('Expresso Shot',5),('Pearls',10),('Crystals',10),('Cream Puff',10)
on conflict (name) do update set price=excluded.price;

create table if not exists public.product_addons (
  product_id uuid not null references public.products(id) on delete cascade,
  addon_id uuid not null references public.addons(id) on delete restrict,
  primary key(product_id,addon_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  total numeric(12,2) not null default 0 check (total >= 0),
  payment_method text not null default 'Cash' check (payment_method in ('Cash','GCash','Card','Other')),
  service_type text check (service_type is null or service_type in ('Dine in','Takeout')),
  cash_received numeric(12,2) check (cash_received is null or cash_received >= 0),
  status text not null default 'completed' check (status in ('pending','completed','cancelled','refunded')),
  item_count integer not null default 0 check (item_count >= 0),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists orders_created_at_idx on public.orders(created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  line_total numeric(12,2) not null check (line_total >= 0),
  selected_addons jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Other',
  amount numeric(12,2) not null check (amount > 0),
  expense_date date not null default current_date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists expenses_date_idx on public.expenses(expense_date desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products for each row execute procedure public.set_updated_at();
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.addons enable row level security;
alter table public.product_addons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "profiles read own or manager" on public.profiles;
create policy "profiles read own or manager" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_manager_or_admin());
drop policy if exists "profiles update own safe fields" on public.profiles;
create policy "profiles update own safe fields" on public.profiles for update to authenticated
using (id = auth.uid() or public.is_manager_or_admin())
with check (id = auth.uid() or public.is_manager_or_admin());

-- Authenticated team members can view menu; only managers/admins can change it.
drop policy if exists "products view for team" on public.products;
create policy "products view for team" on public.products for select to authenticated using (public.is_staff_or_above());
drop policy if exists "products manage by managers" on public.products;
create policy "products manage by managers" on public.products for all to authenticated
using (public.is_manager_or_admin()) with check (public.is_manager_or_admin());

drop policy if exists "addons view for team" on public.addons;
create policy "addons view for team" on public.addons for select to authenticated using (public.is_staff_or_above());
drop policy if exists "addons manage by managers" on public.addons;
create policy "addons manage by managers" on public.addons for all to authenticated using (public.is_manager_or_admin()) with check (public.is_manager_or_admin());
drop policy if exists "product addons view for team" on public.product_addons;
create policy "product addons view for team" on public.product_addons for select to authenticated using (public.is_staff_or_above());
drop policy if exists "product addons manage by managers" on public.product_addons;
create policy "product addons manage by managers" on public.product_addons for all to authenticated using (public.is_manager_or_admin()) with check (public.is_manager_or_admin());

-- Team members may create/view sales; only managers/admins may cancel/delete or edit.
drop policy if exists "orders view for team" on public.orders;
create policy "orders view for team" on public.orders for select to authenticated using (public.is_staff_or_above());
drop policy if exists "orders create for team" on public.orders;
create policy "orders create for team" on public.orders for insert to authenticated with check (public.is_staff_or_above() and (created_by is null or created_by = auth.uid()));
drop policy if exists "orders update by managers" on public.orders;
create policy "orders update by managers" on public.orders for update to authenticated using (public.is_manager_or_admin()) with check (public.is_manager_or_admin());
drop policy if exists "orders delete by managers" on public.orders;
create policy "orders delete by managers" on public.orders for delete to authenticated using (public.is_manager_or_admin());

drop policy if exists "order items view for team" on public.order_items;
create policy "order items view for team" on public.order_items for select to authenticated using (public.is_staff_or_above());
drop policy if exists "order items create for team" on public.order_items;
create policy "order items create for team" on public.order_items for insert to authenticated with check (public.is_staff_or_above());
drop policy if exists "order items manage by managers" on public.order_items;
create policy "order items manage by managers" on public.order_items for update to authenticated using (public.is_manager_or_admin()) with check (public.is_manager_or_admin());

drop policy if exists "expenses view by managers" on public.expenses;
create policy "expenses view by managers" on public.expenses for select to authenticated using (public.is_manager_or_admin());
drop policy if exists "expenses create by managers" on public.expenses;
create policy "expenses create by managers" on public.expenses for insert to authenticated with check (public.is_manager_or_admin() and (created_by is null or created_by = auth.uid()));
drop policy if exists "expenses update by managers" on public.expenses;
create policy "expenses update by managers" on public.expenses for update to authenticated using (public.is_manager_or_admin()) with check (public.is_manager_or_admin());
drop policy if exists "expenses delete by managers" on public.expenses;
create policy "expenses delete by managers" on public.expenses for delete to authenticated using (public.is_manager_or_admin());

-- Bootstrap the first administrator after registering: replace the email and run manually.
-- update public.profiles p set role = 'admin'
-- from auth.users u where p.id = u.id and u.email = 'YOUR_ADMIN_EMAIL';
