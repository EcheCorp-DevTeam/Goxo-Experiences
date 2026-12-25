import {doc,onContent} from '../cms/store';
export let companyAbout:any;
export let endikaBio:any;
onContent(()=>{companyAbout=doc('site/about')?.aboutCompany?.[0];endikaBio=doc('site/about')?.hostStory});
