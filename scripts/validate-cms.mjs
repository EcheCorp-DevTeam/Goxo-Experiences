import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {renderBlog,normalizeBlog} from '../src/data/blog-render.mjs';
import {pathToFileURL} from 'node:url';
export function validateCMS({tours,settings,presentation,articles,about,verifiedReviews,categories}){
 const categoryIds=new Set((categories||[]).map(category=>category.slug));
 for(const category of categories||[])if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category.slug)||typeof category.label?.es!=='string'||typeof category.label?.en!=='string')throw new Error(`Invalid category: ${category.slug}`);
 const checkCategories=(list,owner)=>{if(list===undefined)return;if(!Array.isArray(list)||new Set(list).size!==list.length||list.some(id=>!categoryIds.has(id)))throw new Error(`Unknown or duplicated category: ${owner}`)};
 const ids=new Set(),slugs=new Set();
 const bilingual=value=>value&&typeof value.es==='string'&&typeof value.en==='string';
 for(const tour of tours.tours){
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tour.id)||ids.has(tour.id))throw new Error('Tour ID missing, invalid or duplicated');
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tour.slug)||slugs.has(tour.slug))throw new Error('Tour slug missing, invalid or duplicated');
  ids.add(tour.id);slugs.add(tour.slug);
  for(const key of ['name','short','description','catalogDescription','story','location','duration','facts','seoTitle','seoDescription','imageAlt'])if(!bilingual(tour[key]))throw new Error(`Missing bilingual field: ${tour.id}.${key}`);
  checkCategories(tour.categories,tour.id);
  for(const key of ['price','priceNote','priceDetail'])if(tour[key]!==undefined&&tour[key]!==null&&!bilingual(tour[key]))throw new Error(`Invalid price text: ${tour.id}.${key}`);
  if(tour.stops.length!==tour.stopCopy.length)throw new Error(`Each stop needs a description: ${tour.id}`);
  for(const key of ['itineraryTitle','scheduleNote','includesTitle','sectionsTitle','faqsTitle'])if(!bilingual(tour[key]))throw new Error(`Missing bilingual field: ${tour.id}.${key}`);
  if(!Array.isArray(tour.glance)||tour.glance.length===0||tour.glance.some(item=>!bilingual(item.label)||!bilingual(item.value)))throw new Error(`Invalid practical information: ${tour.id}`);
  if(!Array.isArray(tour.sections)||tour.sections.some(item=>typeof item.heading!=='boolean'||!bilingual(item.text)))throw new Error(`Invalid options and advice: ${tour.id}`);
  if(!Array.isArray(tour.faqs)||tour.faqs.length===0||tour.faqs.some(item=>!bilingual(item.question)||!bilingual(item.answer)))throw new Error(`Invalid tour questions: ${tour.id}`);
  if(!bilingual(tour.finalCta?.title)||!bilingual(tour.finalCta?.body))throw new Error(`Invalid final contact: ${tour.id}`);
  if(tour.gallery.length!==tour.galleryAlts.length||tour.galleryAlts.some(item=>!bilingual(item)||!item.en.trim()||!item.es.trim()))throw new Error(`Each gallery image needs translated alt text: ${tour.id}`);
  for(const field of ['stops','stopCopy','includes'])if(tour[field].some(item=>!bilingual(item)||!item.en.trim()||!item.es.trim()))throw new Error(`Incomplete experience content: ${tour.id}.${field}`);
 }
 const sectionIds=new Set();
 for(const section of settings.homeSections){if(sectionIds.has(section.id))throw new Error('Duplicate home section');sectionIds.add(section.id)}
 if(!/^\d{8,15}$/.test(settings.whatsapp))throw new Error('Invalid WhatsApp number');
 for(const item of settings.navigation)if(!/^\/(?!\/)/.test(item.href))throw new Error('Navigation must use internal paths');
 for(const section of [presentation.hero,presentation.host]){
  if(section.videoUrl&&!/^https:\/\//.test(section.videoUrl))throw new Error('External video must use HTTPS');
  if(section.video&&!/^\/media\/.+\.(mp4|webm|mov)$/i.test(section.video))throw new Error('Invalid local video');
 }
 const articleSlugs=new Set();
 for(const post of articles.posts){
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)||articleSlugs.has(post.slug))throw new Error('Invalid or duplicated article URL');articleSlugs.add(post.slug);
  for(const key of ['title','intro','category','body'])if(!bilingual(post[key]))throw new Error(`Missing bilingual article field: ${post.slug}.${key}`);
  // Each language is published on its own: no automatic translation. A language with text needs its title, and vice versa.
  const complete=lang=>Boolean(post.title[lang].trim()&&post.body[lang].trim());
  for(const lang of ['es','en']){
   if(post.published&&Boolean(post.title[lang].trim())!==Boolean(post.body[lang].trim()))throw new Error(`Published article needs both title and content in the same language: ${post.slug}.${lang}`);
   renderBlog(post.body[lang]);
  }
  if(post.published&&!complete('en')&&!complete('es'))throw new Error(`Published article needs title and content in at least one language: ${post.slug}`);
 }
 for(const post of articles.posts){checkCategories(post.categories,post.slug);const related=post.relatedTourIds||[];if(post.ctaTourId&&!ids.has(post.ctaTourId))throw new Error(`Unknown final button experience: ${post.slug}`);if(!Array.isArray(related)||new Set(related).size!==related.length||related.some(id=>!ids.has(id)))throw new Error('Invalid related article experience')}
 for(const review of verifiedReviews?.reviews||[]){const related=review.tourIds||[];if(!Array.isArray(related)||new Set(related).size!==related.length||related.some(id=>!ids.has(id)))throw new Error('Invalid review experience')}
 if(about){
  for(const key of ['storyTitle','valuesTitle','valuesIntro'])if(!bilingual(about[key]))throw new Error(`Missing About content: ${key}`);
  if(!Array.isArray(about.values)||about.values.some(value=>!bilingual(value.title)||!bilingual(value.body)))throw new Error('Invalid GOXO values');
  const closingVideo=about.closingVideo;
  if(closingVideo?.videoUrl&&!/^https:\/\/\S+$/.test(closingVideo.videoUrl))throw new Error('About video URL must start with https://');
 }
}
export function readCMS(){
 const content=Object.fromEntries(['tours','settings','presentation','about','verifiedReviews'].map(name=>[name,JSON.parse(readFileSync(`src/content/site/${name}.json`,'utf8'))]));
 content.categories=existsSync('src/content/categories')?readdirSync('src/content/categories').filter(file=>file.endsWith('.json')).map(file=>({...JSON.parse(readFileSync(`src/content/categories/${file}`,'utf8')),slug:file.slice(0,-5)})):[];
 content.articles={posts:readdirSync('src/content/articles').filter(file=>file.endsWith('.json')).map(file=>normalizeBlog({...JSON.parse(readFileSync(`src/content/articles/${file}`,'utf8')),slug:file.slice(0,-5)}))};
 return content;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 validateCMS(readCMS());
 const check=value=>{if(Array.isArray(value))value.forEach(check);else if(value&&typeof value==='object')Object.values(value).forEach(check);else if(typeof value==='string'&&value.startsWith('/media/')&&!existsSync('public'+value))throw new Error(`Missing CMS media: ${value}`)};
 for(const name of ['tours','presentation','settings','way','media','about'])check(JSON.parse(readFileSync(`src/content/site/${name}.json`,'utf8')));
 check(readCMS().articles);
 console.log('CMS content, URLs, translations and media validated.');
}
