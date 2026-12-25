// Photo, video or file field: shows the current file, uploads a new one to R2, or picks one already on the site.
import {useRef,useState} from 'react';
import type {FileField} from '../../../cms/fields';
import {useEditor} from './context';

const folderOf=(publicPath:string)=>publicPath.replace(/^\/media\//,'').replace(/\/$/,'')||'general';
export default function MediaInput({field,value,onChange,id,label,path}:{field:FileField;value:string|null;onChange:(v:string|null)=>void;id:string;label:string;path:string}){
 const {upload,pickMedia,errors}=useEditor();
 const input=useRef<HTMLInputElement>(null);
 const [busy,setBusy]=useState(false);
 const image=field.kind==='image';
 const accept=image?'image/webp,image/jpeg,image/png,image/avif':'video/mp4,video/webm,.vtt,text/vtt';
 const send=async(file?:File|null)=>{
  if(!file)return;
  setBusy(true);
  const path=await upload(file,folderOf(field.publicPath));
  setBusy(false);
  if(path)onChange(path);
 };
 return <div className="cms-field cms-media" id={id}>
  <p className="cms-label">{label}</p>{field.description&&<p className="cms-help">{field.description}</p>}
  <div className="cms-media-row"
   onDragOver={e=>{e.preventDefault()}}
   onDrop={e=>{e.preventDefault();send(e.dataTransfer.files?.[0])}}>
   {image?<div className="cms-thumb">{value?<img src={value} alt="" loading="lazy"/>:<span>Sin foto</span>}</div>:<div className="cms-thumb cms-thumb-file"><span>{value?value.split('/').pop():'Sin archivo'}</span></div>}
   <div className="cms-media-actions">
    <input className="cms-path" aria-label={`${label}: ruta del archivo`} type="text" value={value??''} placeholder="/media/…" onChange={e=>onChange(e.target.value.trim()||null)}/>
    <div>
     <button type="button" onClick={()=>input.current?.click()} disabled={busy}>{busy?'Subiendo…':image?'Subir foto':'Subir archivo'}</button>
     <button type="button" onClick={async()=>{const chosen=await pickMedia(image?'image':'file',value);if(chosen)onChange(chosen)}}>Elegir de la biblioteca</button>
     {value&&<a href={value} target="_blank" rel="noreferrer">Abrir</a>}
     {value&&<button type="button" className="danger" onClick={()=>onChange(null)}>Quitar</button>}
    </div>
    <input ref={input} type="file" hidden accept={accept} onChange={e=>{send(e.target.files?.[0]);e.target.value=''}}/>
   </div>
  </div>
  {errors[path]&&<p className="cms-error" role="alert">{errors[path]}</p>}
 </div>;
}
