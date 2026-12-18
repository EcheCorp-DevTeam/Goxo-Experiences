// Corporate enquiry form (/incentive-travel-bilbao/). Posts to the same endpoint as the contact form with kind 'corporate';
// server/contact.mjs emails it to kaixo@ through Brevo and sends the acknowledgement.
import settings from '../content/site/settings.json';
import {makeConsentRecord} from './state';
import {track} from './analytics';

function initializeCorporateForm(){
 const form=document.querySelector<HTMLFormElement>('#corporate-form');
 if(!form)return;
 const lang=document.documentElement.lang==='en'?'en':'es';
 const say=(es:string,en:string)=>lang==='en'?en:es;
 const status=form.querySelector<HTMLElement>('.form-status')!;
 const show=(message:string)=>{status.textContent=message;status.hidden=false};
 const started=Date.now();
 const submit=async(event:SubmitEvent)=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  const data=new FormData(form);
  const endpoint=import.meta.env.PUBLIC_CONTACT_ENDPOINT;
  if(!endpoint){show(say(`El envío por correo aún no está activo. Escribe a ${settings.email}.`,`Email sending is not active yet. Please write to ${settings.email}.`));return}
  const payload={kind:'corporate',language:lang,name:String(data.get('name')||'').trim(),company:String(data.get('company')||'').trim(),email:String(data.get('email')||'').trim(),groupSize:String(data.get('groupSize')||''),dates:String(data.get('dates')||'').trim(),message:String(data.get('message')||'').trim(),consent:makeConsentRecord({privacyAccepted:data.get('privacy')==='accepted',newsletter:data.get('newsletter')==='yes'},lang),website:String(data.get('website')||''),elapsed:Date.now()-started,page:location.pathname};
  const button=form.querySelector<HTMLButtonElement>('button[type=submit]')!;button.disabled=true;
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload)});
   if(!response.ok)throw new Error('Request failed');
   track('form_submit',{form_id:'corporate-enquiry'});
   form.reset();show(form.dataset.sent||'');
  }catch{show(say(`No se pudo enviar tu consulta. Inténtalo de nuevo o escribe a ${settings.email}.`,`We couldn't send your enquiry. Please try again or write to ${settings.email}.`))}
  finally{button.disabled=false}
 };
 form.addEventListener('submit',submit);
 return()=>form.removeEventListener('submit',submit);
}
let cleanup:(()=>void)|undefined;
document.addEventListener('astro:before-swap',()=>cleanup?.());
document.addEventListener('astro:page-load',()=>{cleanup?.();cleanup=initializeCorporateForm();});
