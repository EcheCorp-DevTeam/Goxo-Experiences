import {doc,onContent} from '../cms/store';
let alts:Record<string,{es:string;en:string}>={};
onContent(()=>{alts=Object.fromEntries((doc('site/imageAlts')?.entries||[]).map((entry:any)=>[entry.image,{es:entry.es,en:entry.en}]))});
export {alts as default};
