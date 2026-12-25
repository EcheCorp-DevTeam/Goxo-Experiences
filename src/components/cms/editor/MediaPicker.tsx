// Library of files the editor can reuse: uploads (R2) first, then the photos and videos bundled with the site.
import {useEffect,useMemo,useState} from 'react';
type Item={path:string;uploaded:boolean};
export default function MediaPicker({kind,current,onClose}:{kind:'image'|'file';current:string|null;onClose:(path:string|null)=>void}){
 const [items,setItems]=useState<Item[]|null>(null);
 const [query,setQuery]=useState('');
 useEffect(()=>{fetch('/api/admin/media/').then(r=>r.json()).then(data=>setItems([...data.uploaded.map((m:any)=>({path:m.path,uploaded:true})),...data.bundled.map((path:string)=>({path,uploaded:false}))])).catch(()=>setItems([]))},[]);
 const isImage=(path:string)=>/\.(webp|jpe?g|png|avif)$/i.test(path);
 const shown=useMemo(()=>(items||[]).filter(item=>(kind==='image'?isImage(item.path):!isImage(item.path))&&item.path.toLowerCase().includes(query.trim().toLowerCase())).slice(0,240),[items,query,kind]);
 return <div className="cms-modal" role="dialog" aria-modal="true" aria-labelledby="picker-title" onKeyDown={e=>{if(e.key==='Escape')onClose(null)}}>
  <div className="cms-modal-box">
   <div className="cms-modal-head"><h2 id="picker-title">{kind==='image'?'Elegir una foto':'Elegir un archivo'}</h2><button type="button" onClick={()=>onClose(null)} aria-label="Cerrar">✕</button></div>
   <input type="search" autoFocus placeholder="Buscar por nombre…" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Buscar archivos"/>
   {!items?<p>Cargando…</p>:!shown.length?<p>No hay archivos con ese nombre.</p>:
   <ul className={kind==='image'?'cms-grid':'cms-files'}>{shown.map(item=><li key={item.path}><button type="button" className={item.path===current?'is-current':''} onClick={()=>onClose(item.path)} title={item.path}>
    {kind==='image'&&<img src={item.path} alt="" loading="lazy"/>}<span>{item.path.split('/').pop()}</span>{item.uploaded&&<small>Subida</small>}
   </button></li>)}</ul>}
  </div>
 </div>;
}
