import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readCMS,validateCMS} from '../scripts/validate-cms.mjs';
import {makeConsentRecord} from '../src/scripts/state.ts';
import {readEnquiry,composeEmail} from '../api/contact.js';

const page=path=>readFileSync(new URL(`../dist/${path}`,import.meta.url),'utf8');
const enquiry={language:'en',name:'Ana',email:'ana@example.com',tour:'Basque Coast',guests:2,date:'',message:'Hello',consent:{privacyAccepted:true,privacyPolicyVersion:'2026-11-25',privacyText:'I have read and accept the Privacy Policy.',newsletter:false,recordedAt:'2026-11-26T10:00:00.000Z'}};

test('tours reference existing categories and unknown categories are rejected',()=>{
 const content=readCMS();assert.doesNotThrow(()=>validateCMS(content));
 assert.ok(content.categories.length>=5);
 const broken=structuredClone(content);broken.tours.tours[0].categories=['missing'];assert.throws(()=>validateCMS(broken),/category/);
});
test('every experience shows its price on its page, and amounts on its card, in both languages',()=>{
 for(const tour of readCMS().tours.tours){
  assert.ok(tour.price.en&&tour.price.es,tour.id);
  for(const [prefix,lang] of [['','en'],['es/','es']]){
   // Since 17 Dec 2026 only experiences with an amount (Bilbao) show a price on the card.
   if(/\d/.test(tour.price[lang]))assert.ok(page(`${prefix}experiences/index.html`).includes(tour.price[lang]),`${tour.id} card ${lang}`);
   assert.ok(page(`${prefix}experiences/${tour.slug}/index.html`).includes(tour.price[lang]),`${tour.id} page ${lang}`);
  }
 }
});
test('the privacy box is required, the newsletter is optional and both start unticked',()=>{
 for(const prefix of ['','es/']){
  const html=page(`${prefix}contact/index.html`);
  assert.match(html,/<input type="checkbox" name="privacy" value="accepted" required\/?>/);
  assert.match(html,/<input type="checkbox" name="newsletter" value="yes"\/?>/);
  assert.ok(!/name="(privacy|newsletter)"[^>]*checked/.test(html));
  assert.match(html,/href="\/(es\/)?privacy-policy\/" target="_blank" rel="noopener"/);
 }
 assert.throws(()=>makeConsentRecord({privacyAccepted:false,newsletter:true}));
 assert.equal(makeConsentRecord({privacyAccepted:true,newsletter:false},'en').newsletter,false);
});
test('the email endpoint refuses enquiries without accepted privacy policy and records the newsletter choice',()=>{
 assert.throws(()=>readEnquiry({...enquiry,consent:{privacyAccepted:false}}));
 assert.match(composeEmail(readEnquiry(enquiry)).text,/Newsletter: NO/);
 const subscribed=readEnquiry({...enquiry,consent:{...enquiry.consent,newsletter:true,newsletterText:'I would like…'}});
 assert.match(composeEmail(subscribed).subject,/Newsletter: SÍ/);
 assert.ok(!composeEmail(readEnquiry({...enquiry,name:'<b>x</b>'})).html.includes('<b>x</b>'));
});
test('footer links the three legal pages and no longer links terms or cancellation',()=>{
 for(const prefix of ['','es/']){
  const footer=page(`${prefix}index.html`).split('class="site-footer"')[1];
  for(const path of ['legal-notice','privacy-policy','cookie-policy'])assert.ok(footer.includes(`/${prefix}${path}/`),path);
  assert.ok(!footer.includes('terms-conditions')&&!footer.includes('cancellation-policy'));
  assert.ok(page(`${prefix}terms-conditions/index.html`).includes('legal-content'),'terms are kept');
  assert.ok(page(`${prefix}index.html`).includes('id="cookie-banner"'));
 }
});
