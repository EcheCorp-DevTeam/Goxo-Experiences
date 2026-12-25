import {doc,onContent} from '../cms/store';
// Single documents that pages read directly (formerly imported from src/content/site/*.json).
export let settings:any={};
export let media:any={};
export let corporate:any={};
onContent(()=>{settings=doc('site/settings');media=doc('site/media');corporate=doc('site/corporate')});
