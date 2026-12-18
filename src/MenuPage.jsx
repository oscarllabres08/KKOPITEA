import { useEffect, useMemo, useRef, useState } from 'react';
import './style.css';
import { BEVERAGE_TYPES, CUP_SIZES, FOOD_TYPES, loadMenu, money, productPhoto, sameSize, subcategoryTemps } from './catalog.js';

const FACEBOOK_PAGE = 'https://www.facebook.com/profile.php?id=61594168570544';

function readFilters(){
  const params = new URLSearchParams(window.location.search);
  const known = [...BEVERAGE_TYPES, ...FOOD_TYPES];
  const sub = known.includes(params.get('sub')) ? params.get('sub') : 'All';
  const requested = params.get('category');
  const category = ['All','Beverage','Food'].includes(requested) ? requested : sub==='All' ? 'All' : FOOD_TYPES.includes(sub) ? 'Food' : 'Beverage';
  const size = ['All', ...CUP_SIZES].includes(params.get('size')) ? params.get('size') : 'All';
  const temp = ['All','Iced','Hot'].includes(params.get('temp')) ? params.get('temp') : 'All';
  return {q:params.get('q')||'', category, sub, size, temp};
}

function SubMenu({value, options, onChange}){
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(()=>{
    if(!open) return;
    function close(event){ if(!root.current?.contains(event.target)) setOpen(false); }
    function onKey(event){ if(event.key==='Escape') setOpen(false); }
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return ()=>{
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  },[open]);
  const current = options.includes(value) ? value : 'All';
  return (
    <div className={`sub-menu${open?' open':''}`} ref={root}>
      <button type="button" className="sub-menu-btn" aria-haspopup="listbox" aria-expanded={open} aria-label="Subcategory" onClick={()=>setOpen(isOpen=>!isOpen)}>
        <span>{current}</span>
        <i aria-hidden="true"/>
      </button>
      {open&&(
        <ul className="sub-menu-list" role="listbox" aria-label="Subcategory">
          {['All', ...options].map(name=>(
            <li key={name}>
              <button type="button" role="option" aria-selected={current===name} className={current===name?'selected':''} onClick={()=>{onChange(name);setOpen(false)}}>{name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MenuPage(){
  const [filters, setFilters] = useState(readFilters);
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [navOpen, setNavOpen] = useState(false);

  useEffect(()=>{
    let ignore = false;
    loadMenu().then(result=>{
      if(ignore) return;
      setProducts(result.products);
      setStatus(result.error ? 'error' : 'ready');
    });
    return ()=>{ignore = true};
  },[]);

  useEffect(()=>{
    const params = new URLSearchParams();
    if(filters.q) params.set('q', filters.q);
    if(filters.category!=='All') params.set('category', filters.category);
    if(filters.sub!=='All') params.set('sub', filters.sub);
    if(filters.size!=='All') params.set('size', filters.size);
    if(filters.temp!=='All') params.set('temp', filters.temp);
    const search = params.toString();
    const next = `/menu${search?`?${search}`:''}`;
    if(`${window.location.pathname}${window.location.search}`!==next) history.replaceState(null,'',next);
  },[filters]);

  function update(patch){
    setFilters(current=>{
      const next = {...current, ...patch};
      if(patch.category==='Food'){
        next.temp = 'All';
        next.size = 'All';
        if(next.sub!=='All' && !FOOD_TYPES.includes(next.sub)) next.sub = 'All';
      }
      if(patch.category==='Beverage' && FOOD_TYPES.includes(next.sub)) next.sub = 'All';
      if(patch.sub && patch.sub!=='All'){
        next.category = FOOD_TYPES.includes(patch.sub) ? 'Food' : 'Beverage';
        if(next.category==='Food'){ next.temp = 'All'; next.size = 'All'; }
      }
      if('sub' in patch && patch.sub!==current.sub) next.temp = 'All';
      return next;
    });
  }

  const subs = filters.category==='Food' ? FOOD_TYPES : filters.category==='Beverage' ? BEVERAGE_TYPES : [...BEVERAGE_TYPES, ...FOOD_TYPES];
  const showSize = filters.category!=='Food' && filters.sub!=='WAFFLY';
  const showTemp = useMemo(()=>{
    if(filters.sub==='All') return false;
    const temps = new Set(products.filter(product=>product.subcategory===filters.sub && product.temperature).map(product=>product.temperature));
    const known = temps.size ? temps : new Set(subcategoryTemps(filters.sub));
    return known.size>1;
  },[products, filters.sub]);
  const shown = useMemo(()=>products.filter(product=>{
    if(filters.category!=='All' && product.category!==filters.category) return false;
    if(filters.sub!=='All' && product.subcategory!==filters.sub) return false;
    if(showSize && filters.size!=='All' && !sameSize(product.size_label, filters.size)) return false;
    if(showTemp && filters.temp!=='All' && product.temperature!==filters.temp) return false;
    if(filters.q && !product.name.toLowerCase().includes(filters.q.trim().toLowerCase())) return false;
    return true;
  }),[products, filters, showSize, showTemp]);
  const groups = useMemo(()=>{
    const order = [...BEVERAGE_TYPES, ...FOOD_TYPES];
    const map = new Map();
    shown.forEach(product=>{
      const key = product.subcategory||'Other';
      if(!map.has(key)) map.set(key, []);
      map.get(key).push(product);
    });
    return [...map.entries()].sort((a,b)=>order.indexOf(a[0]) - order.indexOf(b[0]));
  },[shown]);

  return (
    <>
      <div className="topline">COFFEE · TEA · GOOD VIBES — SEE YOU AT KKŌPĪ.TEA</div>
      <header>
        <div className="wrap nav">
          <a className="brand" href="/">KKŌPĪ<span>.Tea</span></a>
          <button aria-expanded={navOpen} aria-label="Toggle navigation" className="menu-btn" onClick={()=>setNavOpen(open=>!open)}>{navOpen?'×':'☰'}</button>
          <nav aria-label="Main navigation" className={`links${navOpen?' open':''}`}>
            <a href="/">Home</a>
            <a href="/#about">About</a>
            <a href="/#products">Products</a>
            <a href="/menu" aria-current="page">Menu</a>
            <a href="/#contact">Contact</a>
            <a className="nav-cta" href={FACEBOOK_PAGE} rel="noopener" target="_blank">Message us ↗</a>
          </nav>
        </div>
      </header>
      <main className="menu-page">
        <section>
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">The menu</span>
              <h2>All products</h2>
              <p>Search by name, or narrow it down by category, subcategory, size, and iced or hot.</p>
            </div>
            <div className="menu-tools">
              <label className="menu-search">
                <span aria-hidden="true">⌕</span>
                <input aria-label="Search the menu" placeholder="Search a drink or waffle…" value={filters.q} onChange={e=>update({q:e.target.value})}/>
              </label>
              <div className="seg-bar" role="group" aria-label="Category" style={{'--i':['All','Beverage','Food'].indexOf(filters.category),'--n':3}}>
                {[['All','All'],['Beverage','Beverages'],['Food','Food']].map(([value,label])=>(
                  <button key={value} type="button" aria-pressed={filters.category===value} onClick={()=>update({category:value})}>{label}</button>
                ))}
              </div>
              <div className="menu-split">
                <SubMenu value={filters.sub} options={subs} onChange={sub=>update({sub})}/>
                {showSize&&(
                  <div className={`seg-bar${filters.size==='All'?' idle':''}`} role="group" aria-label="Cup size" style={{'--i':Math.max(0,CUP_SIZES.indexOf(filters.size)),'--n':CUP_SIZES.length}}>
                    {CUP_SIZES.map(size=>(
                      <button key={size} type="button" aria-pressed={filters.size===size} onClick={()=>update({size:filters.size===size?'All':size})}>{size}</button>
                    ))}
                  </div>
                )}
              </div>
              {showTemp&&(
                <div className="seg-bar" role="group" aria-label="Iced or hot" style={{'--i':['All','Iced','Hot'].indexOf(filters.temp),'--n':3}}>
                  {['All','Iced','Hot'].map(temp=>(
                    <button key={temp} type="button" aria-pressed={filters.temp===temp} onClick={()=>update({temp})}>{temp}</button>
                  ))}
                </div>
              )}
            </div>
            {status==='loading'&&<p className="menu-note">Loading the menu…</p>}
            {status==='error'&&<p className="menu-note">The menu is not available yet. Please check back soon.</p>}
            {status==='ready'&&!shown.length&&<p className="menu-note">Nothing matches this search. Try another name or filter.</p>}
            {groups.map(([name, items])=>(
              <section className="menu-group" key={name}>
                <h3>{name}</h3>
                <div className="menu-grid" key={`${filters.category}-${filters.sub}-${filters.size}-${filters.temp}-${filters.q}`}>
                  {items.map(product=>{
                    const photo = productPhoto(product);
                    return (
                      <article className="menu-card" key={product.id}>
                        <div className="menu-photo">
                          {photo?<img alt="" src={photo}/>:<span className="menu-empty">KKŌPĪ</span>}
                          {product.size_label&&<b>{product.size_label}</b>}
                          {product.temperature&&<em className={String(product.temperature).toLowerCase()}>{product.temperature}</em>}
                        </div>
                        <div>
                          <small>{product.category}</small>
                          <h3>{product.name}</h3>
                          <strong>{money(product.amount)}</strong>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </section>
      </main>
      <footer><div className="wrap footer-inner"><div className="footer-brand">KKŌPĪ<span>.Tea</span></div><div>© {new Date().getFullYear()} KKŌPĪ.Tea. Coffee, Tea &amp; Everything in Between.</div><a href="/">Back to home ↑</a></div></footer>
      <nav aria-label="Quick navigation" className="bottom-dock">
        <a aria-label="Home" className="dock-link" href="/">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"></path></svg><span>Home</span>
        </a>
        <a aria-label="Menu" className="dock-link active" href="/menu" aria-current="page">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16M4 10h16M4 16h10M4 21h10"></path></svg><span>Menu</span>
        </a>
        <a aria-label="Contact" className="dock-link" href="/#contact">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 3 1.3-5A7.5 7.5 0 1 1 20 10.5Z"></path><path d="M8 10h8M8 13h5"></path></svg><span>Contact</span>
        </a>
        <a aria-label="Send us a Messenger message" className="dock-link message" href="https://m.me/61594168570544" rel="noopener" target="_blank">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 11.5a8.4 8.4 0 0 1-8.8 8.4 9.5 9.5 0 0 1-3.8-.8L3 21l1.6-4.8a8 8 0 0 1-1.4-4.7A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z"></path><path d="m7.5 14 3.2-3.4 2.5 2 3.3-3.4"></path></svg><span>Message</span>
        </a>
      </nav>
    </>
  );
}
