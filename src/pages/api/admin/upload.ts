// POST /api/admin/upload/  (multipart: file, folder) — stores a photo, video or subtitle file in R2 and lists it in D1.
// Files are served from /media/uploads/<folder>/<name>-<code>.<ext> (src/pages/media/uploads/[...path].ts). The random code
// means a new upload never replaces a file that is already in use. The editor converts photos to WebP before sending them.
import type {APIRoute} from 'astro';
import {db,bucket,json,fail,checkOrigin} from '../../../cms/api';
import {recordMedia} from '../../../cms/db';
import {imageSize} from '../../../data/image-size.mjs';

const TYPES:Record<string,{ext:string;max:number}>={
 'image/webp':{ext:'webp',max:15},'image/jpeg':{ext:'jpg',max:15},'image/png':{ext:'png',max:15},'image/avif':{ext:'avif',max:15},
 'video/mp4':{ext:'mp4',max:95},'video/webm':{ext:'webm',max:95},'text/vtt':{ext:'vtt',max:1},
};
const slugify=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\.[a-z0-9]+$/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'archivo';

export const POST:APIRoute=async({request,locals})=>{
 const blocked=checkOrigin(request);if(blocked)return blocked;
 let form:FormData;
 try{form=await request.formData()}catch{return fail(400,'No se recibió ningún archivo.')}
 const file=form.get('file');
 if(!(file instanceof File))return fail(400,'No se recibió ningún archivo.');
 const type=file.type||(file.name.toLowerCase().endsWith('.vtt')?'text/vtt':'');
 const rule=TYPES[type];
 if(!rule)return fail(415,'Formato no admitido. Usa WebP, JPEG, PNG o AVIF para fotos, MP4 o WebM para vídeos y VTT para subtítulos.');
 if(file.size>rule.max*1024*1024)return fail(413,`El archivo pesa demasiado (máximo ${rule.max} MB).`);
 const folder=String(form.get('folder')||'general').split('/').map(slugify).filter(Boolean).join('/').slice(0,80)||'general';
 const code=crypto.randomUUID().slice(0,8);
 const date=new Date().toISOString().slice(0,7).replace('-','/');
 const path=`/media/uploads/${folder}/${date}/${slugify(file.name)}-${code}.${rule.ext}`;
 const bytes=new Uint8Array(await file.arrayBuffer());
 const size=type.startsWith('image/')?imageSize(bytes.subarray(0,512*1024)):null;
 await bucket().put(path.slice(1),bytes,{httpMetadata:{contentType:type,cacheControl:'public, max-age=31536000, immutable'}});
 await recordMedia(db(),{path,type,size:file.size,width:size?.width,height:size?.height,user:locals.cmsUser||'desconocido'});
 return json({ok:true,path,type,size:file.size,width:size?.width??null,height:size?.height??null});
};
