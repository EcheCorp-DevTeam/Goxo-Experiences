// Rendered pages for the tests. The pages are rendered by the Cloudflare Worker from the CMS content, so there is no
// dist/*.html any more: this starts the built Worker (`astro preview`, after `npm run build`) on a spare port, reads every
// page reachable from the home pages once, and stops it. Set SITE_URL to test a server that is already running.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
async function waitFor(origin,child){
 for(let i=0;i<120;i++){
  if(child&&child.exitCode!==null)throw new Error('astro preview stopped. Run `npm run build` first.');
  try{const response=await fetch(origin+'/');if(response.ok)return}catch{}
  await new Promise(resolve=>setTimeout(resolve,500));
 }
 throw new Error('astro preview did not start in 60 s.');
}
async function crawl(origin){
 // Pages that no menu links to are added by hand.
 const pages=new Map(),queue=['/','/es/','/terms-conditions/','/es/terms-conditions/','/cancellation-policy/','/es/cancellation-policy/','/credits/','/es/credits/'],seen=new Set(queue);
 while(queue.length){
  const path=queue.shift();
  const response=await fetch(origin+path,{redirect:'manual'});
  if(response.status!==200||!(response.headers.get('content-type')||'').includes('text/html'))continue;
  const html=await response.text();
  pages.set(path,html);
  for(const [,href] of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)/g)){
   if(seen.has(href)||href.startsWith('//')||href.startsWith('/admin/')||href.startsWith('/api/')||/\.[a-z0-9]+$/i.test(href))continue;
   seen.add(href);queue.push(href);
  }
 }
 return pages;
}
async function load(){
 if(process.env.SITE_URL)return crawl(process.env.SITE_URL.replace(/\/$/,''));
 const port=4400+Math.floor(Math.random()*400);
 const child=spawn(process.execPath,['node_modules/astro/bin/astro.mjs','preview','--port',String(port),'--ignore-lock'],{cwd:root,stdio:'ignore',env:{...process.env,CI:'1'}});
 const stop=()=>{try{child.kill()}catch{}};
 process.once('exit',stop);
 try{const origin=`http://127.0.0.1:${port}`;await waitFor(origin,child);return await crawl(origin)}
 finally{stop()}
}
const pages=await load();
// page('about/index.html') or page('/about/'): the HTML of that page, as dist/ used to hold it.
export function page(file){
 const path=file.startsWith('/')?file:'/'+file.replace(/^dist\//,'').replace(/index\.html$/,'');
 const html=pages.get(path);
 if(html===undefined)throw new Error(`Page not rendered: ${path}`);
 return html;
}
