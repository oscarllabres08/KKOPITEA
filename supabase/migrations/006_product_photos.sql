-- Attach the compressed menu photos. The files live on the site at /product-photos,
-- so this does not use Supabase Storage. Safe to re-run.
-- A product that already has a photo is left alone. A photo cleared in Inventory
-- is stored as an empty string and is also left alone.
-- 16oz and 22oz of the same drink share one photo.

update public.products as p
set image_url = v.image_url
from (values
  ('Signature Cheesu', 'Iced Latte', 'Iced', '/product-photos/iced-latte-signature-cheesu.jpg'),
  ('Mocha Blanca', 'Iced Latte', 'Iced', '/product-photos/iced-latte-mocha-blanca.jpg'),
  ('Caramel Macchiato', 'Iced Latte', 'Iced', '/product-photos/iced-latte-caramel-macchiato.jpg'),
  ('Salted Caramel', 'Iced Latte', 'Iced', '/product-photos/iced-latte-salted-caramel.jpg'),
  ('Chocolate', 'Iced Latte', 'Iced', '/product-photos/iced-latte-chocolate.jpg'),
  ('Matcha Latte', 'Iced Latte', 'Iced', '/product-photos/iced-latte-matcha-latte.jpg'),
  ('Matcha Blanca', 'Iced Latte', 'Iced', '/product-photos/iced-latte-matcha-blanca.jpg'),
  ('Cheesu Pearl', 'Bubble Tea', 'Iced', '/product-photos/bubble-tea-cheesu-pearl.jpg'),
  ('Cookies & Cream', 'Bubble Tea', 'Iced', '/product-photos/bubble-tea-cookies-and-cream.jpg'),
  ('Wintermelon', 'Bubble Tea', 'Iced', '/product-photos/bubble-tea-wintermelon.jpg'),
  ('Okinawa', 'Bubble Tea', 'Iced', '/product-photos/bubble-tea-okinawa.jpg'),
  ('Matcha', 'Bubble Tea', 'Iced', '/product-photos/bubble-tea-matcha.jpg'),
  ('Salted Caramel', 'Bubble Tea', 'Iced', '/product-photos/bubble-tea-salted-caramel.jpg'),
  ('Hokkaido', 'Bubble Tea', 'Iced', '/product-photos/bubble-tea-hokkaido.jpg'),
  ('Chocolate', 'Bubble Tea', 'Iced', '/product-photos/bubble-tea-chocolate.jpg'),
  ('Grapes', 'Fruit Tea', 'Iced', '/product-photos/fruit-tea-grapes.jpg'),
  ('Fuji Apple', 'Fruit Tea', 'Iced', '/product-photos/fruit-tea-fuji-apple.jpg'),
  ('Strawberry', 'Fruit Tea', 'Iced', '/product-photos/fruit-tea-strawberry.jpg'),
  ('Tropical Berries', 'Fruit Tea', 'Iced', '/product-photos/fruit-tea-tropical-berries.jpg'),
  ('Lychee', 'Fruit Tea', 'Iced', '/product-photos/fruit-tea-lychee.jpg'),
  ('Green Apple', 'Fruit Tea', 'Iced', '/product-photos/fruit-tea-green-apple.jpg'),
  ('Lemon', 'Fruit Tea', 'Iced', '/product-photos/fruit-tea-lemon.jpg'),
  ('Coffee Caramel', 'Frappe', 'Iced', '/product-photos/frappe-coffee-caramel.jpg'),
  ('Dark Mocha', 'Frappe', 'Iced', '/product-photos/frappe-dark-mocha.jpg'),
  ('Salted Caramel', 'Frappe', 'Iced', '/product-photos/frappe-salted-caramel.jpg'),
  ('Mocha Blanca', 'Frappe', 'Iced', '/product-photos/frappe-mocha-blanca.jpg'),
  ('Cheesu Coffee', 'Frappe', 'Iced', '/product-photos/frappe-cheesu-coffee.jpg'),
  ('Matcha', 'Frappe', 'Iced', '/product-photos/frappe-matcha.jpg'),
  ('Matcha Blanca', 'Frappe', 'Iced', '/product-photos/frappe-matcha-blanca.jpg'),
  ('Strawberry Cheesu', 'Frappe', 'Iced', '/product-photos/frappe-strawberry-cheesu.jpg'),
  ('Cookies & Cream', 'Frappe', 'Iced', '/product-photos/frappe-cookies-and-cream.jpg'),
  ('Superior Chocolate', 'Frappe', 'Iced', '/product-photos/frappe-superior-chocolate.jpg'),
  ('Original', 'Amerikano', 'Iced', '/product-photos/amerikano-iced-original.jpg'),
  ('Caramel', 'Amerikano', 'Iced', '/product-photos/amerikano-iced-caramel.jpg'),
  ('Chocolate', 'Amerikano', 'Iced', '/product-photos/amerikano-iced-chocolate.jpg'),
  ('Blanca', 'Amerikano', 'Iced', '/product-photos/amerikano-iced-blanca.jpg'),
  ('Barako', 'Amerikano', 'Hot', '/product-photos/amerikano-hot-barako.jpg'),
  ('Choco', 'Amerikano', 'Hot', '/product-photos/amerikano-hot-choco.jpg'),
  ('Cheesu Coffee', 'Amerikano', 'Hot', '/product-photos/amerikano-hot-cheesu-coffee.jpg'),
  ('Caramel', 'Amerikano', 'Hot', '/product-photos/amerikano-hot-caramel.jpg'),
  ('Matcha', 'Amerikano', 'Hot', '/product-photos/amerikano-hot-matcha.jpg'),
  ('Iced Choco', 'Non Caffeine', 'Iced', '/product-photos/non-caffeine-iced-choco.jpg'),
  ('Strawberry Cheesu', 'Non Caffeine', 'Iced', '/product-photos/non-caffeine-strawberry-cheesu.jpg'),
  ('Cookies & Cream', 'Non Caffeine', 'Iced', '/product-photos/non-caffeine-cookies-and-cream.jpg'),
  ('Ube Cheesu', 'Ube Series', 'Iced', '/product-photos/ube-cheesu.jpg'),
  ('Ube Iced Latte', 'Ube Series', 'Iced', '/product-photos/ube-iced-latte.jpg'),
  ('Ube Milk Tea', 'Ube Series', 'Iced', '/product-photos/ube-milk-tea.jpg'),
  ('Ube Frappe', 'Ube Series', 'Iced', '/product-photos/ube-frappe.jpg'),
  ('Hot Ube', 'Ube Series', 'Hot', '/product-photos/ube-hot.jpg'),
  ('Cookie Monster Latte', 'Choco Series', 'Iced', '/product-photos/choco-cookie-monster-latte.jpg'),
  ('Dark Mocha Latte', 'Choco Series', 'Iced', '/product-photos/choco-dark-mocha-latte.jpg'),
  ('Choco Duo Latte', 'Choco Series', 'Iced', '/product-photos/choco-duo-latte.jpg'),
  ('WAFFLY', 'WAFFLY', null, '/product-photos/waffly.jpg')
) as v(name, subcategory, temperature, image_url)
where p.name = v.name
  and p.subcategory = v.subcategory
  and p.temperature is not distinct from v.temperature
  and p.image_url is null;
