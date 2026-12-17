-- 22oz copies of the 16oz beverages. Price is the current 16oz price plus 10.
-- Ube Series and Frappe are not copied. Re-running does not add a second 22oz row.

insert into public.products (
  name, category, subcategory, temperature, amount, size_label, is_available, image_url
)
select
  p.name,
  p.category,
  p.subcategory,
  p.temperature,
  p.amount + 10,
  '22oz',
  p.is_available,
  p.image_url
from public.products p
where p.category = 'Beverage'
  and lower(replace(p.size_label, ' ', '')) = '16oz'
  and p.subcategory not in ('Ube Series', 'Frappe')
  and not exists (
    select 1
    from public.products existing
    where existing.name = p.name
      and existing.subcategory = p.subcategory
      and existing.temperature is not distinct from p.temperature
      and lower(replace(existing.size_label, ' ', '')) = '22oz'
  );

insert into public.product_addons (product_id, addon_id)
select upsized.id, link.addon_id
from public.products source
join public.products upsized
  on upsized.name = source.name
 and upsized.subcategory = source.subcategory
 and upsized.temperature is not distinct from source.temperature
 and lower(replace(upsized.size_label, ' ', '')) = '22oz'
join public.product_addons link on link.product_id = source.id
join public.addons addon on addon.id = link.addon_id
where source.category = 'Beverage'
  and lower(replace(source.size_label, ' ', '')) = '16oz'
  and source.subcategory not in ('Ube Series', 'Frappe')
  and addon.name <> 'Jumbo Up Size'
on conflict do nothing;
