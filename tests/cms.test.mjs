import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readCMS,validateCMS} from '../scripts/validate-cms.mjs';
import config,{itemLabel} from '../src/cms/schema.ts';
import {checkDocument} from '../src/cms/validate-fields.ts';
import {readFileSync,existsSync} from 'node:fs';

test('CMS array labels render strings for uploaded images and nested fields',()=>{
  const image={data:new Uint8Array(),filename:'coast.webp',extension:'webp'};
  assert.equal(itemLabel({value:image}),'coast.webp');
  assert.equal(itemLabel({fields:{image:{value:image}}}),'coast.webp');
  assert.equal(itemLabel({fields:{short:{fields:{en:{value:'Basque Coast'}}}}}),'Basque Coast');
  assert.equal(itemLabel({value:{}}),'Elemento');
  assert.equal(itemLabel({value:'/media/coast.webp'}),'/media/coast.webp');
});
test('migrated CMS content is valid',()=>assert.doesNotThrow(()=>validateCMS(readCMS())));

test('every photo and video referenced by the CMS exists, so no section is blocked on save',()=>{
 const library=JSON.parse(readFileSync('src/data/media-library.json','utf8'));
 const files=new Set(library.files);
 for(const name of ['tours','way','about','media','presentation','settings','corporate']){
  const data=JSON.parse(readFileSync(`src/content/site/${name}.json`,'utf8'));
  const problems=checkDocument(config.singletons[name].schema,data,path=>files.has(path)&&existsSync('public'+path)).filter(problem=>/archivo|ruta/.test(problem.message));
  assert.deepEqual(problems,[],name);
 }
});
test('duplicate tour URLs cannot be published',()=>{const content=readCMS();content.tours.tours.push(structuredClone(content.tours.tours[0]));assert.throws(()=>validateCMS(content))});
test('unsafe video URLs and external navigation are rejected',()=>{const content=readCMS();content.presentation.hero.videoUrl='javascript:alert(1)';assert.throws(()=>validateCMS(content));content.presentation.hero.videoUrl='';content.settings.navigation[0].href='//example.com';assert.throws(()=>validateCMS(content))});
test('missing translations and incomplete itineraries fail validation',()=>{const content=readCMS();delete content.tours.tours[0].seoTitle.en;assert.throws(()=>validateCMS(content));const next=readCMS();next.tours.tours[0].stopCopy=[];assert.throws(()=>validateCMS(next))});
