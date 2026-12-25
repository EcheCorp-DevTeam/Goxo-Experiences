import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {normalizeBlog} from '../src/data/blog-render.mjs';
import {validateCMS} from '../src/cms/validate.mjs';
export {validateCMS};
import {pathToFileURL} from 'node:url';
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
