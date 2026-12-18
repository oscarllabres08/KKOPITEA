-- Let the public website read available menu items only.
-- Stock counts and other admin fields stay off this view.

create or replace view public.menu_items
with (security_invoker = false) as
select
  id,
  name,
  category,
  subcategory,
  temperature,
  amount,
  size_label,
  image_url
from public.products
where is_available = true;

grant select on public.menu_items to anon, authenticated;
