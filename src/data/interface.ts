import {doc,onContent} from '../cms/store';
export let interfaceCopy:Record<string,{es:string;en:string}>={};
onContent(()=>{interfaceCopy=Object.fromEntries((doc('site/interface')?.entries||[]).map((entry:any)=>[entry.key,{es:entry.es,en:entry.en}]))});
