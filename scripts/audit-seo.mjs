// SEO audit of the rendered site, including what crawlers see without JavaScript.
// The pages are rendered by the Worker, so the audit crawls a running copy of the site:
//   npm run build && npm run preview            (in another terminal)
//   node scripts/audit-seo.mjs [--production] [--url http://localhost:4321]
// Use --production with a build made with PUBLIC_INDEXABLE=true (npm run build:release). Results: output/seo/audit.json.
import fs from 'node:fs';
const production=process.argv.includes('--production');
const urlFlag=process.argv.indexOf('--url');
const origin=(urlFlag>0?process.argv[urlFlag+1]:'http://localhost:4321').replace(/\/$/,'');
const rows=[],errors=[];
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
const attr=(tag,key)=>decode(tag?.match(new RegExp(`\\b${key}="([^"]*)"`))?.[1]||'');
const status=new Map();
async function check(pathname){
 if(!status.has(pathname))status.set(pathname,fetch(origin+pathname,{method:'HEAD',redirect:'manual'}).then(r=>r.status).catch(()=>0));
 return status.get(pathname);
}
const queue=['/','/es/'],seen=new Set(queue);
while(queue.length&&seen.size<400){
 const url=queue.shift();
 const response=await fetch(origin+url,{redirect:'manual'});
 if(response.status>=300&&response.status<400)continue;
 if(!(response.headers.get('content-type')||'').includes('text/html'))continue;
 const html=await response.text();
 if(response.status!==200){errors.push(`${url}: HTTP ${response.status}`);continue}
 const tags=html.match(/<(?:meta|link)\b[^>]*>/g)||[];
 const meta=name=>attr(tags.find(t=>attr(t,'name')===name),'content');
 const canonical=attr(tags.find(t=>attr(t,'rel')==='canonical'),'href');
 const title=decode(html.match(/<title>(.*?)<\/title>/s)?.[1]||'');
 const h1=(html.match(/<h1\b/g)||[]).length;
 const schemas=[...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(m=>{try{return JSON.parse(m[1])}catch{errors.push(url+': invalid JSON-LD');return null}});
 const commercial=/^\/(?:es\/)?(?:$|about\/|contact\/|experiences\/)/.test(url);
 if(!title||!meta('description')||!canonical||h1!==1)errors.push(url+': missing title, description, canonical or single H1');
 if(commercial){
  if(!schemas.some(s=>s?.['@graph']?.some(n=>n['@type']==='WebSite')))errors.push(url+': missing entity graph');
  for(const lang of ['en','es','x-default'])if(!tags.some(t=>attr(t,'hreflang')===lang))errors.push(url+': missing hreflang '+lang);
  if(production&&meta('robots').includes('noindex'))errors.push(url+': production commercial page is noindex');
 }
 if(!production&&!meta('robots').includes('noindex'))errors.push(url+': review page is indexable');
 for(const tag of html.match(/<a\b[^>]*>/g)||[]){
  const href=attr(tag,'href');if(!href.startsWith('/')||href.startsWith('//'))continue;
  const pathname=href.split(/[?#]/)[0];
  if(pathname.startsWith('/admin/')||pathname.startsWith('/api/'))continue;
  const code=await check(pathname);
  if(code>=400||code===0)errors.push(url+': broken internal link '+href);
  else if(code===200&&!seen.has(pathname)&&!/\.[a-z0-9]+$/i.test(pathname)){seen.add(pathname);queue.push(pathname)}
 }
 for(const tag of html.match(/<img\b[^>]*>/g)||[]){const src=attr(tag,'src');if(src.startsWith('/')&&await check(src.split(/[?#]/)[0])!==200)errors.push(url+': missing image '+src)}
 rows.push({url,title,titleLength:title.length,descriptionLength:meta('description').length,h1,robots:meta('robots'),canonical,commercial});
}
const sitemap=await (await fetch(origin+'/sitemap.xml')).text();
const sitemapUrls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>decode(match[1]));
const sitemapSet=new Set(sitemapUrls);
const canonicals=new Set(rows.map(row=>row.canonical));
if(sitemapSet.size!==sitemapUrls.length)errors.push('Sitemap contains duplicate URLs');
for(const row of rows.filter(row=>row.commercial))if(!sitemapSet.has(row.canonical))errors.push(row.url+': commercial URL missing from sitemap');
for(const url of sitemapSet)if(!canonicals.has(url))errors.push(url+': sitemap URL has no matching canonical page');
if(!sitemap.includes('xmlns:xhtml='))errors.push('Sitemap lacks language alternatives');
const robots=await (await fetch(origin+'/robots.txt')).text();
if(production){
 if(![401,403].includes(await check('/admin/')))errors.push('Public release opens /admin/ without Cloudflare Access');
 if(await check('/experiencias/detalle/')!==404)errors.push('Public release includes the draft page /experiencias/detalle/');
}
if(production?robots.includes('Disallow: /\n'):!robots.includes('Disallow: /\n'))errors.push('robots environment policy mismatch');
fs.mkdirSync('output/seo',{recursive:true});
fs.writeFileSync('output/seo/audit.json',JSON.stringify({mode:production?'production':'review',origin,pages:rows,errors},null,2)+'\n');
console.log(`${rows.length} HTML pages checked; ${rows.filter(r=>r.commercial).length} commercial pages; ${errors.length} errors.`);
for(const error of errors)console.error(error);
if(errors.length)process.exitCode=1;
