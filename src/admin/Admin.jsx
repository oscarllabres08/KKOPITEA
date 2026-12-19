import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase, isSupabaseConfigured } from './supabase';
import { BEVERAGE_TYPES, CUP_SIZES, sameSize, productPhoto } from '../catalog.js';
import {
  LayoutDashboard, ShoppingCart, Package, ChartNoAxesCombined, ReceiptText,
  Settings, LogOut, Search, Plus, Menu, X, Moon, Sun, Coffee,
  TrendingUp, CircleDollarSign, ClipboardList, Users, CreditCard,
  ArrowUpRight, Check, Eye, EyeOff, CalendarDays,
  Trash2, Pencil, LockKeyhole, Mail, LoaderCircle, ShoppingBag,
  ChartPie, Wallet, ImagePlus, ChevronUp, ChevronDown, Trophy
} from 'lucide-react';
import './admin.css';

const ADDONS = [{name:'Espresso Shot',price:5},{name:'Pearls',price:10},{name:'Crystals',price:10},{name:'Cream Puff',price:10}];
const WAFFLE_TWISTS = [{name:'Chocolate',price:0},{name:'Caramel',price:0},{name:'Strawberry',price:0},{name:'Ube',price:0}];
function isWaffly(p){return p?.subcategory==='WAFFLY'||p?.name==='WAFFLY'}
const PRODUCT_IMAGE_TYPES = ['image/jpeg','image/png','image/webp'];
const PRODUCT_IMAGE_LIMIT = 2 * 1024 * 1024;
function storageObjectPath(url){
  const marker='/object/public/product-images/';
  const value=String(url||'');
  const at=value.indexOf(marker);
  if(at<0) return '';
  return decodeURIComponent(value.slice(at+marker.length).split('?')[0]);
}
const NAV = [
  {id:'dashboard',label:'Dashboard',icon:LayoutDashboard},
  {id:'pos',label:'POS',icon:ShoppingCart},
  {id:'inventory',label:'Inventory',icon:Package},
  {id:'analytics',label:'Sales & Analytics',icon:ChartNoAxesCombined},
  {id:'expenses',label:'Expenses',icon:ReceiptText},
  {id:'settings',label:'Settings',icon:Settings},
];
const money = n => new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:2}).format(Number(n||0));
const dateLabel = d => { const date = new Date(typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T00:00:00` : d); if (Number.isNaN(date.getTime())) return ''; return `${date.getMonth()+1}/${date.getDate()}/${String(date.getFullYear()).slice(-2)}`; };
const ANALYTICS_RANGES = [
  {id:'today', label:'Today'},
  {id:'week', label:'This week'},
  {id:'month', label:'This month'},
  {id:'year', label:'This year'},
];
const ANALYTICS_PERIODS = ANALYTICS_RANGES.filter(item => item.id !== 'today');
const WEEKDAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const WEEKDAYS_LONG = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTHS_LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function localDateKey(value){
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${d.getFullYear()}-${m}-${day}`;
}
function hourLabel(h){
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h % 12 || 12}${suffix}`;
}
function analyticsBounds(range, now = new Date()){
  const today = localDateKey(now);
  if (range === 'today') return {start:today, end:today, through:today};
  if (range === 'week'){
    const start = new Date(now);
    const day = start.getDay();
    start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
    start.setHours(0,0,0,0);
    const last = new Date(start);
    last.setDate(start.getDate()+6);
    return {start:localDateKey(start), end:localDateKey(last), through:today};
  }
  if (range === 'month'){
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth()+1, 0);
    return {start:localDateKey(start), end:localDateKey(last), through:today};
  }
  const year = now.getFullYear();
  return {start:`${year}-01-01`, end:`${year}-12-31`, through:today};
}
function expenseSpan(range, day){
  if (day) return {start:day, end:day, label:dateLabel(day)};
  const bounds = analyticsBounds(range);
  const label = range==='month'?'This month':range==='year'?'This year':'This week';
  return {start:bounds.start, end:bounds.end, label};
}
function buildAnalytics(range, orders, expenses, day){
  const now = new Date();
  const bounds = day ? {start:day, end:day, through:day} : analyticsBounds(range, now);
  const inPeriod = key => key >= bounds.start && key <= bounds.through;
  const counted = orders.filter(o => o.status !== 'cancelled' && inPeriod(localDateKey(o.created_at)));
  const spent = expenses.filter(e => inPeriod(localDateKey(e.expense_date)));
  const gross = counted.reduce((s,o)=>s+Number(o.total||0),0);
  const expenseTotal = spent.reduce((s,e)=>s+Number(e.amount||0),0);
  const serviceTotal = kind => { const rows = counted.filter(o => (o.service_type||'Dine in')===kind); return {count:rows.length, gross:rows.reduce((s,o)=>s+Number(o.total||0),0)}; };
  const dineIn = serviceTotal('Dine in');
  const takeout = serviceTotal('Takeout');
  const mode = day ? 'day' : range;
  let buckets = [];
  if (mode === 'today' || mode === 'day'){
    const hours = [];
    for (let h=7; h<=21; h++) hours.push(h);
    counted.forEach(o => { const h = new Date(o.created_at).getHours(); if (!hours.includes(h)) hours.push(h); });
    hours.sort((a,b)=>a-b);
    const byHour = Object.fromEntries(hours.map(h => [h, {gross:0, tx:0}]));
    counted.forEach(o => { const h = new Date(o.created_at).getHours(); byHour[h].gross += Number(o.total||0); byHour[h].tx += 1; });
    buckets = hours.map(h => ({key:String(h), label:hourLabel(h), detail:hourLabel(h), gross:byHour[h].gross, expenses:0, tx:byHour[h].tx}));
  } else if (range === 'week'){
    const start = new Date(`${bounds.start}T00:00:00`);
    buckets = WEEKDAYS.map((label, i) => {
      const d = new Date(start);
      d.setDate(start.getDate()+i);
      return {key:localDateKey(d), label, detail:WEEKDAYS_LONG[i], gross:0, expenses:0, tx:0};
    });
  } else if (range === 'month'){
    const lastDay = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
    buckets = Array.from({length:lastDay}, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), i+1);
      return {key:localDateKey(d), label:String(i+1), detail:dateLabel(d), gross:0, expenses:0, tx:0};
    });
  } else {
    buckets = MONTHS.map((label, i) => ({key:String(i+1).padStart(2,'0'), label, detail:MONTHS_LONG[i], gross:0, expenses:0, tx:0}));
  }
  if (mode !== 'today' && mode !== 'day'){
    const index = Object.fromEntries(buckets.map(b => [b.key, b]));
    counted.forEach(o => {
      const key = range === 'year' ? localDateKey(o.created_at).slice(5,7) : localDateKey(o.created_at);
      const bucket = index[key];
      if (!bucket) return;
      bucket.gross += Number(o.total||0);
      bucket.tx += 1;
    });
    spent.forEach(e => {
      const key = range === 'year' ? localDateKey(e.expense_date).slice(5,7) : localDateKey(e.expense_date);
      const bucket = index[key];
      if (bucket) bucket.expenses += Number(e.amount||0);
    });
  }
  const captions = {
    today:'Gross sales by hour. Expenses are recorded by day and shown in the summary.',
    week:'Gross sales and expenses for each day this week',
    month:'Gross sales and expenses for each day this month',
    year:'Gross sales and expenses for each month this year',
  };
  return {
    gross,
    expenses:expenseTotal,
    net:gross-expenseTotal,
    transactions:counted.length,
    dineIn,
    takeout,
    buckets,
    showExpenses:mode!=='today' && mode!=='day',
    caption:day?'Gross sales by hour for the selected date. Expenses for that day are in the summary.':captions[range],
    recent:orders.filter(o => inPeriod(localDateKey(o.created_at))),
    periodName:day?dateLabel(`${day}T00:00:00`):ANALYTICS_RANGES.find(r => r.id===range).label,
  };
}
function barHeight(value, max){
  if (!value || !max) return '0%';
  return `${Math.max(6, Math.round(value / max * 100))}%`;
}
async function loadOrderItems(orderIds){
  const rows = [];
  for (let i = 0; i < orderIds.length; i += 80) {
    const chunk = orderIds.slice(i, i + 80);
    let from = 0;
    while (true) {
      const { data, error } = await supabase.from('order_items').select('order_id, product_id, product_name, quantity, line_total').in('order_id', chunk).range(from, from + 999);
      if (error) throw error;
      rows.push(...(data || []));
      if (!data || data.length < 1000) break;
      from += 1000;
    }
  }
  return rows;
}
function rankBestSellers(items, products){
  const map = new Map();
  items.forEach(item => {
    const key = item.product_id || `name:${item.product_name}`;
    const current = map.get(key) || {key, productId:item.product_id, name:item.product_name, qty:0, sales:0, orders:new Set()};
    current.qty += Number(item.quantity || 0);
    current.sales += Number(item.line_total || 0);
    if (item.order_id) current.orders.add(item.order_id);
    if (!current.name && item.product_name) current.name = item.product_name;
    map.set(key, current);
  });
  return [...map.values()]
    .sort((a, b) => b.qty - a.qty || b.sales - a.sales || String(a.name).localeCompare(String(b.name)))
    .slice(0, 5)
    .map(row => {
      const product = products.find(item => item.id === row.productId);
      return {
        key: row.key,
        name: product?.name || row.name || 'Product',
        detail: [product?.size_label, product?.temperature, product?.subcategory].filter(Boolean).join(' · '),
        photo: productPhoto(product),
        qty: row.qty,
        sales: row.sales,
        orders: row.orders.size,
      };
    });
}
function SalesAnalytics({orders, expenses, products}){
  const [range, setRange] = useState('today');
  const [salesDay, setSalesDay] = useState('');
  const [extraOrders, setExtraOrders] = useState([]);
  const [extraExpenses, setExtraExpenses] = useState([]);
  const [active, setActive] = useState(null);
  const [bestSellers, setBestSellers] = useState([]);
  const [bestStatus, setBestStatus] = useState('loading');
  const salesDayRef = useRef(null);
  useEffect(()=>{
    if(!salesDay||!supabase){setExtraOrders([]);setExtraExpenses([]);return}
    const start=new Date(`${salesDay}T00:00:00`);
    const end=new Date(start);
    end.setDate(end.getDate()+1);
    let ignore=false;
    Promise.all([
      supabase.from('orders').select('*').gte('created_at',start.toISOString()).lt('created_at',end.toISOString()).order('created_at',{ascending:false}),
      supabase.from('expenses').select('*').eq('expense_date',salesDay),
    ]).then(([ordersResult, expensesResult])=>{
      if(ignore) return;
      setExtraOrders(ordersResult.error?[]:(ordersResult.data||[]));
      setExtraExpenses(expensesResult.error?[]:(expensesResult.data||[]));
    });
    return ()=>{ignore=true};
  },[salesDay]);
  const orderSource=salesDay?[...new Map([...orders,...extraOrders].map(o=>[o.id,o])).values()]:orders;
  const expenseSource=salesDay?[...new Map([...expenses,...extraExpenses].map(e=>[e.id,e])).values()]:expenses;
  const view = buildAnalytics(range, orderSource, expenseSource, salesDay);
  const periodOrderKey = view.recent.filter(order => order.status !== 'cancelled').map(order => order.id).sort().join(',');
  useEffect(()=>{
    const ids = periodOrderKey ? periodOrderKey.split(',') : [];
    if (!ids.length || !supabase) {
      setBestSellers([]);
      setBestStatus('ready');
      return;
    }
    let ignore = false;
    setBestStatus('loading');
    loadOrderItems(ids).then(items => {
      if (ignore) return;
      setBestSellers(rankBestSellers(items, products));
      setBestStatus('ready');
    }).catch(() => {
      if (ignore) return;
      setBestSellers([]);
      setBestStatus('error');
    });
    return () => { ignore = true; };
  }, [periodOrderKey, products]);
  const chartMode = salesDay ? 'today' : range;
  const max = Math.max(...view.buckets.map(b => Math.max(b.gross, view.showExpenses ? b.expenses : 0)), 0);
  const hasBars = view.buckets.some(b => b.gross > 0 || b.expenses > 0);
  const featured = view.buckets.find(b => b.key===active) || [...view.buckets].reverse().find(b => b.gross || b.expenses || b.tx) || null;
  const chartStyle = chartMode==='today' || (!salesDay && range==='month')
    ? {gridTemplateColumns:`repeat(${view.buckets.length}, minmax(${!salesDay && range==='month' ? 22 : 34}px, 1fr))`}
    : undefined;
  function openSalesCalendar(){
    const input=salesDayRef.current;
    if(!input) return;
    try{if(input.showPicker) input.showPicker(); else input.click()}catch{input.click()}
  }
  return <>
    <div className="sales-filters">
      <div className={`seg filter-pills filter-fill period-pills${salesDay||range==='today'?' idle':''}`} style={{'--i':Math.max(0,ANALYTICS_PERIODS.findIndex(item=>item.id===range)),'--n':ANALYTICS_PERIODS.length}} role="group" aria-label="Sales period">
        {ANALYTICS_PERIODS.map(item => <button key={item.id} type="button" aria-pressed={!salesDay&&range===item.id} className={!salesDay&&range===item.id?'selected':''} onClick={()=>{setSalesDay('');setRange(item.id);setActive(null)}}>{item.label}</button>)}
      </div>
      <div className="expense-day-row">
        {salesDay&&<span className="sales-day-label">{dateLabel(`${salesDay}T00:00:00`)}</span>}
        <button type="button" className={`sales-day${salesDay?' selected':''}`} aria-pressed={!!salesDay} aria-label={salesDay?`Showing ${dateLabel(`${salesDay}T00:00:00`)}. Pick another date`:'Pick a date'} onClick={openSalesCalendar}><CalendarDays size={18}/></button>
        <input ref={salesDayRef} className="expense-day-input" type="date" value={salesDay} onChange={e=>{setSalesDay(e.target.value);setActive(null)}} aria-label="Sales date"/>
      </div>
    </div>
    <div className="metric-grid analytics-metrics">
      <Metric compact icon={CircleDollarSign} label="Gross" value={money(view.gross)} tone="orange"/>
      <Metric compact icon={TrendingUp} label="Net" value={money(view.net)} tone="purple"/>
      <Metric compact icon={Wallet} label="Expenses" value={money(view.expenses)} tone="blue"/>
      <Metric compact icon={ShoppingBag} label="Transactions" value={view.transactions} tone="green"/>
    </div>
    <div className="service-split">
      <article className="service-card"><span>Dine in</span><strong>{view.dineIn.count}</strong><small>{money(view.dineIn.gross)} · {view.transactions?Math.round(view.dineIn.count/view.transactions*100):0}%</small></article>
      <article className="service-card"><span>Takeout</span><strong>{view.takeout.count}</strong><small>{money(view.takeout.gross)} · {view.transactions?Math.round(view.takeout.count/view.transactions*100):0}%</small></article>
    </div>
    <div className="panel analytics-panel">
      <div className="panel-head">
        <div><h3>{view.periodName}</h3><p>{view.caption}</p></div>
        {view.showExpenses && <div className="chart-legend" aria-hidden="true"><span><i className="gross"/> Gross</span><span><i className="expense"/> Expenses</span></div>}
      </div>
      {!hasBars ? <p className="chart-empty">No sales{view.showExpenses?' or expenses':''} for this {salesDay?'date':'period'}.</p> : <>
        <div className={`analytics-chart ${chartMode}${chartMode==='today'||(!salesDay&&range==='month')?' scroll':''}`} style={chartStyle} role="list" aria-label={view.caption}>
          {view.buckets.map(b => <button type="button" role="listitem" className={`analytics-col${featured?.key===b.key?' active':''}`} key={b.key} aria-label={`${b.detail}: ${b.tx} transaction${b.tx===1?'':'s'}, gross ${money(b.gross)}${view.showExpenses?`, expenses ${money(b.expenses)}, net ${money(b.gross-b.expenses)}`:''}`} aria-pressed={featured?.key===b.key} onClick={()=>setActive(b.key)}>
            <span className="analytics-track">
              <span className="analytics-bar gross" style={{height:barHeight(b.gross, max)}}/>
              {view.showExpenses && <span className="analytics-bar expense" style={{height:barHeight(b.expenses, max)}}/>}
            </span>
            <small>{b.label}</small>
          </button>)}
        </div>
        {featured && <div className="analytics-detail"><b>{featured.detail}</b><span>{featured.tx} transaction{featured.tx===1?'':'s'}</span><span>Gross {money(featured.gross)}</span>{view.showExpenses && <span>Expenses {money(featured.expenses)}</span>}{view.showExpenses && <span>Net {money(featured.gross-featured.expenses)}</span>}</div>}
      </>}
    </div>
    <div className="panel best-seller-panel">
      <div className="panel-head">
        <div>
          <h3>Best sellers</h3>
          <p>Top 5 most ordered products · {view.periodName}</p>
        </div>
        <Trophy size={18} aria-hidden="true"/>
      </div>
      {bestStatus==='loading'&&<p className="chart-empty">Loading best sellers…</p>}
      {bestStatus==='error'&&<p className="chart-empty">Best sellers could not be loaded.</p>}
      {bestStatus==='ready'&&!bestSellers.length&&<p className="chart-empty">No product sales for this {salesDay?'date':'period'}.</p>}
      {bestStatus==='ready'&&bestSellers.length>0&&(
        <ol className="best-seller-list">
          {bestSellers.map((item, index) => {
            const top = bestSellers[0].qty || 1;
            return (
              <li className={`best-seller-row${index===0?' lead':''}`} key={item.key}>
                <span className="best-seller-rank">{index+1}</span>
                <span className="best-seller-photo">{item.photo?<img src={item.photo} alt=""/>:<Coffee size={18}/>}</span>
                <span className="best-seller-copy">
                  <b>{item.name}</b>
                  <small>{item.detail || `${item.orders} order${item.orders===1?'':'s'}`}</small>
                  <i style={{width:`${Math.max(8, Math.round(item.qty / top * 100))}%`}}/>
                </span>
                <span className="best-seller-qty">
                  <strong>{item.qty}</strong>
                  <small>sold</small>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
    <div className="panel">
      <div className="panel-head"><div><h3>Sales</h3><p>{view.periodName}</p></div></div>
      <div className="table-wrap"><table><thead><tr><th>ORDER</th><th>DATE</th><th>ITEMS</th><th>SERVICE</th><th>PAYMENT</th><th className="align-right">CASH</th><th className="align-right">TOTAL</th></tr></thead><tbody>{view.recent.map(o=><tr key={o.id}><td className="order-no">{o.order_number||('#'+String(o.id).slice(-6))}{o.piso_slots>0&&<small className="piso-tag">Piso promo</small>}</td><td className="nowrap">{dateLabel(o.created_at)}</td><td>{o.item_count||'—'}</td><td className="nowrap">{o.service_type||'Dine in'}</td><td>{o.payment_method||'Cash'}</td><td className="align-right">{o.cash_received==null?'—':money(o.cash_received)}</td><td className="align-right nowrap">{money(o.total)}</td></tr>)}{!view.recent.length&&<EmptyRow cols="7" text={salesDay?'No sales for this date':'No sales for this period'}/>}</tbody></table></div>
    </div>
  </>
}

function AuthScreen(){
  const [mode,setMode]=useState('login'); const [email,setEmail]=useState(''); const [password,setPassword]=useState('');
  const [name,setName]=useState(''); const [busy,setBusy]=useState(false); const [error,setError]=useState(''); const [show,setShow]=useState(false); const [notice,setNotice]=useState('');
  async function submit(e){e.preventDefault();setBusy(true);setError('');setNotice('');try{
    if(!isSupabaseConfigured) throw new Error('Add your Supabase URL and anon key to the .env file first.');
    if(mode==='register'){
      const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name}}}); if(error) throw error;
      setNotice(data.session?'Account created. You can now sign in.':'Account created. Check your email to confirm your account, then sign in.');setMode('login');
    } else {const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;}
  }catch(err){setError(err.message||'Something went wrong.')}finally{setBusy(false)}}
  return <div className="auth-wrap"><div className="auth-photo"><div className="auth-photo-content"><div className="brand-mark">K</div><span className="eyebrow">KKŌPĪ.Tea • BUSINESS SUITE</span><h1>Good drinks.<br/><em>Better business.</em></h1><p>Your store operations, beautifully organized.</p><div className="auth-photo-foot">COFFEE · WAFFLE · TEA</div></div></div><div className="auth-panel"><div className="auth-form-wrap"><div className="auth-logo"><span>K</span><div><b>KKŌPĪ.Tea</b><small>Management Suite</small></div></div><div className="auth-heading"><span className="eyebrow">{mode==='login'?'WELCOME BACK':'GET STARTED'}</span><h2>{mode==='login'?'Sign in to your store':'Create your account'}</h2><p>{mode==='login'?'Manage your store from one simple workspace.':'Register your staff account to access the management system.'}</p></div>
    <form onSubmit={submit} className="auth-form">{mode==='register'&&<label>Full name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name"/></label>}<label>Email address<div className="field-icon"><Mail size={17}/><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></div></label><label>Password<div className="field-icon"><LockKeyhole size={17}/><input type={show?'text':'password'} minLength="6" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/><button type="button" className="password-toggle" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
    {error&&<div className="alert error">{error}</div>}{notice&&<div className="alert success">{notice}</div>}<button className="primary-btn auth-submit" disabled={busy}>{busy?<LoaderCircle className="spin" size={18}/>:null}{mode==='login'?'Sign in':'Create account'} <ArrowUpRight size={17}/></button></form>
    <div className="auth-switch">{mode==='login'?"Don't have an account? ":'Already registered? '}<button onClick={()=>{setMode(mode==='login'?'register':'login');setError('');setNotice('')}}>{mode==='login'?'Create account':'Sign in'}</button></div><div className="auth-security"><LockKeyhole size={14}/> Secure sign-in powered by Supabase Auth</div></div></div></div>
}

function canvasBlob(canvas, type, quality){
 return new Promise(resolve=>canvas.toBlob(resolve, type, quality));
}
async function compressProductImage(file){
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1, 720/Math.max(bitmap.width, bitmap.height));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1, Math.round(bitmap.width*scale));
 canvas.height=Math.max(1, Math.round(bitmap.height*scale));
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#ffffff';
 ctx.fillRect(0, 0, canvas.width, canvas.height);
 ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
 bitmap.close?.();
 let quality=0.68;
 let blob=await canvasBlob(canvas, 'image/jpeg', quality);
 while(blob&&blob.size>80*1024&&quality>0.5){
  quality=Math.round((quality-0.06)*100)/100;
  blob=await canvasBlob(canvas, 'image/jpeg', quality);
 }
 if(!blob) throw new Error('Could not read that image.');
 if(blob.size>160*1024) throw new Error('That photo is still too large after resizing. Try a smaller image.');
 return blob;
}
async function uploadProductImage(file){
 const blob=await compressProductImage(file);
 const path=`${crypto.randomUUID()}.jpg`;
 const {error}=await supabase.storage.from('product-images').upload(path, blob, {contentType:'image/jpeg', cacheControl:'31536000', upsert:false});
 if(error) throw new Error(error.message||'Could not upload that photo.');
 return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

function ProductModal({initial,onClose,onSave}){
 const [form,setForm]=useState(()=>{const base={name:'',category:'Beverage',subcategory:'Iced Latte',amount:'',is_available:true,temperature:'Iced',size_label:'',addons:[],...(initial||{})};return {...base,size_label:base.size_label||'',addons:(base.addons||[]).map(name=>name==='Expresso Shot'?'Espresso Shot':name)};});
 const [imageFile,setImageFile]=useState(null);
 const [preview,setPreview]=useState(()=>productPhoto(initial));
 const [imageError,setImageError]=useState('');
 const [cleared,setCleared]=useState(false);
 const [saving,setSaving]=useState(false);
 const set=(k,v)=>setForm(f=>({...f,[k]:v}));
 const beverage=form.category==='Beverage';
 useEffect(()=>{return ()=>{ if(preview.startsWith('blob:')) URL.revokeObjectURL(preview); };},[preview]);
 function onFile(e){
  const file=e.target.files?.[0];
  e.target.value='';
  if(!file) return;
  if(!PRODUCT_IMAGE_TYPES.includes(file.type)){setImageError('Use a JPG, PNG, or WebP image.');return;}
  if(file.size>PRODUCT_IMAGE_LIMIT){setImageError('Image must be 2 MB or smaller.');return;}
  setImageError('');
  setImageFile(file);
  setCleared(false);
  setPreview(URL.createObjectURL(file));
 }
 function removeImage(){setImageFile(null);setPreview('');setCleared(true);setImageError('');}
 async function submit(e){
  e.preventDefault();
  if(imageError||saving) return;
  setSaving(true);
  const result=await onSave({
   ...form,
   amount:Number(form.amount),
   temperature:beverage?(form.temperature||'Iced'):null,
   size_label:(form.size_label||'').trim(),
   imageFile,
   clearImage:cleared&&!imageFile
  });
  if(result?.id) set('id', result.id);
  if(!result?.ok) setSaving(false);
 }
 return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&!saving&&onClose()}><form className="modal-card product-modal" role="dialog" aria-modal="true" aria-labelledby="product-dialog-title" onSubmit={submit}><div className="modal-head"><div><span className="eyebrow">PRODUCT SETUP</span><h3 id="product-dialog-title">{form.id?'Edit product':'Add new product'}</h3></div><button type="button" className="icon-btn" onClick={onClose} disabled={saving} aria-label="Close"><X/></button></div>
 <div className="product-modal-body"><label className="field">Product name<input required autoFocus value={form.name} onChange={e=>set('name',e.target.value)} placeholder="e.g. Caramel Macchiato"/></label>
 <div className="form-grid"><label className="field">Category<select value={form.category} onChange={e=>{const category=e.target.value;set('category',category);set('subcategory',category==='Food'?'WAFFLY':'Iced Latte');}}><option>Beverage</option><option>Food</option></select></label><label className="field">Price (₱)<input type="number" min="0" step="0.01" required value={form.amount} onChange={e=>set('amount',e.target.value)} placeholder="0.00"/></label></div>
 <div className="form-grid"><label className="field">Size<input value={form.size_label} onChange={e=>set('size_label',e.target.value)} placeholder="16oz, optional"/></label>{beverage&&<label className="field">Temperature<select value={form.temperature||'Iced'} onChange={e=>set('temperature',e.target.value)}><option>Iced</option><option>Hot</option></select></label>}</div>
 {beverage?<label className="field">Beverage type<select value={form.subcategory} onChange={e=>set('subcategory',e.target.value)}>{BEVERAGE_TYPES.map(x=><option key={x}>{x}</option>)}</select></label>:<div className="food-note"><Coffee size={18}/> Food uses the WAFFLY subcategory.</div>}
 <div className="image-field">{preview?<img className="image-upload-preview" src={preview} alt="Product preview"/>:<div className="image-upload-empty">No photo</div>}<div className="image-meta"><span className="field-title">Product photo</span><small>JPG, PNG, or WebP · compressed</small>{imageError?<p className="alert error" role="alert">{imageError}</p>:<p className="image-hint">{preview?'Replace or remove this photo.':'Optional. A new photo is compressed before it is saved.'}</p>}</div><div className="image-upload-actions"><label className="secondary-btn file-btn"><ImagePlus size={16}/>{preview?'Change photo':'Upload photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile}/></label>{preview?<button type="button" className="secondary-btn image-remove-btn" onClick={removeImage}><Trash2 size={16}/>Remove</button>:null}</div></div>
 <label className="availability-row"><span><b>Available for sale</b><small>Customers can order this product.</small></span><input type="checkbox" checked={form.is_available} onChange={e=>set('is_available',e.target.checked)}/></label></div>
 <div className="modal-actions"><button type="button" className="secondary-btn" onClick={onClose} disabled={saving}>Cancel</button><button className="primary-btn" disabled={saving||!!imageError}>{saving?<LoaderCircle className="spin" size={16}/>:null}{form.id?'Save changes':'Add product'}</button></div></form></div>
}

function adminSection(){const id=window.location.hash.slice(1);return NAV.some(item=>item.id===id)?id:'dashboard'}
export default function Admin(){
 const [session,setSession]=useState(undefined);const [profile,setProfile]=useState(null);const [section,setSection]=useState(adminSection);const [mobileNav,setMobileNav]=useState(false);const [dark,setDark]=useState(localStorage.getItem('kkopi-admin-theme')==='dark');
 const [products,setProducts]=useState([]);const [orders,setOrders]=useState([]);const [expenses,setExpenses]=useState([]);const [loading,setLoading]=useState(false);const [error,setError]=useState('');const [toast,setToast]=useState(null);const [search,setSearch]=useState('');const [filter,setFilter]=useState('All');const [drinkType,setDrinkType]=useState('All');const [serve,setServe]=useState('All');const [sizeFilter,setSizeFilter]=useState('All');const [productModal,setProductModal]=useState(null);const [pendingDelete,setPendingDelete]=useState(null);const [expenseForm,setExpenseForm]=useState(false);const [expenseDraft,setExpenseDraft]=useState({title:'',category:'Supplies',amount:'',expense_date:new Date().toISOString().slice(0,10),notes:''});const [expenseRange,setExpenseRange]=useState('week');const [expenseDay,setExpenseDay]=useState('');const expenseDayRef=useRef(null);
 useEffect(()=>{if(!supabase){setSession(null);return}supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{document.documentElement.dataset.adminTheme=dark?'dark':'light';localStorage.setItem('kkopi-admin-theme',dark?'dark':'light')},[dark]);
 useEffect(()=>{window.scrollTo(0,0);const next=`#${section}`;if(window.location.hash!==next)history.replaceState(null,'',`${window.location.pathname}${window.location.search}${next}`)},[section]);
 useEffect(()=>{function onKey(e){if(e.key!=='Escape')return;if(pendingDelete)setPendingDelete(null);else if(productModal)setProductModal(null);else if(expenseForm)setExpenseForm(false);else if(mobileNav)setMobileNav(false)}window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[pendingDelete,productModal,expenseForm,mobileNav]);
 useEffect(()=>{if(session?.user){loadProfile();loadData()}},[session]);
 async function loadProfile(){const {data}=await supabase.from('profiles').select('*').eq('id',session.user.id).maybeSingle();setProfile(data)}
 async function loadData(){setLoading(true);setError('');const yearStart=new Date(new Date().getFullYear(),0,1);const yearKey=localDateKey(yearStart);const [p,o,e]=await Promise.all([supabase.from('products').select('*, product_addons(addon_id, addons(id,name,price))').order('created_at',{ascending:false}),supabase.from('orders').select('*').gte('created_at',yearStart.toISOString()).order('created_at',{ascending:false}).limit(5000),supabase.from('expenses').select('*').gte('expense_date',yearKey).order('expense_date',{ascending:false}).limit(5000)]);if(p.error)setError(p.error.message);else setProducts(p.data||[]);if(!o.error)setOrders(o.data||[]);if(!e.error)setExpenses(e.data||[]);setLoading(false)}
 async function saveProduct(d){let productId=d.id||null;try{const {imageFile,clearImage,...payload}=d;const name=(payload.name||'').trim();if(!name) throw new Error('Enter a product name.');const row={name,category:payload.category,subcategory:payload.subcategory,amount:payload.amount,is_available:payload.is_available,temperature:payload.category==='Beverage'?(payload.temperature||'Iced'):null,size_label:(payload.size_label||'').trim()||null};const previousUrl=productId?products.find(p=>p.id===productId)?.image_url:'';if(imageFile) row.image_url=await uploadProductImage(imageFile);else if(clearImage) row.image_url='';if(productId){const {data,error}=await supabase.from('products').update(row).eq('id',productId).select().single();if(error) throw error;productId=data.id}else{const {data,error}=await supabase.from('products').insert(row).select().single();if(error) throw error;productId=data.id}const oldPath=storageObjectPath(previousUrl);if(oldPath&&oldPath!==storageObjectPath(row.image_url)) supabase.storage.from('product-images').remove([oldPath]);setProductModal(null);notify('Product saved');loadData();return {ok:true,id:productId}}catch(e){const message=/row-level security/i.test(e.message||'')?'This account cannot change products yet. In the Supabase SQL editor, run: update public.profiles set role = \'admin\' where role = \'staff\';':(e.message||'Could not save the product.');notify(message,true);return {ok:false,id:productId}}}
 async function deleteProduct(id){const {error}=await supabase.from('products').delete().eq('id',id);setPendingDelete(null);if(error)notify(error.message,true);else{notify('Product deleted');loadData()}}
 async function toggleAvailable(p){const {error}=await supabase.from('products').update({is_available:!p.is_available}).eq('id',p.id);if(error)notify(error.message,true);else setProducts(rows=>rows.map(x=>x.id===p.id?{...x,is_available:!x.is_available}:x))}
 async function saveExpense(e){e.preventDefault();const {error}=await supabase.from('expenses').insert({...expenseDraft,amount:Number(expenseDraft.amount),created_by:session.user.id});if(error)notify(error.message,true);else{setExpenseForm(false);setExpenseDraft({title:'',category:'Supplies',amount:'',expense_date:new Date().toISOString().slice(0,10),notes:''});notify('Expense recorded');loadData()}}
 function notify(s,isError=false){setToast({text:s,error:!!isError});setTimeout(()=>setToast(null),3500)}
 const today=new Date().toISOString().slice(0,10);const hour=new Date().getHours();const hello=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';const completed=orders.filter(o=>o.status!=='cancelled');const todayExpenses=expenses.filter(e=>e.expense_date===today).reduce((s,e)=>s+Number(e.amount||0),0);const storeToday=localDateKey(new Date());const storeYesterdayDate=new Date();storeYesterdayDate.setDate(storeYesterdayDate.getDate()-1);const storeYesterday=localDateKey(storeYesterdayDate);const salesOn=key=>completed.filter(o=>localDateKey(o.created_at)===key);const grossIncome=salesOn(storeToday).reduce((s,o)=>s+Number(o.total||0),0);const yesterdayIncome=salesOn(storeYesterday).reduce((s,o)=>s+Number(o.total||0),0);const dashExpenses=expenses.filter(e=>localDateKey(e.expense_date)===storeToday).reduce((s,e)=>s+Number(e.amount||0),0);const netIncome=grossIncome-dashExpenses;const ordersTodayCount=salesOn(storeToday).length;const incomeChange=yesterdayIncome>0?((grossIncome-yesterdayIncome)/yesterdayIncome)*100:(grossIncome>0?100:0);const lowStock=products.filter(p=>p.track_stock&&Number(p.stock_quantity||0)<=Number(p.low_stock_threshold||5)).length;const week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const key=d.toISOString().slice(0,10);const total=completed.filter(o=>String(o.created_at).slice(0,10)===key).reduce((s,o)=>s+Number(o.total||0),0);return {key,total,label:String(d.getDate())};});const weekMax=Math.max(...week.map(d=>d.total),0);const weekTotal=week.reduce((s,d)=>s+d.total,0);
 const typePool=filter==='All'?products:products.filter(p=>p.category===filter);const typeKnown=filter==='Food'?[]:BEVERAGE_TYPES;const typeOptions=[...typeKnown.filter(name=>typePool.some(p=>p.subcategory===name)),...new Set(typePool.map(p=>p.subcategory).filter(name=>name&&!typeKnown.includes(name)))];const filteredProducts=products.filter(p=>{if(filter!=='All'&&p.category!==filter)return false;if(drinkType!=='All'&&p.subcategory!==drinkType)return false;if(drinkType==='Amerikano'&&serve!=='All'&&p.temperature!==serve)return false;if(!sameSize(p.size_label,sizeFilter))return false;return `${p.name} ${p.subcategory}`.toLowerCase().includes(search.toLowerCase())});function chooseCategory(next){setFilter(next);setDrinkType('All');setServe('All');setSizeFilter('All')}function chooseType(next){setDrinkType(next);if(next!=='Amerikano')setServe('All')}
 const expenseWindow=expenseSpan(expenseRange,expenseDay);const shownExpenses=expenses.filter(e=>{const key=localDateKey(e.expense_date);return key>=expenseWindow.start&&key<=expenseWindow.end});const shownExpenseTotal=shownExpenses.reduce((s,e)=>s+Number(e.amount||0),0);
 if(session===undefined)return <div className="admin-loading"><LoaderCircle className="spin"/> Checking session…</div>;
 if(!session)return <AuthScreen/>;
 if(!isSupabaseConfigured)return <AuthScreen/>;
 return <div className="admin-shell"><aside className={`admin-sidebar ${mobileNav?'open':''}`}><div className="side-brand"><div className="brand-mark small">K</div><div><b>KKŌPĪ.Tea</b><small>MANAGEMENT SUITE</small></div><button type="button" className="icon-btn side-close" aria-label="Close menu" onClick={()=>setMobileNav(false)}><X/></button></div><div className="store-switch"><div className="store-avatar">K</div><div><b>San Antonio Branch</b><small>Current store</small></div></div><div className="side-label">WORKSPACE</div><nav className="side-nav">{NAV.map(item=><button key={item.id} type="button" aria-current={section===item.id?'page':undefined} className={section===item.id?'active':''} onClick={()=>{setSection(item.id);setMobileNav(false)}}><item.icon size={18}/><span>{item.label}</span></button>)}</nav><div className="sidebar-bottom"><button type="button" className="secondary-btn signout-btn sidebar-logout" onClick={()=>supabase.auth.signOut()}><LogOut size={16}/> Log out</button></div></aside>
 <main className="admin-main"><header className="admin-topbar"><div className="top-left"><button type="button" className="icon-btn mobile-menu" aria-label="Open menu" onClick={()=>setMobileNav(true)}><Menu/></button><div><span className="eyebrow">KKŌPĪ.TEA / WORKSPACE</span><h1>{NAV.find(n=>n.id===section)?.label}</h1></div></div><div className="top-actions"><div className="today-chip"><CalendarDays size={15}/>{dateLabel(new Date())}</div><button type="button" className="icon-btn" aria-label={dark?'Switch to light mode':'Switch to dark mode'} aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div></header>
 <div key={section} className="admin-content page-transition">{error&&<div className="alert error">{error} <button onClick={loadData}>Retry</button></div>}{loading&&<div className="loading-line"><LoaderCircle className="spin" size={16}/> Syncing store data…</div>}
 {section==='dashboard'&&<><div className="welcome-row"><div><span className="eyebrow">STORE OVERVIEW</span><h2>{hello}, {profile?.full_name?.split(' ')[0]||'there'}</h2><p>Today's sales, menu, and spending in one view.</p></div><button className="primary-btn" onClick={()=>setSection('pos')}><Plus size={17}/> New sale</button></div>{lowStock>0&&<div className="alert warn">{lowStock} product{lowStock===1?' is':'s are'} at or below the low-stock line.</div>}<div className="dash-metrics"><DashCard icon={CreditCard} label="Gross income" value={money(grossIncome)} tone="gross" change={incomeChange}/><DashCard icon={CircleDollarSign} label="Expenses" value={money(dashExpenses)} tone="expense" note="Recorded today"/><DashCard icon={TrendingUp} label="Net income" value={money(netIncome)} tone="net" note="After today's expenses"/><DashCard icon={ShoppingBag} label="Orders today" value={ordersTodayCount} tone="orders" note="Completed sales"/></div><div className="dashboard-grid"><section className="panel sales-panel"><div className="panel-head"><div><h3>This week</h3><p>Completed sales for the last 7 days</p></div><button className="text-btn" onClick={()=>setSection('analytics')}>View analytics <ArrowUpRight size={15}/></button></div><div className="sales-highlight"><div><small>Last 7 days</small><strong>{money(weekTotal)}</strong></div>{weekMax===0?<p className="chart-empty">No completed sales this week.</p>:<div className="week-chart" role="img" aria-label="Sales for the last 7 days">{week.map(d=><div className="week-col" key={d.key} title={money(d.total)}><span className="week-track"><span className="week-bar" style={{height:d.total?`${Math.max(8,Math.round(d.total/weekMax*100))}%`:'0%'}}/></span><small>{d.label}</small></div>)}</div>}</div><div className="table-wrap"><table><thead><tr><th>ORDER</th><th>DATE</th><th>SERVICE</th><th>PAYMENT</th><th className="align-right">TOTAL</th></tr></thead><tbody>{orders.slice(0,5).map(o=><tr key={o.id}><td className="order-no">{o.order_number||('#'+String(o.id).slice(-6))}</td><td className="nowrap">{dateLabel(o.created_at)}</td><td className="nowrap">{o.service_type||'Dine in'}</td><td><span className="status-pill method">{o.payment_method||'Cash'}</span></td><td className="align-right nowrap">{money(o.total)}</td></tr>)}{!orders.length&&<EmptyRow cols="5" text="No sales recorded yet"/>}</tbody></table></div></section><section className="panel quick-panel"><div className="panel-head"><div><h3>Quick actions</h3><p>Common store tasks</p></div></div><div className="quick-actions"><Quick icon={ShoppingCart} title="Start a sale" sub="Open point of sale" onClick={()=>setSection('pos')}/><Quick icon={Package} title="Add a product" sub="Update your menu" onClick={()=>{setProductModal(null);setSection('inventory');setProductModal({})}}/><Quick icon={ReceiptText} title="Record expense" sub="Log store spending" onClick={()=>setExpenseForm(true)}/><Quick icon={ChartPie} title="View reports" sub="Track store performance" onClick={()=>setSection('analytics')}/></div></section></div><div className="panel inventory-snapshot"><div className="panel-head"><div><h3>Menu snapshot</h3><p>Your recently added products</p></div><button className="text-btn" onClick={()=>setSection('inventory')}>Manage inventory <ArrowUpRight size={15}/></button></div><div className="snapshot-list">{products.slice(0,4).map(p=><div className="snapshot-item" key={p.id}><div className="product-thumb">{productPhoto(p)?<img src={productPhoto(p)} alt=""/>:<Coffee size={19}/>}</div><span><b>{p.name}</b><small>{p.subcategory||p.category}</small></span><strong>{money(p.amount)}</strong><span className={`status-pill ${p.is_available?'on':'off'}`}>{p.is_available?'Available':'Hidden'}</span></div>)}{!products.length&&<div className="empty-state">Add your first product to start building your menu.</div>}</div></div></>}
 {section==='inventory'&&<><div className="inv-toolbar"><div className="inv-search-row"><div className="search-box"><Search size={17}/><input aria-label="Search products" placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button type="button" className="icon-btn" aria-label="Clear search" onClick={()=>setSearch('')}><X size={15}/></button>}</div><button className="primary-btn inv-add-btn" onClick={()=>setProductModal({})}><Plus size={17}/><span>Add <span className="inv-add-rest">product</span></span></button></div><div className="seg inv-cats" style={{'--i':['All','Beverage','Food'].indexOf(filter),'--n':3}} role="group" aria-label="Product category">{[['All','All'],['Beverage','Beverages'],['Food','Food']].map(([value,label])=><button key={value} type="button" aria-pressed={filter===value} className={filter===value?'selected':''} onClick={()=>chooseCategory(value)}>{label}</button>)}</div><div className="tool-split"><TypeMenu label="Product type" value={typeOptions.includes(drinkType)?drinkType:'All'} options={typeOptions} onChange={chooseType}/><div className={`seg inv-cats size-pills${CUP_SIZES.includes(sizeFilter)?'':' idle'}`} style={{'--i':Math.max(0,CUP_SIZES.indexOf(sizeFilter)),'--n':CUP_SIZES.length}} role="group" aria-label="Cup size">{CUP_SIZES.map(value=><button key={value} type="button" aria-pressed={sizeFilter===value} className={sizeFilter===value?'selected':''} onClick={()=>setSizeFilter(sizeFilter===value?'All':value)}>{value}</button>)}</div></div>{drinkType==='Amerikano'&&<div className="seg inv-cats inv-serve" style={{'--i':['All','Iced','Hot'].indexOf(serve),'--n':3}} role="group" aria-label="Amerikano temperature">{['All','Iced','Hot'].map(value=><button key={value} type="button" aria-pressed={serve===value} className={serve===value?'selected':''} onClick={()=>setServe(value)}>{value}</button>)}</div>}</div><div className="stock-list" key={`${filter}-${drinkType}-${serve}-${sizeFilter}`}><div className="stock-head"><span/><span>Product</span><span>Subcategory</span><span>Category</span><span>Temp</span><span>Price</span><span>Stock</span><span>Status</span><span/></div>{filteredProducts.map(p=>{const tracked=!!p.track_stock;const qty=Number(p.stock_quantity||0);const low=tracked&&qty>0&&qty<=Number(p.low_stock_threshold||5);const stockText=tracked?(qty<=0?'Out':low?'Low':String(qty)):'—';return <article className="stock-row" key={p.id}><span className="stock-photo">{productPhoto(p)?<img src={productPhoto(p)} alt=""/>:<span className="stock-icon"><Coffee size={16}/></span>}</span><b className="stock-name">{p.name}{p.size_label?<small>{p.size_label}</small>:null}</b><div className="stock-details"><span className="stock-sub">{p.subcategory||'—'}</span><span className="stock-cat">{p.category||'—'}</span><span className="stock-temp">{p.temperature||'—'}</span><b className="stock-price">{money(p.amount)}</b><span className={`stock-qty${low?' low':''}${tracked&&qty<=0?' out':''}`}>{stockText}</span><button type="button" className={`status-pill stock-avail ${p.is_available?'on':'off'}`} onClick={()=>toggleAvailable(p)}>{p.is_available?'Available':'Hidden'}</button></div><div className="stock-actions"><button type="button" className="icon-btn mini" aria-label={`Edit ${p.name}`} onClick={()=>setProductModal({...p,addons:(p.product_addons||[]).map(x=>x.addons?.name).filter(Boolean)})}><Pencil size={15}/></button><button type="button" className="icon-btn mini danger" onClick={()=>setPendingDelete(p)} aria-label={`Delete ${p.name}`}><Trash2 size={15}/></button></div></article>})}{!filteredProducts.length&&<div className="empty-state wide">{products.length?'Nothing matches this search.':'No products yet. Add a drink or waffle to start the menu.'}{products.length&&(search||filter!=='All'||drinkType!=='All')?<button type="button" className="text-btn" onClick={()=>{setSearch('');chooseCategory('All')}}>Clear filters</button>:null}</div>}</div></>}
 {section==='pos'&&<POS products={products} onDone={loadData} notify={notify} userId={session.user.id} menuOpen={mobileNav}/>}
 {section==='analytics'&&<SalesAnalytics orders={orders} expenses={expenses} products={products}/>}
 {section==='expenses'&&<><div className="section-intro"><div><span className="eyebrow">COST CONTROL</span><h2>Expenses</h2><p>Track supplies, rent and day-to-day spending.</p></div><button className="primary-btn" onClick={()=>setExpenseForm(true)}><Plus size={17}/> Add expense</button></div><div className="expense-filters"><div className={`seg expense-periods${expenseDay?' idle':''}`} style={{'--i':Math.max(0,['week','month','year'].indexOf(expenseRange)),'--n':3}} role="group" aria-label="Expense period">{[{id:'week',label:'This week'},{id:'month',label:'This month'},{id:'year',label:'This year'}].map(item=><button key={item.id} type="button" aria-pressed={!expenseDay&&expenseRange===item.id} className={!expenseDay&&expenseRange===item.id?'selected':''} onClick={()=>{setExpenseRange(item.id);setExpenseDay('')}}>{item.label}</button>)}</div><div className="expense-day-row">{expenseDay&&<small>{dateLabel(expenseDay)}</small>}<button type="button" className={`expense-day${expenseDay?' selected':''}`} aria-label={expenseDay?`Showing ${dateLabel(expenseDay)}. Pick another date`:'Pick a date'} onClick={()=>{const input=expenseDayRef.current;if(!input)return;try{if(input.showPicker)input.showPicker();else input.click()}catch{input.click()}}}><CalendarDays size={18}/></button><input ref={expenseDayRef} className="expense-day-input" type="date" value={expenseDay} onChange={e=>setExpenseDay(e.target.value)} aria-label="Expense date"/></div></div><div className="metric-grid expense-metrics"><Metric icon={Wallet} label={expenseWindow.label} value={money(shownExpenseTotal)} tone="orange"/><Metric icon={CalendarDays} label="Today's expenses" value={money(todayExpenses)} tone="blue"/><Metric icon={ClipboardList} label="Expense entries" value={shownExpenses.length} tone="purple"/></div><div className="panel"><div className="panel-head"><div><h3>Expense history</h3><p>{expenseWindow.label}</p></div></div><div className="table-wrap"><table><thead><tr><th>DESCRIPTION</th><th>CATEGORY</th><th>DATE</th><th className="align-right">AMOUNT</th></tr></thead><tbody>{shownExpenses.map(e=><tr key={e.id}><td><b>{e.title}</b><small className="table-sub">{e.notes}</small></td><td>{e.category}</td><td>{dateLabel(e.expense_date)}</td><td className="align-right"><b>{money(e.amount)}</b></td></tr>)}{!shownExpenses.length&&<EmptyRow cols="4" text={expenses.length?'No expenses in this period.':'No expenses recorded'}/>}</tbody></table></div></div></>}
 {section==='settings'&&<SettingsPage profile={profile} session={session} dark={dark} setDark={setDark} notify={notify}/>}
 </div><footer className="admin-footer">© {new Date().getFullYear()} KKŌPĪ.Tea Management Suite <span>Made for better store days.</span></footer></main>
 {mobileNav&&<div className="sidebar-scrim" onClick={()=>setMobileNav(false)}/>}{productModal&&<ProductModal initial={productModal.id?productModal:null} onClose={()=>setProductModal(null)} onSave={saveProduct}/>}{expenseForm&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setExpenseForm(false)}><form className="modal-card" role="dialog" aria-modal="true" onSubmit={saveExpense}><div className="modal-head"><div><span className="eyebrow">COST CONTROL</span><h3>Record an expense</h3></div><button type="button" className="icon-btn" aria-label="Close" onClick={()=>setExpenseForm(false)}><X/></button></div><label>Description<input required value={expenseDraft.title} onChange={e=>setExpenseDraft({...expenseDraft,title:e.target.value})} placeholder="e.g. Milk and coffee beans"/></label><div className="form-grid"><label>Category<select value={expenseDraft.category} onChange={e=>setExpenseDraft({...expenseDraft,category:e.target.value})}>{['Supplies','Ingredients','Rent','Utilities','Payroll','Maintenance','Marketing','Other'].map(x=><option key={x} value={x}>{x}</option>)}</select></label><label>Amount (₱)<input required type="number" min="0.01" step="0.01" value={expenseDraft.amount} onChange={e=>setExpenseDraft({...expenseDraft,amount:e.target.value})}/></label></div><label>Date<input type="date" required value={expenseDraft.expense_date} onChange={e=>setExpenseDraft({...expenseDraft,expense_date:e.target.value})}/></label><label>Notes (optional)<textarea value={expenseDraft.notes} onChange={e=>setExpenseDraft({...expenseDraft,notes:e.target.value})}/></label><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setExpenseForm(false)}>Cancel</button><button className="primary-btn">Save expense</button></div></form></div>}{pendingDelete&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setPendingDelete(null)}><div className="modal-card" role="dialog" aria-modal="true"><div className="modal-head"><div><span className="eyebrow">REMOVE FROM MENU</span><h3>Delete {pendingDelete.name}?</h3></div><button type="button" className="icon-btn" aria-label="Close" onClick={()=>setPendingDelete(null)}><X/></button></div><p className="confirm-copy">The product leaves the menu and the POS. Past sales stay in your records.</p><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setPendingDelete(null)}>Keep product</button><button type="button" className="primary-btn danger-btn" onClick={()=>deleteProduct(pendingDelete.id)}>Delete product</button></div></div></div>}{toast&&<div className={`toast${toast.error?' error':''}`} role="status">{toast.error?<X size={16}/>:<Check size={16}/>}{toast.text}</div>}</div>
}
function Metric({icon:Icon,label,value,trend,tone,compact}){return compact?<div className="metric-card metric-compact"><div className={`metric-icon ${tone}`}><Icon size={16}/></div><div className="metric-copy"><span>{label}</span><strong>{value}</strong></div></div>:<div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19}/></div><span>{label}</span><strong>{value}</strong>{trend&&<small>{trend}</small>}</div>}
function DashCard({icon:Icon,label,value,note,tone,change}){const changeLabel=change==null?null:`${change>0?'+':''}${change.toFixed(1)}% vs yesterday`;return <article className={`dash-card ${tone}`}><span className={`dash-icon ${tone}`}><Icon size={18}/></span><div className="dash-copy"><span>{label}</span><strong>{value}</strong>{changeLabel?<small className={`dash-change ${change<0?'down':change>0?'up':'flat'}`}>{changeLabel}</small>:<small className="dash-note">{note}</small>}</div></article>}
function Quick({icon:Icon,title,sub,onClick}){return <button className="quick-action" onClick={onClick}><span><Icon size={19}/></span><div><b>{title}</b><small>{sub}</small></div><ArrowUpRight size={16}/></button>}
function EmptyRow({cols,text}){return <tr><td colSpan={cols} className="empty-cell">{text}</td></tr>}
function TypeMenu({value, options, onChange, label}){
 const [open,setOpen]=useState(false);
 const root=useRef(null);
 useEffect(()=>{if(!open)return;function close(e){if(!root.current?.contains(e.target))setOpen(false)}function onKey(e){if(e.key==='Escape')setOpen(false)}document.addEventListener('mousedown',close);document.addEventListener('keydown',onKey);return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',onKey)}},[open]);
 const current=options.includes(value)?value:'All';
 return <div className={`type-menu${open?' open':''}`} ref={root}><button type="button" className="type-menu-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={()=>setOpen(v=>!v)}><span>{current}</span><ChevronDown size={16}/></button>{open&&<ul className="type-menu-list" role="listbox" aria-label={label}>{['All',...options].map(name=><li key={name}><button type="button" role="option" aria-selected={current===name} className={current===name?'selected':''} onClick={()=>{onChange(name);setOpen(false)}}><span>{name}</span>{current===name&&<Check size={15}/>}</button></li>)}</ul>}</div>
}
const PAY_METHODS = [
 {id:'Cash',icon:Wallet},
 {id:'GCash',icon:CircleDollarSign},
 {id:'Card',icon:CreditCard},
];
function PayMenu({value,onChange}){
 const [open,setOpen]=useState(false);
 const root=useRef(null);
 useEffect(()=>{if(!open)return;function close(e){if(!root.current?.contains(e.target))setOpen(false)}function onKey(e){if(e.key==='Escape')setOpen(false)}document.addEventListener('mousedown',close);document.addEventListener('keydown',onKey);return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',onKey)}},[open]);
 const current=PAY_METHODS.find(item=>item.id===value)||PAY_METHODS[0];
 const CurrentIcon=current.icon;
 return <div className="pay-menu"><span>Payment method</span><div className={`pay-menu-field${open?' open':''}`} ref={root}><button type="button" className="pay-menu-btn" aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><span className="pay-menu-current"><CurrentIcon size={16}/>{current.id}</span><ChevronDown size={16}/></button>{open&&<ul className="pay-menu-list" role="listbox" aria-label="Payment method">{PAY_METHODS.map(item=>{const Icon=item.icon;return <li key={item.id}><button type="button" role="option" aria-selected={value===item.id} className={value===item.id?'selected':''} onClick={()=>{onChange(item.id);setOpen(false)}}><span><Icon size={16}/>{item.id}</span>{value===item.id&&<Check size={15}/>}</button></li>})}</ul>}</div></div>
}
function POS({products,onDone,notify,userId,menuOpen}){const [cart,setCart]=useState([]);const [query,setQuery]=useState('');const [payment,setPayment]=useState('Cash');const [busy,setBusy]=useState(false);const [category,setCategory]=useState('All');const [posType,setPosType]=useState('All');const [posServe,setPosServe]=useState('All');const [posSize,setPosSize]=useState('All');const [selected,setSelected]=useState(null);const [chosenAddons,setChosenAddons]=useState([]);const [editingKey,setEditingKey]=useState(null);const [service,setService]=useState('Dine in');const [cashIn,setCashIn]=useState('');const [sheetOpen,setSheetOpen]=useState(false);const [addonViewKey,setAddonViewKey]=useState(null);const [compact,setCompact]=useState(()=>window.matchMedia('(max-width: 1100px)').matches);const [pisoOn,setPisoOn]=useState(false);const [pisoLeft,setPisoLeft]=useState(null);const [pisoReady,setPisoReady]=useState(false);useEffect(()=>{if(!selected)return;const onKey=e=>{if(e.key==='Escape'){setSelected(null);setEditingKey(null)}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[selected]);useEffect(()=>{const mq=window.matchMedia('(max-width: 1100px)');const sync=()=>setCompact(mq.matches);sync();mq.addEventListener('change',sync);return()=>mq.removeEventListener('change',sync)},[]);useEffect(()=>{if(!cart.length)setSheetOpen(false)},[cart.length]);useEffect(()=>{if(!sheetOpen||!compact)return;const prev=document.body.style.overflow;document.body.style.overflow='hidden';const onKey=e=>{if(e.key==='Escape')setSheetOpen(false)};window.addEventListener('keydown',onKey);return()=>{document.body.style.overflow=prev;window.removeEventListener('keydown',onKey)}},[sheetOpen,compact]);const posPool=products.filter(p=>p.is_available&&(category==='All'||p.category===category));const posKnown=category==='Food'?[]:BEVERAGE_TYPES;const posTypes=[...posKnown.filter(name=>posPool.some(p=>p.subcategory===name)),...new Set(posPool.map(p=>p.subcategory).filter(name=>name&&!posKnown.includes(name)))];const available=products.filter(p=>{if(!p.is_available)return false;if(category!=='All'&&p.category!==category)return false;if(posType!=='All'&&p.subcategory!==posType)return false;if(posType==='Amerikano'&&posServe!=='All'&&p.temperature!==posServe)return false;if(!sameSize(p.size_label,posSize))return false;return p.name.toLowerCase().includes(query.toLowerCase())});function choosePosCategory(next){setCategory(next);setPosType('All');setPosServe('All');setPosSize('All')}function choosePosType(next){setPosType(next);if(next!=='Amerikano')setPosServe('All')}const subtotal=cart.reduce((s,i)=>s+(i.price+i.addons.reduce((a,x)=>a+x.price,0))*i.qty,0);const itemCount=cart.reduce((s,i)=>s+i.qty,0);const cashValue=Number(cashIn);const change=payment==='Cash'&&cashIn.trim()&&!Number.isNaN(cashValue)?Math.round((cashValue-subtotal)*100)/100:null;const addonView=cart.find(i=>i.key===addonViewKey)||null;useEffect(()=>{if(!addonViewKey)return;const onKey=e=>{if(e.key==='Escape')setAddonViewKey(null)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[addonViewKey]);useEffect(()=>{let ignore=false;supabase.rpc('piso_slots_left').then(({data,error})=>{if(ignore)return;if(error){setPisoReady(false);setPisoLeft(null)}else{setPisoReady(true);setPisoLeft(Number(data)||0)}});return()=>{ignore=true}},[]);const cartPiso=cart.filter(item=>item.piso).reduce((sum,item)=>sum+item.qty,0);const pisoShown=pisoReady?Math.max(0,(pisoLeft||0)-cartPiso):null;
 function addonChoices(product){return (isWaffly(product)?WAFFLE_TWISTS:ADDONS).map(a=>({id:a.name,name:a.name,price:a.price}))}
 function closeAddons(){setSelected(null);setEditingKey(null);setChosenAddons([]);setPisoOn(false)}
 function pisoFree(nextPiso,qtyNeeded){const editing=editingKey?cart.find(item=>item.key===editingKey):null;const reserved=editing?.piso?editing.qty:0;const used=cartPiso-reserved;if(!nextPiso)return true;return pisoReady&&(pisoLeft||0)-used>=qtyNeeded}
 function putInCart(product,addons,replaceKey,piso){const key=product.id+'-'+(piso?'piso':'reg')+'-'+addons.map(a=>a.id).sort().join(',');const price=piso?1:Number(product.amount);setCart(c=>{if(replaceKey){const current=c.find(x=>x.key===replaceKey);if(!current)return c;const rest=c.filter(x=>x.key!==replaceKey);const existing=rest.find(x=>x.key===key);if(existing)return rest.map(x=>x.key===key?{...x,qty:x.qty+current.qty,price,piso}:x);return [...rest,{...current,key,addons,price,piso}]}const ix=c.findIndex(x=>x.key===key);if(ix>=0)return c.map((x,i)=>i===ix?{...x,qty:x.qty+1}:x);return [...c,{key,id:product.id,name:product.name,price,qty:1,addons,piso:!!piso}]});closeAddons()}
 function tapProduct(p){if(p.category==='Beverage'||isWaffly(p)){setEditingKey(null);setChosenAddons([]);setPisoOn(false);setSelected(p);return}putInCart(p,[])}
 function openAddons(item){const product=products.find(p=>p.id===item.id);if(!product||(product.category!=='Beverage'&&!isWaffly(product)))return;setSelected(product);setChosenAddons(item.addons.map(a=>a.id));setPisoOn(!!item.piso);setEditingKey(item.key)}
 function addChosen(){if(!selected)return;const editing=editingKey?cart.find(item=>item.key===editingKey):null;const qtyNeeded=editing?.qty||1;if(pisoOn&&!pisoFree(true,qtyNeeded)){notify(pisoReady?'No piso promo slots left.':'Run supabase/migrations/008_piso_promo.sql in the Supabase SQL editor first.',true);return}const choices=addonChoices(selected);const picked=choices.filter(a=>chosenAddons.includes(a.id));putInCart(selected,isWaffly(selected)?picked.slice(0,2):picked,editingKey,pisoOn&&selected.category==='Beverage')}
 function addWithout(){if(!selected)return;const editing=editingKey?cart.find(item=>item.key===editingKey):null;const qtyNeeded=editing?.qty||1;if(pisoOn&&!pisoFree(true,qtyNeeded)){notify(pisoReady?'No piso promo slots left.':'Run supabase/migrations/008_piso_promo.sql in the Supabase SQL editor first.',true);return}putInCart(selected,[],editingKey,pisoOn&&selected.category==='Beverage')}
 function qty(key,delta){setCart(c=>{const line=c.find(item=>item.key===key);if(delta>0&&line?.piso&&(!pisoReady||cartPiso>=(pisoLeft||0))){notify('No piso promo slots left.',true);return c}return c.map(i=>i.key===key?{...i,qty:i.qty+delta}:i).filter(i=>i.qty>0)})}
 async function checkout(){if(!cart.length||busy)return;if(payment==='Cash'&&(change==null||change<0)){notify(change==null?'Enter the cash received.':'Cash received is less than the total.',true);return}if(cartPiso&&(!pisoReady||cartPiso>(pisoLeft||0))){notify(pisoReady?'Not enough piso promo slots left.':'Run supabase/migrations/008_piso_promo.sql in the Supabase SQL editor, then try the sale again.',true);return}setBusy(true);let claimed=0;try{if(cartPiso){const claim=await supabase.rpc('claim_piso_slots',{n:cartPiso});if(claim.error)throw claim.error;claimed=cartPiso;setPisoLeft(Number(claim.data)||0)}const orderNo=`KKT-${Date.now().toString().slice(-7)}`;const {data:order,error}=await supabase.from('orders').insert({order_number:orderNo,total:subtotal,payment_method:payment,service_type:service,cash_received:payment==='Cash'?cashValue:null,status:'completed',item_count:itemCount,created_by:userId,piso_slots:cartPiso}).select().single();if(error)throw error;const rows=cart.map(i=>({order_id:order.id,product_id:i.id,product_name:i.name,quantity:i.qty,unit_price:i.price,line_total:(i.price+i.addons.reduce((a,x)=>a+x.price,0))*i.qty,selected_addons:i.addons}));const {error:itemsErr}=await supabase.from('order_items').insert(rows);if(itemsErr)throw itemsErr;notify(cartPiso?`Sale ${orderNo} completed · Piso promo`:`Sale ${orderNo} completed`);setCart([]);setCashIn('');setSheetOpen(false);onDone()}catch(e){if(claimed){await supabase.rpc('release_piso_slots',{n:claimed});const again=await supabase.rpc('piso_slots_left');if(!again.error)setPisoLeft(Number(again.data)||0)}const missing=/service_type|cash_received|piso_slots|piso_promo|claim_piso|schema cache/i.test(e.message||'');notify(missing?`${e.message} Run supabase/migrations/008_piso_promo.sql in the Supabase SQL editor, then try the sale again.`:(e.message||'Could not complete the sale.'),true)}finally{setBusy(false)}}
 const orderPanel=<aside id="current-order" className={`cart-panel${sheetOpen&&!menuOpen?' open':''}`} role={compact&&sheetOpen&&!menuOpen?'dialog':undefined} aria-modal={compact&&sheetOpen&&!menuOpen?true:undefined} aria-hidden={compact&&(!sheetOpen||menuOpen)?true:undefined} aria-label="Current order"><div className="cart-head"><span className="sheet-grip" aria-hidden="true"/><div><h3>Current order</h3><small>{itemCount} item{itemCount===1?'':'s'} · {service}</small></div><div className="cart-head-actions"><button type="button" className="text-btn" onClick={()=>setCart([])}>Clear</button><button type="button" className="icon-btn sheet-close" aria-label="Hide order" onClick={()=>setSheetOpen(false)}><X size={18}/></button></div></div><div className="cart-items">{cart.map(i=>{const product=products.find(p=>p.id===i.id);const photo=productPhoto(product);return <div className="cart-item" key={i.key}><span className="cart-thumb">{photo?<img src={photo} alt=""/>:<Coffee size={16}/>}</span><div className="cart-item-copy"><b>{i.name}</b><small>{i.piso?'Piso promo · ':''}{money(i.price)} each</small>{i.addons.length?<button type="button" className="text-btn addon-link" onClick={()=>setAddonViewKey(i.key)}>Show add-ons</button>:(product?.category==='Beverage'||isWaffly(product))&&<button type="button" className="text-btn addon-link" onClick={()=>openAddons(i)}>Add-ons</button>}</div><div className="cart-item-side"><div className="qty-control"><button type="button" aria-label={`Decrease ${i.name}`} onClick={()=>qty(i.key,-1)}>−</button><b>{i.qty}</b><button type="button" aria-label={`Increase ${i.name}`} onClick={()=>qty(i.key,1)}>+</button></div><strong>{money((i.price+i.addons.reduce((a,x)=>a+x.price,0))*i.qty)}</strong></div></div>})}</div><div className="cart-bottom order-summary"><div className="seg filter-pills filter-fill service-pills" style={{'--i':service==='Takeout'?1:0,'--n':2}} role="group" aria-label="Service">{['Dine in','Takeout'].map(option=><button key={option} type="button" aria-pressed={service===option} className={service===option?'selected':''} onClick={()=>setService(option)}>{option}</button>)}</div><PayMenu value={payment} onChange={setPayment}/>{payment==='Cash'&&<label>Cash received<input inputMode="decimal" autoComplete="off" placeholder="0.00" value={cashIn} onChange={e=>setCashIn(e.target.value.replace(/[^0-9.]/g,''))}/></label>}<div className="cart-total"><span>Total due</span><strong>{money(subtotal)}</strong></div>{change!=null&&<div className={`cart-change${change<0?' short':''}`}><span>{change<0?'Still due':'Change'}</span><strong>{money(Math.abs(change))}</strong></div>}<button className="primary-btn checkout-btn" disabled={busy||(payment==='Cash'&&!(change>=0))} onClick={checkout}>{busy?<LoaderCircle className="spin"/>:<Check size={17}/>} Complete sale</button></div></aside>;return <><div className={`pos-layout${cart.length?' has-order':''}`}><section className="pos-products"><div className="inventory-tools"><div className="search-box"><Search size={17}/><input aria-label="Find a product" placeholder="Find a product…" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" className="icon-btn" aria-label="Clear search" onClick={()=>setQuery('')}><X size={15}/></button>}</div><div className="seg filter-pills filter-fill" style={{'--i':['All','Beverage','Food'].indexOf(category),'--n':3}} role="group" aria-label="Product category">{['All','Beverage','Food'].map(f=><button key={f} type="button" aria-pressed={category===f} className={category===f?'selected':''} onClick={()=>choosePosCategory(f)}>{f}</button>)}</div><div className="tool-split"><TypeMenu label="Product type" value={posTypes.includes(posType)?posType:'All'} options={posTypes} onChange={choosePosType}/><div className={`seg filter-pills filter-fill size-pills${CUP_SIZES.includes(posSize)?'':' idle'}`} style={{'--i':Math.max(0,CUP_SIZES.indexOf(posSize)),'--n':CUP_SIZES.length}} role="group" aria-label="Cup size">{CUP_SIZES.map(value=><button key={value} type="button" aria-pressed={posSize===value} className={posSize===value?'selected':''} onClick={()=>setPosSize(posSize===value?'All':value)}>{value}</button>)}</div></div>{posType==='Amerikano'&&<div className="seg filter-pills filter-fill" style={{'--i':['All','Iced','Hot'].indexOf(posServe),'--n':3}} role="group" aria-label="Amerikano temperature">{['All','Iced','Hot'].map(value=><button key={value} type="button" aria-pressed={posServe===value} className={posServe===value?'selected':''} onClick={()=>setPosServe(value)}>{value}</button>)}</div>}</div><div className="piso-slots" role="status"><span>Piso promo slots left</span><b>{pisoShown==null?'—':pisoShown}</b><small>{pisoReady?'of 50':'Run the piso promo SQL to turn this on'}</small></div><div className="pos-product-grid" key={`${category}-${posType}-${posServe}-${posSize}`}>{available.map(p=><button className="pos-product" key={p.id} onClick={()=>tapProduct(p)}><span className="pos-product-icon">{productPhoto(p)?<img src={productPhoto(p)} alt=""/>:<Coffee size={22}/>}{p.size_label&&<span className="pos-size">{p.size_label}</span>}{p.temperature&&<span className={`pos-temp ${String(p.temperature).toLowerCase()}`}>{p.temperature}</span>}</span><span className="pos-product-copy"><b>{p.name}</b><small>{[p.subcategory,p.temperature].filter(Boolean).join(' · ')}</small></span><span className="pos-product-foot"><strong>{money(p.amount)}</strong><span className="pos-add">Add</span></span></button>)}{!available.length&&<div className="empty-state wide">No products match. Check the name, or mark items available in Inventory.</div>}</div></section>{cart.length>0&&!compact&&orderPanel}</div>{cart.length>0&&compact&&!sheetOpen&&!menuOpen&&createPortal(<button type="button" className="order-jump" onClick={()=>setSheetOpen(true)}><span className="order-jump-main"><span className="order-jump-count">{itemCount}</span><span><b>Show current order</b><small>{service}</small></span></span><span className="order-jump-total">{money(subtotal)}<ChevronUp size={16}/></span></button>,document.body)}{cart.length>0&&compact&&sheetOpen&&!menuOpen&&createPortal(<div className="order-layer"><button type="button" className="order-scrim" aria-label="Hide order" onClick={()=>setSheetOpen(false)}/>{orderPanel}</div>,document.body)}{selected&&createPortal(<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&closeAddons()}><div className="modal-card pos-addon-modal" role="dialog" aria-modal="true" aria-labelledby="addon-dialog-title"><div className="modal-head"><div><span className="eyebrow">{selected.name}</span><h3 id="addon-dialog-title">{isWaffly(selected)?'Add a twist':'Select add ons'}</h3><p className="modal-subtitle">{isWaffly(selected)?'Optional. Cream Puff is included. Choose up to 2 flavors.':'Optional. Leave them off if the drink is fine as is.'}</p></div><button type="button" className="icon-btn" aria-label="Close" onClick={closeAddons}><X/></button></div>{selected.category==='Beverage'&&<label className={`piso-promo${pisoOn?' on':''}`}><span className="piso-promo-price">₱1</span><b>Piso promo</b><input type="checkbox" checked={pisoOn} disabled={!pisoOn&&!pisoFree(true,editingKey?(cart.find(item=>item.key===editingKey)?.qty||1):1)} onChange={e=>setPisoOn(e.target.checked)}/></label>}<div className="addon-select">{addonChoices(selected).map(a=>{const waffle=isWaffly(selected);const on=chosenAddons.includes(a.id);return <label className="addon-check" key={a.id}><span><input type="checkbox" checked={on} disabled={waffle&&!on&&chosenAddons.length>=2} onChange={e=>setChosenAddons(c=>e.target.checked?(waffle&&c.length>=2?c:[...c,a.id]):c.filter(id=>id!==a.id))}/>{a.name}</span>{a.price>0&&<b>+{money(a.price)}</b>}</label>})}</div><div className="modal-actions"><button type="button" className="secondary-btn" onClick={addWithout}>{isWaffly(selected)?'No twist':'No add ons'}</button><button type="button" className="primary-btn" onClick={addChosen}>Add to order</button></div></div></div>,document.body)}{addonView&&createPortal(<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setAddonViewKey(null)}><div className="modal-card addon-view-modal" role="dialog" aria-modal="true" aria-labelledby="addon-view-title"><div className="modal-head"><div><span className="eyebrow">Add-ons</span><h3 id="addon-view-title">{addonView.name}</h3><p className="modal-subtitle">{money(addonView.price)} each · Qty {addonView.qty}</p></div><button type="button" className="icon-btn" aria-label="Close" onClick={()=>setAddonViewKey(null)}><X/></button></div><ul className="addon-view-list"><li><span>{addonView.name}</span><b>{money(addonView.price)}</b></li>{addonView.addons.map(a=><li key={a.id}><span>{a.name}</span><b>+{money(a.price)}</b></li>)}</ul><div className="addon-view-total"><span>Total</span><strong>{money((addonView.price+addonView.addons.reduce((sum,a)=>sum+a.price,0))*addonView.qty)}</strong></div><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>{const item=addonView;setAddonViewKey(null);openAddons(item)}}>Edit add-ons</button><button type="button" className="primary-btn" onClick={()=>setAddonViewKey(null)}>Close</button></div></div></div>,document.body)}</>}

function PasswordField({label,value,onChange,autoComplete,placeholder}){const [show,setShow]=useState(false);return <label>{label}<div className="field-icon"><LockKeyhole size={17}/><input type={show?'text':'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={placeholder} required/><button type="button" className="password-toggle" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>}
function SettingsPage({profile,session,dark,setDark,notify}){
 const [currentPassword,setCurrentPassword]=useState('');
 const [newPassword,setNewPassword]=useState('');
 const [confirmPassword,setConfirmPassword]=useState('');
 const [busy,setBusy]=useState(false);
 const [formError,setFormError]=useState('');
 async function savePassword(e){
  e.preventDefault();
  setFormError('');
  if(newPassword.length<6){setFormError('New password must be at least 6 characters.');return}
  if(newPassword!==confirmPassword){setFormError('New password and confirmation do not match.');return}
  if(newPassword===currentPassword){setFormError('Choose a password different from the current one.');return}
  const email=session?.user?.email;
  if(!email){setFormError('No signed-in account.');return}
  setBusy(true);
  try{
   const {error:signError}=await supabase.auth.signInWithPassword({email,password:currentPassword});
   if(signError) throw new Error('Current password is incorrect.');
   const {error:updateError}=await supabase.auth.updateUser({password:newPassword});
   if(updateError) throw updateError;
   setCurrentPassword('');setNewPassword('');setConfirmPassword('');
   notify('Password updated');
  }catch(err){setFormError(err.message||'Could not update the password.')}
  finally{setBusy(false)}
 }
 return <><div className="section-intro"><div><span className="eyebrow">PREFERENCES & ACCOUNT</span><h2>Settings</h2><p>Personalize your workspace and manage your account.</p></div></div><div className="settings-grid"><section className="panel settings-panel"><div className="settings-title"><div className="metric-icon orange"><Sun size={19}/></div><div><h3>Appearance</h3><p>Choose how your workspace looks.</p></div></div><div className="setting-row"><span><b>Dark mode</b><small>Reduce glare in low-light environments.</small></span><button type="button" className={`toggle ${dark?'checked':''}`} aria-pressed={dark} aria-label="Dark mode" onClick={()=>setDark(!dark)}><i/></button></div></section><section className="panel settings-panel"><div className="settings-title"><div className="metric-icon purple"><Users size={19}/></div><div><h3>Account profile</h3><p>Your signed-in account details.</p></div></div><div className="account-list"><div className="account-detail"><span>Full name</span><b>{profile?.full_name||'Not set'}</b></div><div className="account-detail"><span>Email</span><b>{session.user.email}</b></div><div className="account-detail"><span>Access role</span><b className="role-chip">{profile?.role||'staff'}</b></div></div></section><section className="panel settings-panel security"><div className="settings-title"><div className="metric-icon blue"><LockKeyhole size={19}/></div><div><h3>Security</h3><p>Change the password for this account.</p></div></div><form className="password-form" onSubmit={savePassword}><PasswordField label="Current password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} autoComplete="current-password" placeholder="Enter current password"/><PasswordField label="New password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} autoComplete="new-password" placeholder="Enter new password"/><PasswordField label="Confirm new password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} autoComplete="new-password" placeholder="Confirm new password"/>{formError&&<p className="alert error password-error">{formError}</p>}<div className="password-actions"><button className="primary-btn" type="submit" disabled={busy}>{busy?<LoaderCircle size={16} className="spin"/>:<Check size={16}/>} {busy?'Saving…':'Save'}</button></div></form></section></div></>
}
