// Earlier versions of the document. "Recuperar" makes that version the current one (the current one stays in the list).
import {useEffect,useState} from 'react';
type Version={id:number;savedAt:string;savedBy:string;size:number};
const when=(iso:string)=>new Date(iso).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'});
export default function History({docKey,onRestored,onClose}:{docKey:string;onRestored:()=>void;onClose:()=>void}){
 const [versions,setVersions]=useState<Version[]|null>(null);
 const [busy,setBusy]=useState<number|null>(null);
 const [message,setMessage]=useState('');
 useEffect(()=>{fetch(`/api/admin/versions/${docKey}/`).then(r=>r.json()).then(data=>setVersions(data.versions||[])).catch(()=>setVersions([]))},[docKey]);
 const restore=async(version:Version)=>{
  if(!confirm(`¿Recuperar la versión guardada el ${when(version.savedAt)}? Se publicará en la web y la actual quedará en el historial.`))return;
  setBusy(version.id);setMessage('');
  const response=await fetch(`/api/admin/versions/${docKey}/`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:version.id})});
  const data=await response.json().catch(()=>({}));
  setBusy(null);
  if(response.ok)onRestored();else setMessage(data.error||'No se pudo recuperar esa versión.');
 };
 return <aside className="cms-history" aria-labelledby="history-title">
  <div className="cms-modal-head"><h2 id="history-title">Historial</h2><button type="button" onClick={onClose} aria-label="Cerrar historial">✕</button></div>
  <p className="cms-help">Cada vez que alguien guarda, la versión anterior queda aquí. Se muestran las 30 más recientes.</p>
  {message&&<p className="cms-error" role="alert">{message}</p>}
  {!versions?<p>Cargando…</p>:!versions.length?<p>Todavía no hay versiones anteriores.</p>:
  <ol>{versions.map(version=><li key={version.id}><div><strong>{when(version.savedAt)}</strong><span>Sustituida por {version.savedBy}</span></div><div><a href={`/api/admin/versions/${docKey}/?id=${version.id}`} target="_blank" rel="noreferrer">Ver datos</a><button type="button" onClick={()=>restore(version)} disabled={busy!==null}>{busy===version.id?'Recuperando…':'Recuperar'}</button></div></li>)}</ol>}
 </aside>;
}
