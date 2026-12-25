// Form of one CMS document (a section such as "Portada", or one blog article). Saves through /api/admin/documents/,
// which checks the content and publishes it: the site shows the change within a few seconds.
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {sectionById,SLUG} from '../../../cms/registry';
import {fillDefaults as withDefaults} from '../../../cms/fields';
import {Ctx,type Option} from './context';
import {FieldView} from './Fields';
import MediaPicker from './MediaPicker';
import History from './History';
import {prepareUpload} from './images';
import '../../../styles/cms-editor.css';

type Props={sectionId:string;docKey:string|null;slug:string;initialData:any;updatedAt:string|null;updatedBy:string|null;relations:Record<string,Option[]>};
const slugify=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80);
const when=(iso:string|null)=>iso?new Date(iso).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'}):'';

export default function Editor({sectionId,docKey,slug:initialSlug,initialData,updatedAt:initialUpdatedAt,updatedBy,relations}:Props){
 const section=sectionById(sectionId)!;
 const isCollection=section.kind==='collection';
 const [data,setData]=useState(()=>withDefaults(section.schema,initialData));
 const [saved,setSaved]=useState(()=>JSON.stringify(withDefaults(section.schema,initialData)));
 const [slug,setSlug]=useState(initialSlug);
 const [slugTouched,setSlugTouched]=useState(Boolean(initialSlug));
 const [updatedAt,setUpdatedAt]=useState(initialUpdatedAt);
 const [status,setStatus]=useState<{kind:'idle'|'saving'|'ok'|'error';text:string}>({kind:'idle',text:initialUpdatedAt?`Guardado el ${when(initialUpdatedAt)}${updatedBy?` por ${updatedBy}`:''}`:''});
 const [errors,setErrors]=useState<Record<string,string>>({});
 const [picker,setPicker]=useState<{kind:'image'|'file';current:string|null;resolve:(v:string|null)=>void}|null>(null);
 const [history,setHistory]=useState(false);
 const dirty=JSON.stringify(data)!==saved||slug!==initialSlug;
 const dirtyRef=useRef(dirty);dirtyRef.current=dirty;

 // New article or category: the URL follows the name until it is edited by hand.
 const nameValue=isCollection?data[(section as any).slugField]:'';
 useEffect(()=>{if(isCollection&&!slugTouched&&!initialSlug)setSlug(slugify(String(nameValue||'')))},[nameValue]);
 useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(dirtyRef.current){e.preventDefault();e.returnValue=''}};addEventListener('beforeunload',warn);return()=>removeEventListener('beforeunload',warn)},[]);

 const upload=useCallback(async(file:File,folder:string)=>{
  const ready=await prepareUpload(file);
  const form=new FormData();form.append('file',ready);form.append('folder',folder);
  const response=await fetch('/api/admin/upload/',{method:'POST',body:form});
  const result=await response.json().catch(()=>({}));
  if(!response.ok){alert(result.error||'No se pudo subir el archivo.');return null}
  return result.path as string;
 },[]);
 const pickMedia=useCallback((kind:'image'|'file',current:string|null)=>new Promise<string|null>(resolve=>setPicker({kind,current,resolve})),[]);
 const context=useMemo(()=>({relations,errors,upload,pickMedia}),[relations,errors,upload,pickMedia]);

 const save=async()=>{
  if(status.kind==='saving')return;
  if(isCollection&&!SLUG.test(slug)){setErrors({'':'La URL solo puede tener minúsculas, números y guiones.'});setStatus({kind:'error',text:'Revisa la URL.'});return}
  setStatus({kind:'saving',text:'Guardando…'});setErrors({});
  const key=docKey??`${section.key}/${slug}`;
  const response=await fetch(`/api/admin/documents/${key}/`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({data,expected:docKey?updatedAt:null,slug:isCollection?slug:undefined})});
  const result=await response.json().catch(()=>({error:'Respuesta no válida del servidor.'}));
  if(!response.ok){
   const problems=Object.fromEntries((result.problems||[]).map((p:any)=>[p.path,p.message]));
   setErrors(problems);
   setStatus({kind:'error',text:result.error||'No se pudo guardar.'});
   const first=Object.keys(problems)[0];
   if(first!==undefined)requestAnimationFrame(()=>document.getElementById('item-'+first.replace(/\./g,'-'))?.scrollIntoView({behavior:'smooth',block:'center'}));
   return;
  }
  setSaved(JSON.stringify(data));setUpdatedAt(result.updatedAt);
  setStatus({kind:'ok',text:`Guardado y publicado (${when(result.updatedAt)}).`});
  if(isCollection&&result.key!==docKey){dirtyRef.current=false;location.replace(`/admin/${section.id}/${result.key.split('/').pop()}/`)}
 };
 const remove=async()=>{
  if(!docKey||!confirm('¿Borrar esta entrada de la web? Quedará en el historial durante un tiempo.'))return;
  const response=await fetch(`/api/admin/documents/${docKey}/`,{method:'DELETE'});
  const result=await response.json().catch(()=>({}));
  if(!response.ok){setStatus({kind:'error',text:result.error||'No se pudo borrar.'});return}
  dirtyRef.current=false;location.assign(`/admin/${section.id}/`);
 };
 useEffect(()=>{const keys=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}};addEventListener('keydown',keys);return()=>removeEventListener('keydown',keys)});

 const preview=section.id==='articles'&&docKey?`/admin/preview/article/${docKey.split('/').pop()}/`:null;
 const errorCount=Object.keys(errors).length;
 return <Ctx.Provider value={context}>
  <div className="cms-editor-head">
   <div><a className="cms-back" href={isCollection?`/admin/${section.id}/`:'/admin/'}>← {isCollection?section.label:'Vista general'}</a><h1>{isCollection?(docKey?String(nameValue||slug):'Nueva entrada'):section.label}</h1></div>
  </div>
  <div className="cms-savebar" role="region" aria-label="Guardar cambios">
   <button type="button" className="studio-button" onClick={save} disabled={status.kind==='saving'||(!dirty&&Boolean(docKey))}>{status.kind==='saving'?'Guardando…':'Guardar y publicar'}</button>
   <span className={`cms-status is-${status.kind}`} role="status" aria-live="polite">{status.kind==='error'||status.kind==='saving'||!dirty?status.text:'Hay cambios sin guardar.'}{errorCount>0&&` (${errorCount} ${errorCount===1?'campo':'campos'})`}</span>
   <span className="cms-savebar-tools">
    {preview&&<a href={preview} target="_blank" rel="noreferrer">Previsualizar</a>}
    {docKey&&<button type="button" onClick={()=>setHistory(!history)} aria-expanded={history}>Historial</button>}
    {docKey&&isCollection&&<button type="button" className="danger" onClick={remove}>Borrar</button>}
   </span>
  </div>
  {errors['']&&<p className="cms-error" role="alert">{errors['']}</p>}
  <div className={'cms-layout'+(history?' with-history':'')}>
   <form className="cms-form" onSubmit={e=>{e.preventDefault();save()}} noValidate>
    {isCollection&&<div className="cms-field cms-slug"><label htmlFor="cms-slug">URL</label><p className="cms-help">{section.id==='articles'?'Dirección del artículo: /journal/':'Identificador: '}<strong>{slug||'…'}</strong>{section.id==='articles'?'/ (igual en inglés y español). Minúsculas y guiones. Cambiarla en un artículo publicado rompe los enlaces que ya existan.':'. Minúsculas y guiones; no lo cambies si ya hay contenido que lo usa.'}</p><input id="cms-slug" type="text" value={slug} onChange={e=>{setSlugTouched(true);setSlug(e.target.value.toLowerCase())}}/></div>}
    <FieldView field={{kind:'object',fields:section.schema}} value={data} onChange={setData} path=""/>
   </form>
   {history&&docKey&&<History docKey={docKey} onClose={()=>setHistory(false)} onRestored={()=>{dirtyRef.current=false;location.reload()}}/>}
  </div>
  {picker&&<MediaPicker kind={picker.kind} current={picker.current} onClose={path=>{picker.resolve(path);setPicker(null)}}/>}
 </Ctx.Provider>;
}
