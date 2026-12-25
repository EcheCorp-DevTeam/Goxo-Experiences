// The online CMS (src/cms/): documents, schema checks, defaults, keys and access to /admin.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import config from '../src/cms/schema.ts';
import {fillDefaults,defaultDocument} from '../src/cms/fields.ts';
import {checkDocument} from '../src/cms/validate-fields.ts';
import {sectionOf,sections} from '../src/cms/registry.ts';
import {cmsUser,sameOrigin} from '../src/cms/auth.ts';
import {validateCMS,contentForValidation} from '../src/cms/validate.mjs';
import {readCMS} from '../scripts/validate-cms.mjs';
import {imageSize} from '../src/data/image-size.mjs';

const library=JSON.parse(readFileSync('src/data/media-library.json','utf8'));
const exists=path=>library.files.includes(path);
const documents=Object.fromEntries(readdirSync('src/content',{recursive:true}).map(String).filter(file=>file.endsWith('.json')).map(file=>[file.replaceAll('\\','/').replace(/\.json$/,''),JSON.parse(readFileSync('src/content/'+file,'utf8'))]));

test('every editable document passes its schema once missing fields get their defaults',()=>{
 for(const [key,data] of Object.entries(documents)){
  const found=sectionOf(key);
  if(!found)continue;
  assert.deepEqual(checkDocument(found.section.schema,fillDefaults(found.section.schema,data),exists),[],key);
 }
});

test('defaults fill new fields and keep keys the schema does not know',()=>{
 const schema=config.singletons.about.schema;
 const filled=fillDefaults(schema,{storyTitle:{es:'Hola'},legacy:{keep:true}});
 assert.deepEqual(filled.storyTitle,{es:'Hola',en:''});
 assert.deepEqual(filled.legacy,{keep:true});
 assert.equal(filled.closingVideo.show,false);
 assert.ok(Array.isArray(defaultDocument(schema).values));
});

test('schema problems point at the field, in Spanish',()=>{
 const schema=config.collections.articles.schema;
 const post=fillDefaults(schema,documents['articles/one-day-in-bilbao']);
 assert.deepEqual(checkDocument(schema,post,exists),[]);
 const missing=checkDocument(schema,{...post,image:'/media/no-existe.webp'},exists);
 assert.equal(missing[0].path,'image');
 assert.match(missing[0].message,/no se encuentra/);
 assert.match(checkDocument(schema,{...post,image:'/media/../secret.webp'},exists)[0].message,/no válida/);
 assert.equal(checkDocument(schema,{...post,published:'yes'},exists)[0].path,'published');
});

test('document keys map to their sections and reject unsafe slugs',()=>{
 assert.equal(sectionOf('site/tours').section.id,'tours');
 assert.equal(sectionOf('articles/one-day-in-bilbao').slug,'one-day-in-bilbao');
 assert.equal(sectionOf('articles/../site/tours'),null);
 assert.equal(sectionOf('articles/Mayusculas'),null);
 assert.equal(sectionOf('site/unknown'),null);
 assert.equal(sections.length,Object.keys(config.singletons).length+Object.keys(config.collections).length);
});

test('the site rules read the same content from D1 documents as from the files',()=>{
 const fromDocuments=contentForValidation(documents);
 const fromFiles=readCMS();
 assert.equal(fromDocuments.tours.tours.length,fromFiles.tours.tours.length);
 assert.deepEqual(fromDocuments.categories.map(c=>c.slug).sort(),fromFiles.categories.map(c=>c.slug).sort());
 assert.deepEqual(fromDocuments.articles.posts.map(p=>p.slug),fromFiles.articles.posts.map(p=>p.slug));
 assert.doesNotThrow(()=>validateCMS(fromDocuments));
 const broken={...documents};delete broken['categories/culture'];
 assert.throws(()=>validateCMS(contentForValidation(broken)),/category/i);
});

test('/admin needs Cloudflare Access; the local shortcut only works on localhost',async()=>{
 const request=(url,headers={})=>new Request(url,{headers});
 assert.equal(await cmsUser(request('https://goxoexperiences.com/admin/'),{}),null);
 assert.equal(await cmsUser(request('https://goxoexperiences.com/admin/',{'Cf-Access-Jwt-Assertion':'a.b.c'}),{}),null);
 assert.equal(await cmsUser(request('https://goxoexperiences.com/admin/'),{CMS_DEV_USER:'dev@example.com'}),null);
 assert.equal(await cmsUser(request('http://localhost:4321/admin/'),{CMS_DEV_USER:'dev@example.com'}),'dev@example.com');
 assert.equal(sameOrigin(new Request('https://goxoexperiences.com/api/admin/upload/',{method:'POST',headers:{Origin:'https://goxoexperiences.com'}})),true);
 assert.equal(sameOrigin(new Request('https://goxoexperiences.com/api/admin/upload/',{method:'POST',headers:{Origin:'https://evil.example'}})),false);
 assert.equal(sameOrigin(new Request('https://goxoexperiences.com/api/admin/upload/',{method:'POST'})),false);
});

test('photo sizes are read from WebP, PNG and JPEG headers',()=>{
 const samples=Object.entries(library.sizes).filter(([path])=>/\.(webp|png|jpe?g)$/.test(path)).slice(0,20);
 assert.ok(samples.length>5);
 for(const [path,size] of samples)assert.deepEqual(imageSize(readFileSync('public'+path)),size,path);
 assert.equal(imageSize(new Uint8Array(40)),null);
});
