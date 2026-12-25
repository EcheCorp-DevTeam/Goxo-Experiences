// /api/admin/documents/<key>/  (key: site/tours, articles/<slug>, categories/<slug>...)
//   GET     the document and when it was last saved
//   PUT     {data, expected, slug?} saves it after checking the schema and the site rules; `expected` is the updatedAt the
//           editor loaded (another save in between returns 409); `slug` renames a collection entry
//   DELETE  removes a collection entry (it stays in the history)
import type {APIRoute} from 'astro';
import {db,json,fail,checkOrigin,mediaChecker} from '../../../../cms/api';
import {getDocument,saveDocument,deleteDocument} from '../../../../cms/db';
import {sectionOf,SLUG,LOCKED} from '../../../../cms/registry';
import {checkDocument} from '../../../../cms/validate-fields';
import {fillDefaults} from '../../../../cms/fields';
import {validateCMS,contentForValidation} from '../../../../cms/validate.mjs';
import {allDocuments} from '../../../../cms/store';

export const GET:APIRoute=async({params})=>{
 const key=String(params.key||'');
 if(!sectionOf(key))return fail(404,'Sección desconocida.');
 const document=await getDocument(db(),key);
 return document?json({ok:true,...document}):fail(404,'Este contenido no existe.');
};

export const PUT:APIRoute=async({params,request,locals})=>{
 const blocked=checkOrigin(request);if(blocked)return blocked;
 const key=String(params.key||'');
 const found=sectionOf(key);
 if(!found)return fail(404,'Sección desconocida.');
 let body:any;
 try{body=await request.json()}catch{return fail(400,'Datos no válidos.')}
 const {expected}=body||{};
 const data=fillDefaults(found.section.schema,body?.data);
 const stored=allDocuments()[key];
 for(const field of LOCKED[key]||[]){if(stored&&field in stored)data[field]=stored[field];else delete data[field]}
 let target=key;
 if(found.section.kind==='collection'&&body.slug&&body.slug!==found.slug){
  if(!SLUG.test(body.slug))return fail(400,'La URL solo puede tener minúsculas, números y guiones.');
  target=`${found.section.key}/${body.slug}`;
  if(allDocuments()[target])return fail(409,'Ya existe otra entrada con esa URL.');
 }
 const database=db();
 const problems=checkDocument(found.section.schema,data,await mediaChecker(database));
 if(problems.length)return fail(422,'Revisa los campos marcados.',{problems});
 // Site-wide rules (unique URLs, translations, references between tours, articles and categories...).
 const next={...allDocuments(),[target]:data};
 if(target!==key)delete next[key];
 try{validateCMS(contentForValidation(next))}catch(error){return fail(422,`No se ha guardado: ${(error as Error).message}`)}
 const user=locals.cmsUser||'desconocido';
 const saved=await saveDocument(database,target,data,user,target===key?(expected??null):null);
 if(!saved.ok)return fail(409,'Otra persona ha guardado este contenido mientras lo editabas. Recarga la página para ver su versión.',{updatedAt:saved.updatedAt});
 if(target!==key)await deleteDocument(database,key,user);
 return json({ok:true,key:target,updatedAt:saved.updatedAt});
};

export const DELETE:APIRoute=async({params,request,locals})=>{
 const blocked=checkOrigin(request);if(blocked)return blocked;
 const key=String(params.key||'');
 const found=sectionOf(key);
 if(!found||found.section.kind!=='collection')return fail(400,'Solo se pueden borrar entradas del blog o categorías.');
 const next={...allDocuments()};delete next[key];
 try{validateCMS(contentForValidation(next))}catch(error){return fail(422,`No se ha borrado: ${(error as Error).message}`)}
 return await deleteDocument(db(),key,locals.cmsUser||'desconocido')?json({ok:true}):fail(404,'Este contenido no existe.');
};
