// Runs before every page and endpoint:
//  - loads the latest content from D1 (src/cms/db.ts), so pages show what was last saved in /admin;
//  - closes /admin and /api/admin to anyone Cloudflare Access has not let in (src/cms/auth.ts);
//  - keeps a rendered copy of each public page in Cloudflare's cache, tied to the content version, so most visits are
//    served without rendering again; a save in /admin changes the version and the next visit renders the new content.
//    (The Cache API only works on the custom domain; on *.workers.dev every visit is rendered.)
import {defineMiddleware} from 'astro:middleware';
import {env} from 'cloudflare:workers';
import {refreshContent} from './cms/db';
import {contentVersion} from './cms/store';
import {cmsUser} from './cms/auth';

const isAdmin=(path:string)=>path==='/admin'||path.startsWith('/admin/')||path.startsWith('/api/admin/');

export const onRequest=defineMiddleware(async(context,next)=>{
 const path=context.url.pathname;
 // Page URLs always end in "/", as when the site was static: /about → /about/. Files (a dot in the last segment) are left alone.
 if((context.request.method==='GET'||context.request.method==='HEAD')&&!path.endsWith('/')&&!path.split('/').pop()!.includes('.'))
  return new Response(null,{status:301,headers:{Location:path+'/'+context.url.search}});
 const workerEnv=env as any;
 if(isAdmin(path)){
  const user=await cmsUser(context.request,workerEnv);
  if(!user){
   const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
   if(path.startsWith('/api/'))return new Response(JSON.stringify({ok:false,error:'No autorizado'}),{status:401,headers:{...headers,'Content-Type':'application/json'}});
   return new Response('<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>GOXO Studio</title><body style="font:16px/1.5 system-ui;max-width:34rem;margin:4rem auto;padding:0 1rem"><h1>Acceso restringido</h1><p>El panel de GOXO solo se abre después de identificarse con Cloudflare Access. Si ya tienes acceso, vuelve a entrar desde <a href="/admin/">/admin/</a>.</p>',{status:403,headers:{...headers,'Content-Type':'text/html;charset=utf-8'}});
  }
  context.locals.cmsUser=user;
 }
 if(!path.startsWith('/media/'))await refreshContent(workerEnv.DB);
 if(isAdmin(path)){
  const response=await next();
  response.headers.set('Cache-Control','no-store');response.headers.set('X-Robots-Tag','noindex, nofollow');
  return response;
 }
 const cacheable=context.request.method==='GET'&&!context.url.search&&!path.startsWith('/api/')&&!path.startsWith('/media/')&&typeof caches!=='undefined';
 const cache=cacheable?(caches as any).default as Cache:undefined;
 const key=cache?new Request(`${context.url.origin}${path}?content=${contentVersion()}`):undefined;
 if(cache&&key){
  const hit=await cache.match(key).catch(()=>undefined);
  if(hit){const page=new Response(hit.body,hit);page.headers.set('Cache-Control','public, max-age=0, must-revalidate');page.headers.delete('cf-cache-status');return page}
 }
 const response=await next();
 const html=(response.headers.get('Content-Type')||'').includes('text/html');
 // Browsers always revalidate pages, so a change saved in /admin shows on the next visit.
 if(html&&!response.headers.has('Cache-Control'))response.headers.set('Cache-Control','public, max-age=0, must-revalidate');
 if(cache&&key&&html&&response.status===200&&!response.headers.has('Set-Cookie')){
  const stored=response.clone();
  const copy=new Response(stored.body,stored);
  copy.headers.set('Cache-Control','public, max-age=86400');
  const put=cache.put(key,copy).catch(()=>{});
  const waitUntil=(context.locals as any).cfContext?.waitUntil;
  if(waitUntil)waitUntil.call((context.locals as any).cfContext,put);else await put;
 }
 return response;
});
