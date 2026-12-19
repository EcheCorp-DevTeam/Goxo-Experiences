// Shared logic of the "Plan your experience" form, independent of the hosting.
// Used by the Cloudflare Worker (worker/index.js, production), the Pages Function (functions/api/contact.js) and the Vercel adapter (api/contact.js).
// Email goes through the client's Brevo account (https://developers.brevo.com/reference/send-transac-email):
//   1. A notification to GOXO (CONTACT_TO_EMAIL, kaixo@ by default) with reply-to set to the visitor.
//   2. An acknowledgement to the visitor, in the language of the page, that does NOT confirm availability or a booking.
// Visitors are NOT saved as Brevo contacts: that is CRM work, quoted separately.
// The notification carries the consent record (privacy policy version, newsletter choice and time), so it doubles as the register.
const DEFAULT_TO='kaixo@goxoexperiences.com';
const BREVO_URL='https://api.brevo.com/v3/smtp/email';
const clean=(value,max)=>String(value??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim().slice(0,max);
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const interestNames={'food-wine':'Gastronomía y vino','producers-crafts':'Productores locales y artesanía','culture-city':'Cultura y paseos por la ciudad',hiking:'Senderismo',birdwatching:'Observación de aves',surfing:'Surf','outdoor-other':'Otras aventuras al aire libre',wellness:'Bienestar y relajación'};
const EMAIL=/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

export function readEnquiry(body){
 if(!body||typeof body!=='object')throw new Error('Invalid body');
 const enquiry={
  language:body.language==='en'?'en':'es',
  name:clean(body.name,80),email:clean(body.email,150),tour:clean(body.tour,160),tourId:clean(body.tourId,80),
  guests:Number(body.guests),date:clean(body.date,10),tourLanguage:body.tourLanguage==='en'?'en':body.tourLanguage==='es'?'es':'',
  message:clean(body.message,1500),interests:Array.isArray(body.interests)?body.interests.filter(item=>interestNames[item]).slice(0,8):[],interestsNote:clean(body.interestsNote,1000),
  page:clean(body.page,200),
 };
 // Corporate page (/incentive-travel-bilbao/): company, group size and free-text dates instead of guests and a calendar date.
 if(body.kind==='corporate'){
  Object.assign(enquiry,{kind:'corporate',company:clean(body.company,120),groupSize:body.groupSize===''||body.groupSize==null?null:Number(body.groupSize),dates:clean(body.dates,120),tour:'Viaje para empresas / agencia',guests:null,date:''});
  if(!enquiry.name||!EMAIL.test(enquiry.email)||!enquiry.message||(enquiry.groupSize!==null&&(!Number.isInteger(enquiry.groupSize)||enquiry.groupSize<1||enquiry.groupSize>999)))throw new Error('Invalid enquiry');
 }else{
 enquiry.kind='private';
 if(!enquiry.name||!EMAIL.test(enquiry.email)||!Number.isInteger(enquiry.guests)||enquiry.guests<1||enquiry.guests>10)throw new Error('Invalid enquiry');
 if(enquiry.date&&!/^\d{4}-\d{2}-\d{2}$/.test(enquiry.date))throw new Error('Invalid date');
 }
 const consent=body.consent||{};
 // An enquiry is only accepted with the privacy policy accepted; the newsletter stays an independent, optional choice.
 if(consent.privacyAccepted!==true)throw new Error('Privacy policy not accepted');
 enquiry.consent={privacyPolicyVersion:clean(consent.privacyPolicyVersion,20),privacyText:clean(consent.privacyText,200),newsletter:consent.newsletter===true,newsletterText:consent.newsletter===true?clean(consent.newsletterText,300):'',recordedAt:clean(consent.recordedAt,40)};
 return enquiry;
}

const table=list=>`<table cellpadding="6" style="border-collapse:collapse;font:15px/1.5 Arial,sans-serif">${list.map(([k,v])=>`<tr><th align="left" valign="top" style="color:#475061">${escape(k)}</th><td style="white-space:pre-wrap">${escape(v)}</td></tr>`).join('')}</table>`;

// Notification to GOXO, always in Spanish.
export function composeEmail(enquiry,receivedAt=new Date().toISOString()){
 const yes=enquiry.consent.newsletter;
 const corporate=enquiry.kind==='corporate';
 const rows=corporate?[
  ['Tipo','Empresas / agencias'],['Nombre',enquiry.name],['Empresa / agencia',enquiry.company||'Sin indicar'],['Correo',enquiry.email],
  ['Participantes',enquiry.groupSize?String(enquiry.groupSize):'Sin indicar'],['Fechas previstas',enquiry.dates||'Sin indicar'],
  ['Idioma de la web',enquiry.language==='en'?'Inglés':'Español'],['Mensaje',enquiry.message],
 ]:[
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
  ['Registrado en el navegador',enquiry.consent.recordedAt||'Sin indicar'],['Recibido en el servidor',receivedAt],['Página',enquiry.page||(corporate?'/incentive-travel-bilbao/':'/contact/')],
 ];
 const subject=(corporate?`Nueva consulta de empresa: ${enquiry.name}${enquiry.company?` · ${enquiry.company}`:''}${yes?' · Newsletter: SÍ':''}`:`Nueva consulta web: ${enquiry.name} · ${enquiry.tour}${yes?' · Newsletter: SÍ':''}`).slice(0,180);
 const text=[...rows.map(([k,v])=>`${k}: ${v}`),'','Responde a este correo para contestar directamente a la persona.','','REGISTRO DE CONSENTIMIENTO',...consentRows.map(([k,v])=>`${k}: ${v}`)].join('\n');
 const html=`${table(rows)}<p style="font:14px/1.5 Arial,sans-serif;color:#475061">Responde a este correo para contestar directamente a la persona.</p><h3 style="font:600 15px Arial,sans-serif;margin-top:24px">Registro de consentimiento</h3>${table(consentRows)}`;
 return{subject,text,html};
}

// Acknowledgement to the visitor. It must not confirm availability, a price or a booking.
// It repeats only values the form validates (guests, date, tour language), never free text such as the name or
// the message, so the form cannot be used to send someone else an email with arbitrary content.
export function composeAcknowledgement(enquiry){
 const en=enquiry.language==='en';
 const t=(es,english)=>en?english:es;
 const guests=enquiry.guests>=10?'10+':String(enquiry.guests);
 const tourLanguage=enquiry.tourLanguage==='en'?t('Inglés','English'):enquiry.tourLanguage==='es'?t('Español','Spanish'):t('Sin indicar','Not specified');
 const rows=enquiry.kind==='corporate'?[[t('Participantes','Group size'),enquiry.groupSize?String(enquiry.groupSize):t('Sin indicar','Not specified')]]:[[t('Personas','Guests'),guests],[t('Fecha aproximada','Approximate date'),enquiry.date||t('Sin indicar','Not specified')],[t('Idioma del tour','Tour language'),tourLanguage]];
 const subject=t('Hemos recibido tu consulta · GOXO Experiences','We have received your enquiry · GOXO Experiences');
 const paragraphs=[
  t('Hola:','Hello,'),
  enquiry.kind==='corporate'?t('Gracias por escribir a GOXO Experiences. Hemos recibido tu consulta y Endika te responderá personalmente por correo electrónico para dar forma al programa.','Thank you for writing to GOXO Experiences. We have received your enquiry and Endika will reply to you personally by email to help shape the programme.'):t('Gracias por escribir a GOXO Experiences. Hemos recibido tu consulta y Endika te responderá personalmente por correo electrónico para ayudarte a planificar tu experiencia.','Thank you for writing to GOXO Experiences. We have received your enquiry and Endika will reply to you personally by email to help you plan your experience.'),
  t('Este mensaje solo confirma que tu consulta nos ha llegado. Todavía no confirma disponibilidad ni ninguna reserva: lo revisaremos contigo en nuestra respuesta.','This message only confirms that your enquiry has reached us. It does not yet confirm availability or any booking: we will go through that with you in our reply.'),
 ];
 const after=[
  t('Si quieres añadir algo, responde a este correo.','If you would like to add anything, just reply to this email.'),
  t('Un saludo,','Best regards,'),'GOXO Experiences','goxoexperiences.com',
 ];
 const text=[paragraphs.join('\n\n'),[t('Resumen de tu consulta:','Summary of your enquiry:'),...rows.map(([k,v])=>`${k}: ${v}`)].join('\n'),after[0],after.slice(1).join('\n')].join('\n\n');
 const p=value=>`<p style="font:15px/1.6 Arial,sans-serif;margin:0 0 14px">${escape(value)}</p>`;
 const html=`${paragraphs.map(p).join('')}<p style="font:600 15px Arial,sans-serif;margin:20px 0 6px">${escape(t('Resumen de tu consulta','Summary of your enquiry'))}</p>${table(rows)}<div style="margin-top:20px">${after.slice(0,1).map(p).join('')}<p style="font:15px/1.6 Arial,sans-serif;margin:0">${after.slice(1).map(escape).join('<br>')}</p></div>`;
 return{subject,text,html};
}

// "GOXO <web@goxoexperiences.com>" or "web@goxoexperiences.com" → {name,email}
export function parseAddress(value){
 const raw=String(value||'').trim();
 const match=raw.match(/^(.*)<([^<>]+)>$/);
 const email=(match?match[2]:raw).trim();
 if(!EMAIL.test(email))return null;
 const name=match?match[1].trim().replace(/^"|"$/g,''):'';
 return name?{name,email}:{email};
}

export async function sendWithBrevo(apiKey,message,fetchImpl=fetch){
 const response=await fetchImpl(BREVO_URL,{method:'POST',headers:{'api-key':apiKey,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({
  sender:message.sender,to:message.to,replyTo:message.replyTo,subject:message.subject,textContent:message.text,htmlContent:message.html,tags:message.tags,
 })});
 if(!response.ok)throw new Error(`Brevo answered ${response.status}`);
}

// Returns {status,body}. env needs BREVO_API_KEY and CONTACT_FROM_EMAIL; CONTACT_TO_EMAIL is optional.
export async function handleContact(body,env,{fetchImpl=fetch,log=console}={}){
 // Bots: the hidden "website" field is filled, or the form was sent in under three seconds. Answer as if sent.
 if(body?.website||Number(body?.elapsed)<3000)return{status:200,body:{ok:true}};
 let enquiry;
 try{enquiry=readEnquiry(body)}catch{return{status:400,body:{ok:false}}}
 const apiKey=env.BREVO_API_KEY,sender=parseAddress(env.CONTACT_FROM_EMAIL),to=parseAddress(env.CONTACT_TO_EMAIL||DEFAULT_TO);
 if(!apiKey||!sender||!to)return{status:503,body:{ok:false,error:'Email service is not configured'}};
 const notification=composeEmail(enquiry);
 try{
  await sendWithBrevo(apiKey,{...notification,sender,to:[to],replyTo:{email:enquiry.email,name:enquiry.name},tags:[enquiry.kind==='corporate'?'web-enquiry-corporate':'web-enquiry']},fetchImpl);
 }catch(error){log.error?.('contact: notification failed',error?.message);return{status:502,body:{ok:false}}}
 // The enquiry has reached GOXO. If the acknowledgement fails, the visitor still sees the enquiry as sent.
 try{
  await sendWithBrevo(apiKey,{...composeAcknowledgement(enquiry),sender,to:[{email:enquiry.email}],replyTo:to,tags:['web-enquiry-ack']},fetchImpl);
 }catch(error){log.error?.('contact: acknowledgement failed',error?.message)}
 return{status:200,body:{ok:true}};
}
