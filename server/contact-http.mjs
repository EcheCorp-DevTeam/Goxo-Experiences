// HTTP wrapper of the contact form (used by src/pages/api/contact.ts): only JSON posts of a reasonable size reach Brevo.
import {handleContact} from './contact.mjs';

const json=(status,body,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});

export async function contactResponse(request,env,options){
 if(request.method!=='POST')return json(405,{ok:false},{Allow:'POST'});
 if(!(request.headers.get('Content-Type')||'').includes('application/json'))return json(415,{ok:false});
 const raw=await request.text();
 if(raw.length>20000)return json(413,{ok:false});
 let body;
 try{body=JSON.parse(raw)}catch{return json(400,{ok:false})}
 const result=await handleContact(body,env,options);
 return json(result.status,result.body);
}
