// Cloudflare Worker for production (see wrangler.jsonc). Serves dist/ through Static Assets and adds POST /api/contact.
// Runtime variables (Workers & Pages → goxo-experiences → Settings → Variables and Secrets):
//   BREVO_API_KEY       Secret. API key of the client's Brevo account.
//   CONTACT_FROM_EMAIL  "GOXO Experiences <web@goxoexperiences.com>" (domain authenticated in Brevo).
//   CONTACT_TO_EMAIL    Optional. Defaults to kaixo@goxoexperiences.com.
// Build variable (Settings → Build → Variables and secrets): PUBLIC_CONTACT_ENDPOINT=/api/contact.
import {handleContact} from '../server/contact.mjs';

const json=(status,body,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});

async function contact(request,env){
 if(request.method!=='POST')return json(405,{ok:false},{Allow:'POST'});
 if(!(request.headers.get('Content-Type')||'').includes('application/json'))return json(415,{ok:false});
 const raw=await request.text();
 if(raw.length>20000)return json(413,{ok:false});
 let body;
 try{body=JSON.parse(raw)}catch{return json(400,{ok:false})}
 const result=await handleContact(body,env);
 return json(result.status,result.body);
}

export default {
 async fetch(request,env){
  const {pathname}=new URL(request.url);
  if(pathname==='/api/contact'||pathname==='/api/contact/')return contact(request,env);
  if(pathname.startsWith('/api/'))return json(404,{ok:false});
  return env.ASSETS.fetch(request);
 },
};
