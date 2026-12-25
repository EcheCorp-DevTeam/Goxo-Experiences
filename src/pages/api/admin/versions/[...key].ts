// /api/admin/versions/<key>/   GET: earlier versions of a document (?id=N returns that version's data)
//                              POST {id}: restores that version (the current one is kept in the history first)
import type {APIRoute} from 'astro';
import {db,json,fail,checkOrigin} from '../../../../cms/api';
import {listVersions,getVersion,saveDocument} from '../../../../cms/db';
import {sectionOf} from '../../../../cms/registry';
import {validateCMS,contentForValidation} from '../../../../cms/validate.mjs';
import {allDocuments} from '../../../../cms/store';

export const GET:APIRoute=async({params,url})=>{
 const key=String(params.key||'');
 if(!sectionOf(key))return fail(404,'Sección desconocida.');
 const id=Number(url.searchParams.get('id'));
 if(id){const data=await getVersion(db(),key,id);return data?json({ok:true,data}):fail(404,'Versión no encontrada.')}
 return json({ok:true,versions:await listVersions(db(),key)});
};

export const POST:APIRoute=async({params,request,locals})=>{
 const blocked=checkOrigin(request);if(blocked)return blocked;
 const key=String(params.key||'');
 if(!sectionOf(key))return fail(404,'Sección desconocida.');
 const {id}=await request.json().catch(()=>({})) as {id?:number};
 const data=id?await getVersion(db(),key,Number(id)):null;
 if(!data)return fail(404,'Versión no encontrada.');
 try{validateCMS(contentForValidation({...allDocuments(),[key]:data}))}catch(error){return fail(422,`Esa versión ya no encaja con el resto del sitio: ${(error as Error).message}`)}
 const saved=await saveDocument(db(),key,data,locals.cmsUser||'desconocido');
 return json({ok:true,updatedAt:saved.updatedAt});
};
