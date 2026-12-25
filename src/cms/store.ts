// Site content held in memory by the Worker. Each document is one of the JSON files that Keystatic used to write
// (key "site/tours" = src/content/site/tours.json, "articles/<slug>", "categories/<slug>"); the shapes did not change.
// The live copy comes from D1 (see db.ts and src/middleware.ts). Until D1 has content, the snapshot bundled at build time is used.
// Data modules (src/data/*) subscribe with onContent() and re-derive their exports whenever the content changes.
export type Documents=Record<string,any>;

const files=import.meta.glob<{default:any}>('../content/**/*.json',{eager:true});
export const bundledDocuments:Documents=Object.fromEntries(Object.entries(files).map(([path,module])=>[path.replace(/^\.\.\/content\//,'').replace(/\.json$/,''),module.default]));

let documents:Documents=bundledDocuments;
let version=-1;
const listeners:((documents:Documents)=>void)[]=[];

export const contentVersion=()=>version;
export const allDocuments=()=>documents;
export const doc=<T=any>(key:string):T=>documents[key];
// Documents of a collection ("articles", "categories"), with the slug taken from the key.
export const collection=<T=any>(name:string)=>Object.entries(documents).filter(([key])=>key.startsWith(name+'/')).map(([key,data])=>({slug:key.slice(name.length+1),data:data as T}));

export function onContent(listener:(documents:Documents)=>void){listeners.push(listener);listener(documents)}
export function setDocuments(next:Documents,nextVersion:number){
 documents=next;version=nextVersion;
 for(const listener of listeners)listener(documents);
}
