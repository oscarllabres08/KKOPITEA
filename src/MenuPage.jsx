import { useEffect, useMemo, useRef, useState } from 'react';
import './style.css';
import { BEVERAGE_TYPES, CUP_SIZES, FOOD_TYPES, loadMenu, money, productPhoto, sameSize, subcategoryTemps } from './catalog.js';
import FabStack from './FabStack.jsx';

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
  const [preview, setPreview] = useState(null);
  const [closing, setClosing] = useState(false);
  useEffect(()=>{
    let ignore = false;
    loadMenu().then(result=>{
      if(ignore) return;
      setProducts(result.products);
      setStatus(result.error ? 'error' : 'ready');
    });
    return ()=>{ignore = true};
  },[]);

  function openPreview(product){
    setClosing(false);
    setPreview(product);
  }

  function closePreview(){
    if(!preview || closing) return;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      setPreview(null);
      setClosing(false);
      return;
    }
    setClosing(true);
  }

  function finishClose(){
    setPreview(null);
    setClosing(false);
  }

  useEffect(()=>{
    if(!preview) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = event=>{ if(event.key==='Escape') closePreview(); };
    window.addEventListener('keydown', onKey);
    return ()=>{
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  },[preview, closing]);

  useEffect(()=>{
    if(!closing) return;
    const timer = window.setTimeout(finishClose, 460);
    return ()=>window.clearTimeout(timer);
  },[closing]);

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
                      <article className="menu-card" key={product.id} role="button" tabIndex={0} onClick={()=>openPreview(product)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openPreview(product)}}}>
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
      {preview&&(
        <div className={`menu-preview${closing?' closing':''}`} onMouseDown={event=>{if(event.target===event.currentTarget) closePreview()}}>
          <article className="menu-preview-card" role="dialog" aria-modal="true" aria-label={preview.name} onAnimationEnd={event=>{if(closing && event.target===event.currentTarget && event.animationName==='preview-shrink') finishClose()}}>
            <button type="button" className="menu-preview-close" aria-label="Close product" onClick={closePreview}>×</button>
            <div className="menu-photo">
              {productPhoto(preview)?<img alt="" src={productPhoto(preview)}/>:<span className="menu-empty">KKŌPĪ</span>}
              {preview.size_label&&<b>{preview.size_label}</b>}
              {preview.temperature&&<em className={String(preview.temperature).toLowerCase()}>{preview.temperature}</em>}
            </div>
            <div className="menu-preview-copy">
              <small>{[preview.subcategory, preview.category].filter(Boolean).join(' · ')}</small>
              <h3>{preview.name}</h3>
              <strong>{money(preview.amount)}</strong>
            </div>
          </article>
        </div>
      )}
      <FabStack/>
      <div className="dock-wrap">
        <nav aria-label="Quick navigation" className="bottom-dock">
          <a aria-label="Home" className="dock-link" href="/">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"></path></svg><span>Home</span>
          </a>
          <a aria-label="Product" className="dock-link active" href="/#products" aria-current="page">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 8h9v5.5A3.5 3.5 0 0 1 12.5 17h-2A3.5 3.5 0 0 1 7 13.5V8z"/><path d="M16 9.2h1.6a2.2 2.2 0 0 1 0 4.4H16"/><path d="M9 4.5v2.2M12 4.5v2.2M15 4.5v2.2"/></svg><span>Product</span>
          </a>
          <a aria-label="Contact" className="dock-link" href="/#contact">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s6.5-5.4 6.5-10.2a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21z"/><circle cx="12" cy="10.6" r="2.2"/></svg><span>Contact</span>
          </a>
          <a aria-label="About" className="dock-link" href="/#about">
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2"/><path d="M12 11v5.2M12 8h.01"/></svg><span>About</span>
          </a>
        </nav>
      </div>
    </>
  );
}
