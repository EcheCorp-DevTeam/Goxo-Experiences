import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderBlog,blogStats} from '../src/data/blog-render.mjs';
import {readCMS,validateCMS} from '../scripts/validate-cms.mjs';
test('article formatting renders semantic HTML for publishing and preview',()=>{
 const html=renderBlog('## Basque coast\n\nA **private** experience with *Endika*.\n\n- Coast\n- Food\n\n> A local perspective\n\n[Read more](/experiences/)');
 for(const expected of ['<h2 id="basque-coast">','<strong>private</strong>','<em>Endika</em>','<ul>','<blockquote>','href="/experiences/"'])assert.ok(html.includes(expected),expected);
});
test('article renderer does not execute HTML or unsafe links and images',()=>{
 const html=renderBlog('<script>alert(1)</script>\n\n[Unsafe](javascript:alert)\n\n![unsafe](javascript:alert)\n\n![svg](/media/unsafe.svg)');
 assert.ok(!html.includes('<script>'));assert.ok(!html.includes('href="javascript:'));assert.ok(!html.includes('src="javascript:'));assert.ok(!html.includes('src="/media/unsafe.svg"'));
});
test('headings stay below the page H1 and reading statistics ignore formatting',()=>{
 assert.ok(renderBlog('# Nested title').includes('<h2 id="nested-title">'));
 assert.deepEqual(blogStats('## Heading\n\nTwo **more** words.'),{words:4,minutes:1,headings:['Heading']});
});
test('drafts are editable while published articles need at least one complete language',()=>{
 const content=readCMS();content.articles.posts.push({slug:'draft',published:false,title:{es:'',en:''},intro:{es:'',en:''},category:{es:'',en:''},body:{es:'',en:''}});
 assert.doesNotThrow(()=>validateCMS(content));content.articles.posts.at(-1).published=true;assert.throws(()=>validateCMS(content));
});
test('an article can be published in English only, without an automatic Spanish version',()=>{
 const content=readCMS();content.articles.posts.push({slug:'english-only',published:true,title:{es:'',en:'From the museum to the pintxos'},intro:{es:'',en:'Intro'},category:{es:'',en:''},body:{es:'',en:'## Start\n\nText.'},ctaTourId:'bilbao-cultura'});
 assert.doesNotThrow(()=>validateCMS(content));
 content.articles.posts.at(-1).title.es='Del museo a los pintxos';assert.throws(()=>validateCMS(content),/same language/);
 content.articles.posts.at(-1).title.es='';content.articles.posts.at(-1).ctaTourId='unknown';assert.throws(()=>validateCMS(content),/final button/);
});
test('numbered section headings get anchors and form the article index',async()=>{
 const {blogSteps}=await import('../src/data/blog-render.mjs');
 const source='Intro.\n\n## A city forced to change\n\n## 1. Start with the Guggenheim\n\n## 2. Follow the river\n\n## Fitting it all into one day';
 const html=renderBlog(source);
 assert.ok(html.includes('<h2 id="1-start-with-the-guggenheim">'));assert.ok(html.includes('<h2 id="a-city-forced-to-change">'));
 assert.deepEqual(blogSteps(source).map(step=>[step.number,step.text,step.id]),[['1','Start with the Guggenheim','1-start-with-the-guggenheim'],['2','Follow the river','2-follow-the-river']]);
 assert.ok(renderBlog('![Photo](/media/x.webp)').includes('loading="lazy"'));
});
test('the first article "One day in Bilbao" is published in English and Spanish with its photos, index and final button',async()=>{
 const {readFileSync,existsSync}=await import('node:fs');const {blogSteps}=await import('../src/data/blog-render.mjs');const {imageDimensions}=await import('../src/data/image-dimensions.mjs');
 const post=JSON.parse(readFileSync('src/content/articles/one-day-in-bilbao.json','utf8'));
 assert.equal(post.published,true);assert.ok(post.title.es&&post.title.en);assert.equal(post.ctaTourId,'bilbao-cultura');assert.equal(post.coverInBody,true);
 for(const lang of ['en','es']){
  assert.equal(blogSteps(post.body[lang]).length,4);
  const images=[...post.body[lang].matchAll(/!\[([^\]]+)\]\(([^)]+)\)/g)];assert.equal(images.length,4);
  for(const [,alt,src] of images){assert.ok(alt.length>20);assert.ok(existsSync('public'+src),src);const size=imageDimensions(src);assert.ok(size.width>size.height,`${src} should be landscape`)}
  assert.ok(post.body[lang].includes(`](${lang==='es'?'/es':''}/experiences/private-bilbao-city-tour-guggenheim/)`));assert.ok(!post.body[lang].includes('FOTO'));
  for(const key of ['intro','imageAlt','author','seoTitle','seoDescription','ctaLabel'])assert.ok(post[key][lang].trim(),`${key}.${lang}`);
 }
});
