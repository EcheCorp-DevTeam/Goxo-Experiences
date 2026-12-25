// Serves the files uploaded from /admin, stored in R2 (bucket goxo-media). Supports byte ranges, so videos can be seeked.
import type {APIRoute} from 'astro';
import {bucket} from '../../../cms/api';

export const GET:APIRoute=async({params,request})=>{
 const key='media/uploads/'+String(params.path||'');
 if(key.includes('..'))return new Response('Not found',{status:404});
 const range=request.headers.get('Range');
 const object=await bucket().get(key,{range:range?request.headers:undefined,onlyIf:request.headers});
 if(!object)return new Response('Not found',{status:404,headers:{'Cache-Control':'public, max-age=60'}});
 const headers=new Headers();
 object.writeHttpMetadata(headers);
 headers.set('ETag',object.httpEtag);
 headers.set('Accept-Ranges','bytes');
 headers.set('X-Content-Type-Options','nosniff');
 if(!('body' in object)||!object.body)return new Response(null,{status:304,headers});
 if(range&&object.range&&'offset' in object.range){
  const start=object.range.offset??0,length=object.range.length??object.size-start;
  headers.set('Content-Range',`bytes ${start}-${start+length-1}/${object.size}`);
  headers.set('Content-Length',String(length));
  return new Response(object.body,{status:206,headers});
 }
 headers.set('Content-Length',String(object.size));
 return new Response(object.body,{headers});
};
export const HEAD=GET;
