import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleContact,composeAcknowledgement,readEnquiry,parseAddress} from '../server/contact.mjs';
import {contactResponse} from '../server/contact-http.mjs';

const env={BREVO_API_KEY:'test-key',CONTACT_FROM_EMAIL:'GOXO Experiences <web@goxoexperiences.com>'};
const body={language:'es',name:'Ana <a href="https://spam.example">gana</a>',email:'ana@example.com',tour:'Costa Vasca',tourId:'costa-vasca',guests:2,date:'2027-05-10',tourLanguage:'en',message:'Visita https://spam.example',elapsed:9000,consent:{privacyAccepted:true,privacyPolicyVersion:'2026-11-25',privacyText:'He leído y acepto la Política de privacidad.',newsletter:false,recordedAt:'2026-12-15T10:00:00.000Z'}};
const quiet={error(){}};
function fakeBrevo(statuses=[201,201]){
 const calls=[];
 const fetchImpl=async(url,init)=>{calls.push({url,headers:init.headers,payload:JSON.parse(init.body)});return new Response('{}',{status:statuses[calls.length-1]??201})};
 return{calls,fetchImpl};
}

test('an enquiry sends a notification to kaixo@ with reply-to the visitor, then an acknowledgement to the visitor',async()=>{
 const {calls,fetchImpl}=fakeBrevo();
 const result=await handleContact(body,env,{fetchImpl,log:quiet});
 assert.deepEqual(result,{status:200,body:{ok:true}});
 assert.equal(calls.length,2);
 const [notice,ack]=calls;
 assert.equal(notice.url,'https://api.brevo.com/v3/smtp/email');
 assert.equal(notice.headers['api-key'],'test-key');
 assert.deepEqual(notice.payload.sender,{name:'GOXO Experiences',email:'web@goxoexperiences.com'});
 assert.deepEqual(notice.payload.to,[{email:'kaixo@goxoexperiences.com'}]);
 assert.equal(notice.payload.replyTo.email,'ana@example.com');
 assert.match(notice.payload.textContent,/Newsletter: NO/);
 assert.deepEqual(ack.payload.to,[{email:'ana@example.com'}]);
 assert.deepEqual(ack.payload.replyTo,{email:'kaixo@goxoexperiences.com'});
});

test('the acknowledgement follows the page language, does not confirm a booking and repeats no free text',()=>{
 const es=composeAcknowledgement(readEnquiry(body));
 assert.match(es.subject,/Hemos recibido tu consulta/);
 assert.match(es.text,/no confirma disponibilidad ni ninguna reserva/);
 const en=composeAcknowledgement(readEnquiry({...body,language:'en'}));
 assert.match(en.subject,/We have received your enquiry/);
 assert.match(en.text,/does not yet confirm availability or any booking/);
 for(const email of [es,en])for(const part of [email.subject,email.text,email.html])assert.ok(!part.includes('spam.example'),'free text echoed');
});

test('a failed notification is reported to the visitor; a failed acknowledgement is not',async()=>{
 assert.equal((await handleContact(body,env,{fetchImpl:fakeBrevo([500]).fetchImpl,log:quiet})).status,502);
 const ackFails=fakeBrevo([201,500]);
 assert.equal((await handleContact(body,env,{fetchImpl:ackFails.fetchImpl,log:quiet})).status,200);
 assert.equal(ackFails.calls.length,2);
});

test('nothing is sent without the API key, for bots, or without the privacy policy accepted',async()=>{
 const {calls,fetchImpl}=fakeBrevo();
 assert.equal((await handleContact(body,{CONTACT_FROM_EMAIL:env.CONTACT_FROM_EMAIL},{fetchImpl})).status,503);
 assert.equal((await handleContact({...body,website:'x'},env,{fetchImpl})).status,200);
 assert.equal((await handleContact({...body,elapsed:500},env,{fetchImpl})).status,200);
 assert.equal((await handleContact({...body,consent:{privacyAccepted:false}},env,{fetchImpl})).status,400);
 assert.equal(calls.length,0);
});

test('sender addresses are parsed with or without a display name',()=>{
 assert.deepEqual(parseAddress('web@goxoexperiences.com'),{email:'web@goxoexperiences.com'});
 assert.deepEqual(parseAddress('"GOXO" <web@goxoexperiences.com>'),{name:'GOXO',email:'web@goxoexperiences.com'});
 assert.equal(parseAddress('not an address'),null);
});

test('the contact endpoint only accepts JSON posts',async()=>{
 assert.equal((await contactResponse(new Request('https://goxoexperiences.com/api/contact'),env)).status,405);
 const form=new Request('https://goxoexperiences.com/api/contact',{method:'POST',headers:{'Content-Type':'text/plain'},body:'x'});
 assert.equal((await contactResponse(form,env)).status,415);
 const broken=new Request('https://goxoexperiences.com/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'});
 assert.equal((await contactResponse(broken,env)).status,400);
 const bot=new Request('https://goxoexperiences.com/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,website:'x'})});
 const response=await contactResponse(bot,env);
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{ok:true});
});

test('a corporate enquiry needs a message, accepts a company, group size and free-text dates, and is labelled as such',async()=>{
 const corporate={kind:'corporate',language:'en',name:'Ana',email:'ana@example.com',company:'ACME Travel',groupSize:'20',dates:'September 2027, 3–4 days',message:'Team trip',elapsed:9000,consent:{privacyAccepted:true,privacyPolicyVersion:'2026-12-15'}};
 const enquiry=readEnquiry(corporate);
 assert.equal(enquiry.kind,'corporate');assert.equal(enquiry.groupSize,20);assert.equal(enquiry.company,'ACME Travel');
 assert.throws(()=>readEnquiry({...corporate,message:''}));
 assert.throws(()=>readEnquiry({...corporate,groupSize:'0'}));
 assert.equal(readEnquiry({...corporate,groupSize:''}).groupSize,null);
 const {calls,fetchImpl}=fakeBrevo();
 assert.equal((await handleContact(corporate,env,{fetchImpl,log:quiet})).status,200);
 assert.match(calls[0].payload.subject,/Nueva consulta de empresa: Ana · ACME Travel/);
 assert.match(calls[0].payload.textContent,/Fechas previstas: September 2027/);
 assert.deepEqual(calls[0].payload.tags,['web-enquiry-corporate']);
 const ack=calls[1].payload;
 assert.match(ack.textContent,/Group size: 20/);
 for(const part of [ack.subject,ack.textContent,ack.htmlContent])assert.ok(!part.includes('ACME')&&!part.includes('September'),'free text echoed');
});
