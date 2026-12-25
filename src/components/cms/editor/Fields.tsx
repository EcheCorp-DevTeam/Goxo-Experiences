// Draws the form of a document from its schema (src/cms/fields.ts). Each field receives its value and an onChange that
// returns the new value; objects and lists rebuild themselves immutably, so unknown keys in the JSON are always kept.
import {useState,type ReactNode} from 'react';
import type {Field,ObjectField,ArrayField} from '../../../cms/fields';
import {defaultValue,labelProps} from '../../../cms/fields';
import {useEditor,join,anchor} from './context';
import MediaInput from './MediaInput';
import MarkdocInput from './MarkdocInput';

type Props={field:Field;value:any;onChange:(value:any)=>void;path:string;label?:string};

const isBilingual=(field:Field):field is ObjectField=>field.kind==='object'&&Object.keys(field.fields).sort().join()==='en,es'&&['text','markdoc'].includes(field.fields.es.kind)&&field.fields.es.kind===field.fields.en.kind;

function Help({text}:{text?:string}){return text?<p className="cms-help">{text}</p>:null}
function Problem({path}:{path:string}){const {errors}=useEditor();return errors[path]?<p className="cms-error" role="alert">{errors[path]}</p>:null}

export function FieldView({field,value,onChange,path,label}:Props):ReactNode{
 const {relations}=useEditor();
 const title=label??(field as any).label??'';
 const id=anchor(path);
 switch(field.kind){
  case 'text':{
   const common={id,value:value??'',onChange:(e:any)=>onChange(e.target.value),'aria-invalid':undefined};
   return <div className="cms-field"><label htmlFor={id}>{title}{field.validation?.isRequired&&<span className="cms-required" aria-hidden="true"> *</span>}</label><Help text={field.description}/>{field.multiline?<textarea {...common} rows={Math.min(14,Math.max(3,String(value??'').split('\n').length+1))}/>:<input type="text" {...common}/>}<Problem path={path}/></div>;
  }
  case 'url':return <div className="cms-field"><label htmlFor={id}>{title}</label><Help text={field.description}/><input id={id} type="url" placeholder="https://" value={value??''} onChange={e=>onChange(e.target.value.trim()?e.target.value:null)}/><Problem path={path}/></div>;
  case 'integer':return <div className="cms-field cms-short"><label htmlFor={id}>{title}</label><Help text={field.description}/><input id={id} type="number" step="1" value={value??''} onChange={e=>onChange(e.target.value===''?null:Math.round(Number(e.target.value)))}/><Problem path={path}/></div>;
  case 'checkbox':return <div className="cms-field cms-check"><label><input id={id} type="checkbox" checked={Boolean(value)} onChange={e=>onChange(e.target.checked)}/> {title}</label><Help text={field.description}/><Problem path={path}/></div>;
  case 'select':return <div className="cms-field"><label htmlFor={id}>{title}</label><Help text={field.description}/><select id={id} value={value??field.defaultValue} onChange={e=>onChange(e.target.value)}>{field.options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select><Problem path={path}/></div>;
  case 'relationship':{
   const options=relations[field.collection]||[];
   return <div className="cms-field"><label htmlFor={id}>{title}</label><Help text={field.description}/><select id={id} value={value??''} onChange={e=>onChange(e.target.value||null)}><option value="">— Elige —</option>{options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}{value&&!options.some(option=>option.value===value)&&<option value={value}>{value} (no existe)</option>}</select><Problem path={path}/></div>;
  }
  case 'image':case 'file':return <MediaInput field={field} value={value} onChange={onChange} id={id} label={title} path={path}/>;
  case 'markdoc':return <MarkdocInput field={field} value={value??''} onChange={onChange} id={id} label={title} path={path}/>;
  case 'slug':return <div className="cms-field"><label htmlFor={id}>{field.name.label}</label><input id={id} type="text" value={value??''} onChange={e=>onChange(e.target.value)}/><Problem path={path}/></div>;
  case 'object':return isBilingual(field)?<Bilingual field={field} value={value} onChange={onChange} path={path} label={title}/>:<ObjectView field={field} value={value} onChange={onChange} path={path} label={title}/>;
  case 'array':return <ArrayView field={field} value={value} onChange={onChange} path={path} label={title}/>;
 }
}

// Spanish and English side by side, the most common field of the site.
function Bilingual({field,value,onChange,path,label}:{field:ObjectField;value:any;onChange:(v:any)=>void;path:string;label:string}){
 const set=(lang:'es'|'en')=>(text:string)=>onChange({...(value||{}),[lang]:text});
 return <div className="cms-field cms-bilingual" id={anchor(path)}>{label&&<p className="cms-label">{label}</p>}<Help text={field.description}/>
  <div className="cms-pair">{(['es','en'] as const).map(lang=><div key={lang}><FieldView field={field.fields[lang]} value={value?.[lang]} onChange={set(lang)} path={join(path,lang)} label={lang==='es'?'Español':'English'}/></div>)}</div>
 </div>;
}

function ObjectView({field,value,onChange,path,label}:{field:ObjectField;value:any;onChange:(v:any)=>void;path:string;label?:string}){
 const object=value&&typeof value==='object'?value:{};
 const body=Object.entries(field.fields).map(([key,child])=><FieldView key={key} field={child} value={object[key]} onChange={next=>onChange({...object,[key]:next})} path={join(path,key)}/>);
 if(!path)return <>{body}</>;
 return <fieldset className="cms-group" id={anchor(path)}>{label&&<legend>{label}</legend>}<Help text={field.description}/>{body}</fieldset>;
}

function ArrayView({field,value,onChange,path,label}:{field:ArrayField;value:any;onChange:(v:any)=>void;path:string;label?:string}){
 const {errors}=useEditor();
 const list:any[]=Array.isArray(value)?value:[];
 // Items with a problem reported by the server open by themselves.
 const withErrors=new Set(Object.keys(errors).filter(key=>key.startsWith(path+'.')).map(key=>Number(key.slice(path.length+1).split('.')[0])));
 const [open,setOpen]=useState<Set<number>>(()=>{const hash=typeof location!=='undefined'?decodeURIComponent(location.hash.slice(1)):'';const match=hash.startsWith(anchor(path)+'-')?Number(hash.slice(anchor(path).length+1).split('-')[0]):NaN;return new Set(Number.isInteger(match)?[match]:[])});
 const simple=['text','relationship','image','file','url','integer','select'].includes(field.element.kind)||isBilingual(field.element);
 const update=(next:any[])=>onChange(next);
 const move=(from:number,to:number)=>{if(to<0||to>=list.length)return;const next=[...list];const [item]=next.splice(from,1);next.splice(to,0,item);update(next);setOpen(new Set([to]))};
 const remove=(index:number)=>{if(!confirm('¿Quitar este elemento de la lista? Puedes recuperarlo desde el historial después de guardar.'))return;update(list.filter((_,i)=>i!==index));setOpen(new Set())};
 const add=()=>{update([...list,defaultValue(field.element)]);setOpen(new Set([list.length]))};
 const duplicate=(index:number)=>{const next=[...list];next.splice(index+1,0,structuredClone(list[index]));update(next);setOpen(new Set([index+1]))};
 const itemTitle=(item:any,index:number)=>{
  let text='';
  try{text=field.itemLabel?.(labelProps(field.element,item))||''}catch{}
  if(!text&&typeof item==='string')text=item;
  if(!text&&item&&typeof item==='object')text=item.es||item.en||'';
  return `${index+1}. ${String(text||'Elemento').slice(0,90)}`;
 };
 const controls=(index:number)=><div className="cms-item-actions"><button type="button" onClick={()=>move(index,index-1)} disabled={index===0} aria-label="Subir">↑</button><button type="button" onClick={()=>move(index,index+1)} disabled={index===list.length-1} aria-label="Bajar">↓</button><button type="button" onClick={()=>duplicate(index)} aria-label="Duplicar">⧉</button><button type="button" className="danger" onClick={()=>remove(index)} aria-label="Quitar">✕</button></div>;
 return <fieldset className="cms-group cms-list" id={anchor(path)}>
  <legend>{label||'Lista'} <span className="cms-count">{list.length}</span></legend><Help text={field.description}/><Problem path={path}/>
  {list.map((item,index)=>{
   const itemPath=join(path,index);
   const child=<FieldView field={field.element} value={item} onChange={next=>{const copy=[...list];copy[index]=next;update(copy)}} path={itemPath} label={simple?itemTitle(item,index):''}/>;
   if(simple)return <div className="cms-item cms-item-simple" key={index}>{child}{controls(index)}</div>;
   const isOpen=open.has(index)||withErrors.has(index);
   return <div className={'cms-item'+(isOpen?' is-open':'')} key={index} id={anchor(itemPath)}>
    <div className="cms-item-head"><button type="button" className="cms-item-toggle" aria-expanded={isOpen} onClick={()=>{const next=new Set(open);isOpen?next.delete(index):next.add(index);setOpen(next)}}>{itemTitle(item,index)}</button>{controls(index)}</div>
    {isOpen&&<div className="cms-item-body">{child}</div>}
   </div>;
  })}
  <button type="button" className="cms-add" onClick={add}>+ Añadir {field.label?`a «${field.label}»`:'elemento'}</button>
 </fieldset>;
}
