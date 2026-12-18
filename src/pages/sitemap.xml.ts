import {tours,posts,hasLanguage} from '../data/tours';
import {siteOrigin} from '../data/urls';
export function GET(){
 const paths=['/','/experiences/','/about/','/incentive-travel-bilbao/','/contact/',...tours.filter(t=>t.published).map(t=>`/experiences/${t.slug}/`),...(posts.length?['/journal/']:[])];
 const escape=(value:string)=>value.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 const absolute=(path:string)=>escape(new URL(path,siteOrigin).href);
 const entry=(path:string,langs:string[])=>langs.map(lang=>{const localized=lang==='es'?'/es'+path:path;const links=[...(langs.includes('en')?[`<xhtml:link rel="alternate" hreflang="en" href="${absolute(path)}"/>`]:[]),...(langs.includes('es')?[`<xhtml:link rel="alternate" hreflang="es" href="${absolute('/es'+path)}"/>`]:[]),...(langs.includes('en')?[`<xhtml:link rel="alternate" hreflang="x-default" href="${absolute(path)}"/>`]:[])].join('');return `<url><loc>${absolute(localized)}</loc>${links}</url>`}).join('');
 // Articles are listed only in the languages they are written in.
 const entries=paths.map(path=>entry(path,['en','es'])).join('')+posts.map(post=>entry(`/journal/${post.slug}/`,['en','es'].filter(lang=>hasLanguage(post,lang as 'en'|'es')))).join('');
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>`,{headers:{'Content-Type':'application/xml'}});
}
