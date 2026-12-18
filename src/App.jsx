import { lazy, Suspense, useEffect, useState } from 'react';

const PublicSite = lazy(() => import('./PublicSite.jsx'));
const MenuPage = lazy(() => import('./MenuPage.jsx'));
const Admin = lazy(() => import('./admin/Admin.jsx'));

export default function App(){
 const [path,setPath]=useState(window.location.pathname);
 useEffect(()=>{const update=()=>setPath(window.location.pathname);window.addEventListener('popstate',update);return()=>window.removeEventListener('popstate',update)},[]);
 const admin = path.startsWith('/admin');
 const menu = path==='/menu' || path.startsWith('/menu/');
 useEffect(()=>{document.title=admin?'KKŌPĪ.Tea | Management':menu?'KKŌPĪ.Tea | Menu':'KKŌPĪ.Tea | Coffee, Tea & Everything in Between'},[admin,menu]);
 return (
  <Suspense fallback={null}>
   {admin ? <Admin/> : menu ? <MenuPage/> : <PublicSite/>}
  </Suspense>
 );
}
