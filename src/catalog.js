import { supabase } from './admin/supabase.js';

export const BEVERAGE_TYPES = ['Iced Latte','Bubble Tea','Fruit Tea','Frappe','Amerikano','Non Caffeine','Ube Series','Choco Series'];
export const FOOD_TYPES = ['WAFFLY'];
export const CUP_SIZES = ['8oz','16oz','22oz'];
export const sameSize = (label, size) => size==='All' || String(label||'').toLowerCase().replace(/\s+/g,'')===size;
export const money = n => new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:2}).format(Number(n||0));
const CATALOG_PHOTOS = {
  'Iced Latte|Signature Cheesu|Iced': '/product-photos/iced-latte-signature-cheesu.jpg',
  'Iced Latte|Mocha Blanca|Iced': '/product-photos/iced-latte-mocha-blanca.jpg',
  'Iced Latte|Caramel Macchiato|Iced': '/product-photos/iced-latte-caramel-macchiato.jpg',
  'Iced Latte|Salted Caramel|Iced': '/product-photos/iced-latte-salted-caramel.jpg',
  'Iced Latte|Chocolate|Iced': '/product-photos/iced-latte-chocolate.jpg',
  'Iced Latte|Matcha Latte|Iced': '/product-photos/iced-latte-matcha-latte.jpg',
  'Iced Latte|Matcha Blanca|Iced': '/product-photos/iced-latte-matcha-blanca.jpg',
  'Bubble Tea|Cheesu Pearl|Iced': '/product-photos/bubble-tea-cheesu-pearl.jpg',
  'Bubble Tea|Cookies & Cream|Iced': '/product-photos/bubble-tea-cookies-and-cream.jpg',
  'Bubble Tea|Wintermelon|Iced': '/product-photos/bubble-tea-wintermelon.jpg',
  'Bubble Tea|Okinawa|Iced': '/product-photos/bubble-tea-okinawa.jpg',
  'Bubble Tea|Matcha|Iced': '/product-photos/bubble-tea-matcha.jpg',
  'Bubble Tea|Salted Caramel|Iced': '/product-photos/bubble-tea-salted-caramel.jpg',
  'Bubble Tea|Hokkaido|Iced': '/product-photos/bubble-tea-hokkaido.jpg',
  'Bubble Tea|Chocolate|Iced': '/product-photos/bubble-tea-chocolate.jpg',
  'Fruit Tea|Grapes|Iced': '/product-photos/fruit-tea-grapes.jpg',
  'Fruit Tea|Fuji Apple|Iced': '/product-photos/fruit-tea-fuji-apple.jpg',
  'Fruit Tea|Strawberry|Iced': '/product-photos/fruit-tea-strawberry.jpg',
  'Fruit Tea|Tropical Berries|Iced': '/product-photos/fruit-tea-tropical-berries.jpg',
  'Fruit Tea|Lychee|Iced': '/product-photos/fruit-tea-lychee.jpg',
  'Fruit Tea|Green Apple|Iced': '/product-photos/fruit-tea-green-apple.jpg',
  'Fruit Tea|Lemon|Iced': '/product-photos/fruit-tea-lemon.jpg',
  'Frappe|Coffee Caramel|Iced': '/product-photos/frappe-coffee-caramel.jpg',
  'Frappe|Dark Mocha|Iced': '/product-photos/frappe-dark-mocha.jpg',
  'Frappe|Salted Caramel|Iced': '/product-photos/frappe-salted-caramel.jpg',
  'Frappe|Mocha Blanca|Iced': '/product-photos/frappe-mocha-blanca.jpg',
  'Frappe|Cheesu Coffee|Iced': '/product-photos/frappe-cheesu-coffee.jpg',
  'Frappe|Matcha|Iced': '/product-photos/frappe-matcha.jpg',
  'Frappe|Matcha Blanca|Iced': '/product-photos/frappe-matcha-blanca.jpg',
  'Frappe|Strawberry Cheesu|Iced': '/product-photos/frappe-strawberry-cheesu.jpg',
  'Frappe|Cookies & Cream|Iced': '/product-photos/frappe-cookies-and-cream.jpg',
  'Frappe|Superior Chocolate|Iced': '/product-photos/frappe-superior-chocolate.jpg',
  'Amerikano|Original|Iced': '/product-photos/amerikano-iced-original.jpg',
  'Amerikano|Caramel|Iced': '/product-photos/amerikano-iced-caramel.jpg',
  'Amerikano|Chocolate|Iced': '/product-photos/amerikano-iced-chocolate.jpg',
  'Amerikano|Blanca|Iced': '/product-photos/amerikano-iced-blanca.jpg',
  'Amerikano|Barako|Hot': '/product-photos/amerikano-hot-barako.jpg',
  'Amerikano|Choco|Hot': '/product-photos/amerikano-hot-choco.jpg',
  'Amerikano|Cheesu Coffee|Hot': '/product-photos/amerikano-hot-cheesu-coffee.jpg',
  'Amerikano|Caramel|Hot': '/product-photos/amerikano-hot-caramel.jpg',
  'Amerikano|Matcha|Hot': '/product-photos/amerikano-hot-matcha.jpg',
  'Non Caffeine|Iced Choco|Iced': '/product-photos/non-caffeine-iced-choco.jpg',
  'Non Caffeine|Strawberry Cheesu|Iced': '/product-photos/non-caffeine-strawberry-cheesu.jpg',
  'Non Caffeine|Cookies & Cream|Iced': '/product-photos/non-caffeine-cookies-and-cream.jpg',
  'Ube Series|Ube Cheesu|Iced': '/product-photos/ube-cheesu.jpg',
  'Ube Series|Ube Iced Latte|Iced': '/product-photos/ube-iced-latte.jpg',
  'Ube Series|Ube Milk Tea|Iced': '/product-photos/ube-milk-tea.jpg',
  'Ube Series|Ube Frappe|Iced': '/product-photos/ube-frappe.jpg',
  'Ube Series|Hot Ube|Hot': '/product-photos/ube-hot.jpg',
  'Choco Series|Cookie Monster Latte|Iced': '/product-photos/choco-cookie-monster-latte.jpg',
  'Choco Series|Dark Mocha Latte|Iced': '/product-photos/choco-dark-mocha-latte.jpg',
  'Choco Series|Choco Duo Latte|Iced': '/product-photos/choco-duo-latte.jpg',
  'WAFFLY|WAFFLY|': '/product-photos/waffly.jpg',
};
export function productPhoto(product){
  if(!product) return '';
  if(product.image_url==='') return '';
  if(product.image_url) return product.image_url;
  return CATALOG_PHOTOS[`${product.subcategory}|${product.name}|${product.temperature||''}`]||'';
}
export async function loadMenu(){
  if(!supabase) return {products:[], error:'The menu is not connected yet.'};
  const {data, error} = await supabase.from('menu_items').select('id,name,category,subcategory,temperature,amount,size_label,image_url').order('subcategory').order('name');
  if(error) return {products:[], error:'The menu is not available yet.'};
  return {products:data||[], error:''};
}

export function subcategoryTemps(name){
  const temps = new Set();
  Object.keys(CATALOG_PHOTOS).forEach(key=>{
    const [sub,,temp] = key.split('|');
    if(sub===name && temp) temps.add(temp);
  });
  return [...temps];
}
export function typeCover(name){
  const found = Object.entries(CATALOG_PHOTOS).find(([key]) => key.startsWith(name + '|'));
  return found ? found[1] : '';
}
