// Article text (Markdoc, the same format Keystatic saved). A toolbar inserts the formats the blog supports and
// "Vista previa" shows it rendered with the site's own renderer (src/data/blog-render.mjs).
import {useRef,useState} from 'react';
import type {MarkdocField} from '../../../cms/fields';
import {renderBlog} from '../../../data/blog-render.mjs';
import {useEditor} from './context';

type Edit={before:string;after?:string;placeholder?:string;line?:boolean};
const tools:[string,string,Edit][]=[
 ['H2','Subtítulo',{before:'## ',placeholder:'Subtítulo',line:true}],
 ['H3','Subtítulo menor',{before:'### ',placeholder:'Subtítulo',line:true}],
 ['B','Negrita',{before:'**',after:'**',placeholder:'texto'}],
 ['I','Cursiva',{before:'_',after:'_',placeholder:'texto'}],
 ['S','Tachado',{before:'~~',after:'~~',placeholder:'texto'}],
 ['• Lista','Lista',{before:'- ',placeholder:'elemento',line:true}],
 ['1. Lista','Lista numerada',{before:'1. ',placeholder:'elemento',line:true}],
 ['❝','Cita',{before:'> ',placeholder:'cita',line:true}],
 ['Enlace','Enlace',{before:'[',after:'](https://)',placeholder:'texto del enlace'}],
 ['—','Separador',{before:'\n---\n',line:true}],
];

export default function MarkdocInput({field,value,onChange,id,label,path}:{field:MarkdocField;value:string;onChange:(v:string)=>void;id:string;label:string;path:string}){
 const {upload,pickMedia,errors}=useEditor();
 const area=useRef<HTMLTextAreaElement>(null);
 const [preview,setPreview]=useState(false);
 const [busy,setBusy]=useState(false);
 const folder=String(field.options?.image?.publicPath||'/media/cms/articles/inline/').replace(/^\/media\//,'').replace(/\/$/,'');
 const insert=({before,after='',placeholder='',line}:Edit)=>{
  const el=area.current;if(!el)return;
  const start=el.selectionStart,end=el.selectionEnd;
  const selected=value.slice(start,end)||placeholder;
  const prefix=line&&start>0&&value[start-1]!=='\n'?'\n':'';
  const next=value.slice(0,start)+prefix+before+selected+after+value.slice(end);
  onChange(next);
  requestAnimationFrame(()=>{el.focus();const from=start+prefix.length+before.length;el.setSelectionRange(from,from+selected.length)});
 };
 const addImage=async(src:string|null)=>{
  if(!src)return;
  const alt=prompt('Descripción accesible de la imagen (obligatoria):','')||'';
  if(!alt.trim()){alert('La imagen necesita una descripción accesible.');return}
  insert({before:`\n![${alt.replace(/[[\]]/g,'')}](${src})\n`,line:true});
 };
 let html='';
 if(preview){try{html=renderBlog(value)}catch(error){html=`<p class="cms-error">${String((error as Error).message).replace(/</g,'&lt;')}</p>`}}
 return <div className="cms-field cms-markdoc">
  <label htmlFor={id}>{label}</label>{field.description&&<p className="cms-help">{field.description}</p>}
  <div className="cms-toolbar" role="toolbar" aria-label={`Formato de ${label}`}>
   {tools.map(([text,title,edit])=><button key={title} type="button" title={title} onClick={()=>insert(edit)} disabled={preview}>{text}</button>)}
   <button type="button" disabled={preview||busy} onClick={()=>{const input=document.createElement('input');input.type='file';input.accept='image/webp,image/jpeg,image/png';input.onchange=async()=>{const file=input.files?.[0];if(!file)return;setBusy(true);const src=await upload(file,folder);setBusy(false);addImage(src)};input.click()}}>{busy?'Subiendo…':'Imagen'}</button>
   <button type="button" disabled={preview} onClick={async()=>addImage(await pickMedia('image',null))}>Imagen de la biblioteca</button>
   <button type="button" className="cms-toggle" aria-pressed={preview} onClick={()=>setPreview(!preview)}>{preview?'Editar':'Vista previa'}</button>
  </div>
  {preview?<div className="cms-preview blog-body" dangerouslySetInnerHTML={{__html:html}}/>:<textarea ref={area} id={id} className="cms-code" value={value} rows={Math.min(40,Math.max(12,value.split('\n').length+2))} onChange={e=>onChange(e.target.value)} spellCheck/>}
  {errors[path]&&<p className="cms-error" role="alert">{errors[path]}</p>}
  <p className="cms-help">Formato: <code>## Subtítulo</code>, <code>**negrita**</code>, <code>_cursiva_</code>, <code>[enlace](https://…)</code>, <code>- lista</code>. Deja una línea en blanco entre párrafos.</p>
 </div>;
}
