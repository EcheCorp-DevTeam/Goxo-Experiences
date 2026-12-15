// Vercel Function, kept for preview deployments on Vercel. Production runs on Cloudflare Pages (functions/api/contact.js).
// Both use the same Brevo logic in server/contact.mjs; see there and .env.example for the environment variables.
import {handleContact} from '../server/contact.mjs';
export {readEnquiry,composeEmail,composeAcknowledgement} from '../server/contact.mjs';

export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({ok:false})}
 let body=req.body;
 if(typeof body==='string'){try{body=JSON.parse(body)}catch{return res.status(400).json({ok:false})}}
 const result=await handleContact(body,process.env);
 return res.status(result.status).json(result.body);
}
