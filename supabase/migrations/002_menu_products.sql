-- Menu from the KKŌPĪ.Tea board. Safe to run once on a database that already has 001.
-- Products stay editable in Inventory. Re-running does not overwrite prices you already changed.

alter table public.products add column if not exists size_label text;

alter table public.products drop constraint if exists products_category_subcategory_check;
alter table public.products add constraint products_category_subcategory_check check (
  (category = 'Beverage' and subcategory in ('Iced Latte','Bubble Tea','Fruit Tea','Frappe','Amerikano','Non Caffeine','Ube Series','Choco Series'))
  or (category = 'Food' and subcategory = 'WAFFLY')
);

update public.addons set name = 'Espresso Shot'
where name = 'Expresso Shot'
  and not exists (select 1 from public.addons where name = 'Espresso Shot');

insert into public.addons (name, price) values ('Jumbo Up Size', 10)
on conflict (name) do update set price = excluded.price;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product images are public" on storage.objects;
create policy "product images are public"
on storage.objects for select
to public
using (bucket_id = 'product-images');

drop policy if exists "managers upload product images" on storage.objects;
create policy "managers upload product images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'product-images' and public.is_manager_or_admin());

drop policy if exists "managers update product images" on storage.objects;
create policy "managers update product images"
on storage.objects for update
to authenticated
using (bucket_id = 'product-images' and public.is_manager_or_admin())
with check (bucket_id = 'product-images' and public.is_manager_or_admin());

drop policy if exists "managers delete product images" on storage.objects;
create policy "managers delete product images"
on storage.objects for delete
to authenticated
using (bucket_id = 'product-images' and public.is_manager_or_admin());

do $seed$
begin
  create temporary table menu_seed (
    name text not null,
    category text not null,
    subcategory text not null,
    temperature text,
    amount numeric not null,
    size_label text
  ) on commit drop;

  insert into menu_seed (name, category, subcategory, temperature, amount, size_label) values
    ('Signature Cheesu','Beverage','Iced Latte','Iced',45,'16oz'),
    ('Mocha Blanca','Beverage','Iced Latte','Iced',45,'16oz'),
    ('Caramel Macchiato','Beverage','Iced Latte','Iced',45,'16oz'),
    ('Salted Caramel','Beverage','Iced Latte','Iced',45,'16oz'),
    ('Chocolate','Beverage','Iced Latte','Iced',45,'16oz'),
    ('Matcha Latte','Beverage','Iced Latte','Iced',45,'16oz'),
    ('Matcha Blanca','Beverage','Iced Latte','Iced',45,'16oz'),
    ('Cheesu Pearl','Beverage','Bubble Tea','Iced',45,'16oz'),
    ('Cookies & Cream','Beverage','Bubble Tea','Iced',45,'16oz'),
    ('Wintermelon','Beverage','Bubble Tea','Iced',45,'16oz'),
    ('Okinawa','Beverage','Bubble Tea','Iced',45,'16oz'),
    ('Matcha','Beverage','Bubble Tea','Iced',45,'16oz'),
    ('Salted Caramel','Beverage','Bubble Tea','Iced',45,'16oz'),
    ('Hokkaido','Beverage','Bubble Tea','Iced',45,'16oz'),
    ('Chocolate','Beverage','Bubble Tea','Iced',45,'16oz'),
    ('Grapes','Beverage','Fruit Tea','Iced',45,'16oz'),
    ('Fuji Apple','Beverage','Fruit Tea','Iced',45,'16oz'),
    ('Strawberry','Beverage','Fruit Tea','Iced',45,'16oz'),
    ('Tropical Berries','Beverage','Fruit Tea','Iced',45,'16oz'),
    ('Lychee','Beverage','Fruit Tea','Iced',45,'16oz'),
    ('Green Apple','Beverage','Fruit Tea','Iced',45,'16oz'),
    ('Lemon','Beverage','Fruit Tea','Iced',45,'16oz'),
    ('Coffee Caramel','Beverage','Frappe','Iced',65,'22oz'),
    ('Dark Mocha','Beverage','Frappe','Iced',65,'22oz'),
    ('Salted Caramel','Beverage','Frappe','Iced',65,'22oz'),
    ('Mocha Blanca','Beverage','Frappe','Iced',65,'22oz'),
    ('Cheesu Coffee','Beverage','Frappe','Iced',65,'22oz'),
    ('Matcha','Beverage','Frappe','Iced',65,'22oz'),
    ('Matcha Blanca','Beverage','Frappe','Iced',65,'22oz'),
    ('Strawberry Cheesu','Beverage','Frappe','Iced',65,'22oz'),
    ('Cookies & Cream','Beverage','Frappe','Iced',65,'22oz'),
    ('Superior Chocolate','Beverage','Frappe','Iced',65,'22oz'),
    ('Original','Beverage','Amerikano','Iced',35,'16oz'),
    ('Caramel','Beverage','Amerikano','Iced',35,'16oz'),
    ('Chocolate','Beverage','Amerikano','Iced',35,'16oz'),
    ('Blanca','Beverage','Amerikano','Iced',35,'16oz'),
    ('Barako','Beverage','Amerikano','Hot',45,'8oz'),
    ('Choco','Beverage','Amerikano','Hot',45,'8oz'),
    ('Cheesu Coffee','Beverage','Amerikano','Hot',45,'8oz'),
    ('Caramel','Beverage','Amerikano','Hot',45,'8oz'),
    ('Matcha','Beverage','Amerikano','Hot',45,'8oz'),
    ('Iced Choco','Beverage','Non Caffeine','Iced',45,'16oz'),
    ('Strawberry Cheesu','Beverage','Non Caffeine','Iced',45,'16oz'),
    ('Cookies & Cream','Beverage','Non Caffeine','Iced',45,'16oz'),
    ('Ube Cheesu','Beverage','Ube Series','Iced',45,'16oz'),
    ('Ube Iced Latte','Beverage','Ube Series','Iced',45,'16oz'),
    ('Ube Milk Tea','Beverage','Ube Series','Iced',45,'16oz'),
    ('Ube Frappe','Beverage','Ube Series','Iced',65,'22oz'),
    ('Hot Ube','Beverage','Ube Series','Hot',45,'8oz'),
    ('Cookie Monster Latte','Beverage','Choco Series','Iced',60,'22oz'),
    ('Dark Mocha Latte','Beverage','Choco Series','Iced',60,'22oz'),
    ('Choco Duo Latte','Beverage','Choco Series','Iced',60,'22oz'),
    ('WAFFLY','Food','WAFFLY',null,45,null);

  insert into public.products (name, category, subcategory, temperature, amount, size_label)
  select s.name, s.category, s.subcategory, s.temperature, s.amount, s.size_label
  from menu_seed s
  where not exists (
    select 1 from public.products p
    where p.name = s.name
      and p.subcategory = s.subcategory
      and p.temperature is not distinct from s.temperature
  );

  insert into public.product_addons (product_id, addon_id)
  select p.id, a.id
  from menu_seed s
  join public.products p
    on p.name = s.name
   and p.subcategory = s.subcategory
   and p.temperature is not distinct from s.temperature
  join public.addons a
    on a.name in ('Espresso Shot','Expresso Shot','Pearls','Crystals','Cream Puff')
  where s.category = 'Beverage'
  on conflict do nothing;

  insert into public.product_addons (product_id, addon_id)
  select p.id, a.id
  from menu_seed s
  join public.products p
    on p.name = s.name
   and p.subcategory = s.subcategory
   and p.temperature is not distinct from s.temperature
  join public.addons a on a.name = 'Jumbo Up Size'
  where s.category = 'Beverage' and s.size_label = '16oz'
  on conflict do nothing;
end
$seed$;
