import {doc,onContent} from '../cms/store';
export let notice:any,privacy:any,cookies:any,terms:any,cancellation:any;
onContent(()=>{({notice,privacy,cookies,terms,cancellation}=doc('site/legal'))});
