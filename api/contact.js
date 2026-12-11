// Vercel Function: receives the "Plan your experience" form and emails it to GOXO.
// Set in Vercel → Settings → Environment Variables:
//   RESEND_API_KEY      API key of the transactional email account (resend.com), paid for by the client.
//   CONTACT_FROM_EMAIL  Sender on a domain verified in that account, e.g. "GOXO web <web@goxoexperiences.com>".
//   CONTACT_TO_EMAIL    Optional. Recipient of the enquiries. Defaults to kaixo@goxoexperiences.com.
// Then set PUBLIC_CONTACT_ENDPOINT=/api/contact and redeploy.
// The email carries the consent record (privacy policy version, newsletter choice and time), so it doubles as the register.
const DEFAULT_TO='kaixo@goxoexperiences.com';
const clean=(value,max)=>String(value??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim().slice(0,max);
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const interestNames={'food-wine':'Gastronomía y vino','producers-crafts':'Productores locales y artesanía','culture-city':'Cultura y paseos por la ciudad',hiking:'Senderismo',birdwatching:'Observación de aves',surfing:'Surf','outdoor-other':'Otras aventuras al aire libre',wellness:'Bienestar y relajación'};

export function readEnquiry(body){
 if(!body||typeof body!=='object')throw new Error('Invalid body');
 const enquiry={
  language:body.language==='en'?'en':'es',
  name:clean(body.name,80),email:clean(body.email,150),tour:clean(body.tour,160),tourId:clean(body.tourId,80),
  guests:Number(body.guests),date:clean(body.date,10),tourLanguage:body.tourLanguage==='en'?'en':body.tourLanguage==='es'?'es':'',
  message:clean(body.message,1500),interests:Array.isArray(body.interests)?body.interests.filter(item=>interestNames[item]).slice(0,8):[],interestsNote:clean(body.interestsNote,1000),
  page:clean(body.page,200),
 };
 if(!enquiry.name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiry.email)||!Number.isInteger(enquiry.guests)||enquiry.guests<1||enquiry.guests>10)throw new Error('Invalid enquiry');
 if(enquiry.date&&!/^\d{4}-\d{2}-\d{2}$/.test(enquiry.date))throw new Error('Invalid date');
 const consent=body.consent||{};
 // An enquiry is only accepted with the privacy policy accepted; the newsletter stays an independent, optional choice.
 if(consent.privacyAccepted!==true)throw new Error('Privacy policy not accepted');
 enquiry.consent={privacyPolicyVersion:clean(consent.privacyPolicyVersion,20),privacyText:clean(consent.privacyText,200),newsletter:consent.newsletter===true,newsletterText:consent.newsletter===true?clean(consent.newsletterText,300):'',recordedAt:clean(consent.recordedAt,40)};
 return enquiry;
}

export function composeEmail(enquiry,receivedAt=new Date().toISOString()){
 const yes=enquiry.consent.newsletter;
 const rows=[
  ['Nombre',enquiry.name],['Correo',enquiry.email],['Experiencia',enquiry.tour],['Personas',enquiry.guests>=10?'10+':String(enquiry.guests)],
  ['Fecha aproximada',enquiry.date||'Sin indicar'],['Idioma del tour',enquiry.tourLanguage==='en'?'Inglés':enquiry.tourLanguage==='es'?'Español':'Sin indicar'],
  ['Idioma de la web',enquiry.language==='en'?'Inglés':'Español'],
  ...(enquiry.interests.length?[['Intereses',enquiry.interests.map(item=>interestNames[item]).join(', ')]]:[]),
  ...(enquiry.interestsNote?[['Notas del viaje',enquiry.interestsNote]]:[]),
  ['Mensaje',enquiry.message||'(sin mensaje)'],
 ];
 const consentRows=[
  ['Política de privacidad',`Aceptada (versión ${enquiry.consent.privacyPolicyVersion||'sin indicar'}): "${enquiry.consent.privacyText}"`],
  ['Newsletter',yes?`SÍ, consentimiento expreso: "${enquiry.consent.newsletterText}"`:'NO. No añadir a la lista de correo.'],
  ['Registrado en el navegador',enquiry.consent.recordedAt||'Sin indicar'],['Recibido en el servidor',receivedAt],['Página',enquiry.page||'/contact/'],
 ];
 const subject=`Nueva consulta web: ${enquiry.name} · ${enquiry.tour}${yes?' · Newsletter: SÍ':''}`.slice(0,180);
 const text=[...rows.map(([k,v])=>`${k}: ${v}`),'','REGISTRO DE CONSENTIMIENTO',...consentRows.map(([k,v])=>`${k}: ${v}`)].join('\n');
 const table=list=>`<table cellpadding="6" style="border-collapse:collapse;font:15px/1.5 Arial,sans-serif">${list.map(([k,v])=>`<tr><th align="left" valign="top" style="color:#475061">${escape(k)}</th><td style="white-space:pre-wrap">${escape(v)}</td></tr>`).join('')}</table>`;
 const html=`${table(rows)}<h3 style="font:600 15px Arial,sans-serif;margin-top:24px">Registro de consentimiento</h3>${table(consentRows)}`;
 return{subject,text,html};
}

export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({ok:false})}
 let body=req.body;
 if(typeof body==='string'){try{body=JSON.parse(body)}catch{return res.status(400).json({ok:false})}}
 // Bots: the hidden "website" field is filled, or the form was sent in under three seconds. Answer as if sent.
 if(body?.website||Number(body?.elapsed)<3000)return res.status(200).json({ok:true});
 let enquiry;
 try{enquiry=readEnquiry(body)}catch{return res.status(400).json({ok:false})}
 const key=process.env.RESEND_API_KEY,from=process.env.CONTACT_FROM_EMAIL,to=process.env.CONTACT_TO_EMAIL||DEFAULT_TO;
 if(!key||!from)return res.status(503).json({ok:false,error:'Email service is not configured'});
 const email=composeEmail(enquiry);
 try{
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({from,to:[to],reply_to:enquiry.email,subject:email.subject,text:email.text,html:email.html})});
  if(!response.ok)return res.status(502).json({ok:false});
 }catch{return res.status(502).json({ok:false})}
 return res.status(200).json({ok:true});
}
