// Maps a D1 document key to its section of src/cms/schema.ts: "site/tours" → singleton tours, "articles/<slug>" → collection articles.
import cms from './schema.ts';
import type {Collection,Singleton} from './fields.ts';
export {cms};
export type Section=(Singleton&{id:string})|(Collection&{id:string});
export const sections:Section[]=[
 ...Object.entries(cms.singletons).map(([id,section])=>({...section,id})),
 ...Object.entries(cms.collections).map(([id,section])=>({...section,id})),
];
export const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function sectionOf(key:string):{section:Section;slug?:string}|null{
 for(const section of sections){
  if(section.kind==='singleton'&&section.key===key)return {section};
  if(section.kind==='collection'&&key.startsWith(section.key+'/')){
   const slug=key.slice(section.key.length+1);
   return SLUG.test(slug)?{section,slug}:null;
  }
 }
 return null;
}
export const sectionById=(id:string)=>sections.find(section=>section.id===id);

// Fields kept in a document but not shown in /admin: a save always keeps the stored value (the developer credit in the
// footer is a permanent permission of the agency, not client content).
export const LOCKED:Record<string,string[]>={'site/settings':['developerName','developerTelephone','developerUrl']};
