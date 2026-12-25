// Helpers shared by the /api/admin endpoints.
import {env} from 'cloudflare:workers';
import library from '../data/media-library.json';
import {allDocuments} from './store';
import {sameOrigin} from './auth';
import type {Db} from './db';

export const db=()=>(env as any).DB as Db;
export const bucket=()=>(env as any).MEDIA as R2Bucket;
export const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export const fail=(status:number,error:string,extra:Record<string,unknown>={})=>json({ok:false,error,...extra},status);
// State-changing requests must come from the panel itself.
export const checkOrigin=(request:Request)=>sameOrigin(request)?null:fail(403,'Petición no permitida desde otro sitio.');

const bundled=new Set<string>(library.files);
// True when a /media path is a file bundled with the site or a file uploaded to R2 (listed in D1).
export async function mediaChecker(database:Db){
 const {results}=await database.prepare('SELECT path FROM media').all<{path:string}>();
 const uploaded=new Set(results.map(row=>row.path));
 return (path:string)=>bundled.has(path)||uploaded.has(path);
}
export const currentDocuments=()=>allDocuments();
export const bundledMedia=()=>library.files;
