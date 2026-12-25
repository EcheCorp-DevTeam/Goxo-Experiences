import {doc,onContent} from '../cms/store';
export let home:any={};
onContent(()=>{home=doc('site/presentation')});
