import { useLayoutEffect, useRef } from 'react';

const FACEBOOK_PAGE = 'https://www.facebook.com/profile.php?id=61594168570544';
const MESSENGER = 'https://m.me/61594168570544';

function useDragButton(ref){
  useLayoutEffect(()=>{
    const el = ref.current;
    if(!el) return;
    localStorage.removeItem('kkopi-fab-pos');
    localStorage.removeItem('kkopi-fab-fb');
    localStorage.removeItem('kkopi-fab-msg');

    const clamp = (x, y)=>({
      x: Math.min(Math.max(8, x), window.innerWidth - el.offsetWidth - 8),
      y: Math.min(Math.max(8, y), window.innerHeight - el.offsetHeight - 8),
    });
    const apply = point=>{
      el.style.left = `${point.x}px`;
      el.style.top = `${point.y}px`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    };

    let drag = null;
    const onResize = ()=>{
      if(!el.style.left) return;
      const rect = el.getBoundingClientRect();
      apply(clamp(rect.left, rect.top));
    };
    const down = event=>{
      if(event.button != null && event.button !== 0) return;
      const rect = el.getBoundingClientRect();
      drag = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top, moved: false };
      el.classList.add('dragging');
      try{ el.setPointerCapture?.(event.pointerId); }catch{ /* the pointer can still be tracked */ }
    };
    const move = event=>{
      if(!drag || event.pointerId !== drag.id) return;
      const next = clamp(event.clientX - drag.dx, event.clientY - drag.dy);
      const rect = el.getBoundingClientRect();
      if(Math.hypot(next.x - rect.left, next.y - rect.top) > 5) drag.moved = true;
      if(!drag.moved) return;
      apply(next);
    };
    const up = event=>{
      if(!drag || event.pointerId !== drag.id) return;
      el.classList.remove('dragging');
      if(drag.moved){
        const block = click=>{
          click.preventDefault();
          click.stopPropagation();
          el.removeEventListener('click', block, true);
        };
        el.addEventListener('click', block, true);
      }
      drag = null;
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    window.addEventListener('resize', onResize);
    return ()=>{
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      window.removeEventListener('resize', onResize);
    };
  },[]);
}

export default function FabStack(){
  const facebook = useRef(null);
  const messenger = useRef(null);
  useDragButton(facebook);
  useDragButton(messenger);

  return (
    <>
      <a className="fb-fab" ref={facebook} href={FACEBOOK_PAGE} rel="noopener" target="_blank" aria-label="Open the KKŌPĪ.Tea Facebook page">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14.2 21v-7.1h2.4l.4-2.8h-2.8V9.3c0-.8.2-1.4 1.4-1.4h1.5V5.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.1H8.4v2.8h2.6V21h3.2z"/></svg>
      </a>
      <a className="msg-fab" ref={messenger} href={MESSENGER} rel="noopener" target="_blank" aria-label="Message us on Messenger">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2.2C6.6 2.2 2.2 6.2 2.2 11.2c0 2.8 1.4 5.3 3.6 6.9v3.5l3.3-1.8c.9.2 1.8.4 2.9.4 5.4 0 9.8-4 9.8-9 0-5-4.4-9-9.8-9zm1 12.2-2.5-2.6-4.8 2.6 5.3-5.6 2.5 2.6 4.8-2.6-5.3 5.6z"/></svg>
      </a>
    </>
  );
}
