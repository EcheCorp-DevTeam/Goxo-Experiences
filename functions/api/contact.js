// Cloudflare Pages Function: POST /api/contact receives the "Plan your experience" form and emails it through Brevo.
// Set in Cloudflare → Workers & Pages → (project) → Settings → Variables and Secrets (Production and Preview):
//   BREVO_API_KEY       Secret. API key of the client's Brevo account (SMTP & API → API keys).
//   CONTACT_FROM_EMAIL  Sender on the domain authenticated in Brevo, e.g. "GOXO Experiences <web@goxoexperiences.com>".
//   CONTACT_TO_EMAIL    Optional. Recipient of the enquiries. Defaults to kaixo@goxoexperiences.com.
// And as a build variable: PUBLIC_CONTACT_ENDPOINT=/api/contact. Then redeploy.
import {handleContact} from '../../server/contact.mjs';

const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});

export async function onRequestPost({request,env}){
 if(!(request.headers.get('Content-Type')||'').includes('application/json'))return json(415,{ok:false});
 const raw=await request.text();
 if(raw.length>20000)return json(413,{ok:false});
 let body;
 try{body=JSON.parse(raw)}catch{return json(400,{ok:false})}
 const result=await handleContact(body,env);
 return json(result.status,result.body);
}

export function onRequest(){
 return new Response(null,{status:405,headers:{Allow:'POST'}});
}
