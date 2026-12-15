import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {contactEventFor,isMeasurementId,isAnalyticsCookie,COOKIE_VERSION} from '../src/scripts/analytics.ts';
import {mergeGoogleReviews,placeIdFrom} from '../src/data/google-reviews-merge.ts';

test('only GA4 measurement IDs are accepted',()=>{
 assert.ok(isMeasurementId('G-AB12CD34EF'));
 for(const id of ['','UA-12345-1','GTM-ABC123','G-','g-ab12'])assert.equal(isMeasurementId(id),false,id);
});
test('contact links map to the agreed GA4 events',()=>{
 assert.equal(contactEventFor('https://wa.me/34644714642'),'whatsapp_click');
 assert.equal(contactEventFor('https://api.whatsapp.com/send?phone=34644714642'),'whatsapp_click');
 assert.equal(contactEventFor('mailto:kaixo@goxoexperiences.com'),'email_click');
 for(const href of ['/contact/','https://example.com/wa.me/','tel:+34644714642'])assert.equal(contactEventFor(href),null,href);
});
test('only Google Analytics cookies are cleared on rejection',()=>{
 assert.ok(isAnalyticsCookie('_ga'));assert.ok(isAnalyticsCookie('_ga_AB12CD34EF'));
 assert.equal(isAnalyticsCookie('_gat'),false);assert.equal(isAnalyticsCookie('session'),false);
});
test('cookie policy lists the Google Analytics cookies in both languages',()=>{
 const legal=JSON.parse(fs.readFileSync(new URL('../src/content/site/legal.json',import.meta.url),'utf8'));
 const text=JSON.stringify(legal.cookies);
 for(const needle of ['_ga (cookie','_ga_<ID>','Google Analytics 4'])assert.ok(text.includes(needle),needle);
 const section=legal.cookies.sections[2];
 for(const lang of ['es','en']){assert.ok(section.body[lang].includes('Google Analytics'),lang);assert.ok(section.list.every(item=>item[lang]),lang)}
 assert.equal(COOKIE_VERSION,'2026-12-15');
});
test('published Google reviews are complete and point to the GOXO listing',()=>{
 const {reviews}=JSON.parse(fs.readFileSync(new URL('../src/content/site/verifiedReviews.json',import.meta.url),'utf8'));
 assert.ok(reviews.length>=4);
 for(const review of reviews){
  assert.ok(review.name&&review.rating>=1&&review.rating<=5&&/^\d{4}-\d{2}$/.test(review.date),review.name);
  assert.ok(review.url.includes('ChIJ0fxGmGzQPY8RffBhNkb3jsA'),review.name);
  assert.ok(review.body.es&&review.body.en&&review.origin.es&&review.origin.en,review.name);
 }
});
test('Google reviews from the Places API become bilingual site reviews',()=>{
 assert.equal(placeIdFrom('https://search.google.com/local/reviews?placeid=ChIJ0fxGmGzQPY8RffBhNkb3jsA'),'ChIJ0fxGmGzQPY8RffBhNkb3jsA');
 assert.equal(placeIdFrom('not a url'),'');
 const review=(text,lang)=>({name:'places/x/reviews/1',rating:5,publishTime:'2026-10-20T10:00:00Z',googleMapsUri:'https://maps.google.com/?review=1',text:{text,languageCode:lang},originalText:{text:'Great day',languageCode:'en'},authorAttribution:{displayName:'Kelly Burns',uri:'https://maps.google.com/contrib/1'}});
 const es={rating:5,userRatingCount:42,googleMapsUri:'https://maps.google.com/?cid=1',reviews:[review('Gran día','es'),{name:'places/x/reviews/2',rating:5,text:{text:'Sin autor'}}]};
 const en={reviews:[review('Great day','en')]};
 const curated=[{name:'Kelly Burns',rating:5,date:'2026-09',url:'',body:{es:'',en:''},origin:{es:'',en:''},tour:{es:'Rioja',en:'Rioja'},tourIds:['rioja']}];
 const {reviews,summary}=mergeGoogleReviews(es,en,curated,'https://search.google.com/local/reviews?placeid=x');
 assert.equal(reviews.length,1);
 assert.deepEqual(reviews[0].body,{es:'Gran día',en:'Great day'});
 assert.equal(reviews[0].date,'2026-10');
 assert.deepEqual(reviews[0].tourIds,['rioja']);
 assert.match(reviews[0].origin.es,/traducida/);
 assert.deepEqual(summary,{rating:5,count:42,url:'https://search.google.com/local/reviews?placeid=x'});
 assert.deepEqual(mergeGoogleReviews({},{}),{reviews:[],summary:null});
});
