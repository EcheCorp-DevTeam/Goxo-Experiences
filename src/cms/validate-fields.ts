// Checks a document against its schema (src/cms/schema.ts) before it is saved: types, required fields, URL formats and
// that every photo, video or file points to a file that exists (bundled in public/media or uploaded to R2).
import type {Field} from './fields.ts';
export type Problem={path:string;message:string};

export function checkDocument(schema:Record<string,Field>,data:any,mediaExists:(path:string)=>boolean):Problem[]{
 const problems:Problem[]=[];
 const add=(path:string,message:string)=>problems.push({path,message});
 const walk=(field:Field,value:any,path:string,label:string)=>{
  const name=label||path;
  switch(field.kind){
   case 'text':case 'slug':{
    if(field.kind==='slug'){
     if(typeof value!=='string'||!value.trim())add(path,`«${name}» es obligatorio.`);
     return;
    }
    if(typeof value!=='string'){add(path,`«${name}» debe ser texto.`);return}
    if(field.validation?.isRequired&&!value.trim())add(path,`«${name}» es obligatorio.`);
    if(value&&field.validation?.pattern&&!field.validation.pattern.regex.test(value))add(path,`«${name}»: ${field.validation.pattern.message}.`);
    if(value.length>100_000)add(path,`«${name}» es demasiado largo.`);
    return;
   }
   case 'url':
    if(value===null||value===undefined||value==='')return;
    if(typeof value!=='string'||!/^https?:\/\/\S+$/i.test(value))add(path,`«${name}» debe ser una dirección que empiece por https://.`);
    return;
   case 'integer':
    if(value===null||value===undefined){if(field.validation?.isRequired)add(path,`«${name}» es obligatorio.`);return}
    if(!Number.isInteger(value))add(path,`«${name}» debe ser un número entero.`);
    return;
   case 'checkbox':if(typeof value!=='boolean')add(path,`«${name}» debe estar marcado o desmarcado.`);return;
   case 'select':if(!field.options.some(option=>option.value===value))add(path,`«${name}»: elige una de las opciones.`);return;
   case 'relationship':if(value!==null&&typeof value!=='string')add(path,`«${name}»: elige una opción de la lista.`);return;
   case 'image':case 'file':
    if(value===null||value===undefined||value===''){if(field.validation?.isRequired)add(path,`«${name}» es obligatorio.`);return}
    if(typeof value!=='string'||!/^\/media\/[^?#]+$/.test(value)||value.includes('..'))add(path,`«${name}»: ruta de archivo no válida.`);
    else if(!mediaExists(value))add(path,`«${name}»: no se encuentra el archivo ${value}. Súbelo de nuevo.`);
    return;
   case 'markdoc':if(typeof value!=='string')add(path,`«${name}» debe ser texto.`);return;
   case 'object':
    if(!value||typeof value!=='object'||Array.isArray(value)){add(path,`«${name}» no tiene el formato esperado.`);return}
    for(const [key,child] of Object.entries(field.fields))walk(child,value[key],path?`${path}.${key}`:key,childLabel(field,key,child,label));
    return;
   case 'array':
    if(!Array.isArray(value)){add(path,`«${name}» debe ser una lista.`);return}
    if(value.length>500)add(path,`«${name}» tiene demasiados elementos.`);
    value.forEach((item,index)=>walk(field.element,item,`${path}.${index}`,`${field.label||name} ${index+1}`));
    return;
  }
 };
 walk({kind:'object',fields:schema},data,'','');
 return problems;
}
// "Precio · English" reads better than "English" alone in an error message.
function childLabel(parent:Extract<Field,{kind:'object'}>,key:string,child:Field,parentLabel:string){
 const own=(child as any).label||key;
 const isLanguage=key==='es'||key==='en';
 const outer=parent.label||parentLabel;
 return isLanguage&&outer?`${outer} · ${own}`:own;
}
