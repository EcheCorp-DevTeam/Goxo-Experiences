import {doc,onContent} from '../cms/store';
export {posts,postsIn,postHref,postLanguage,hasLanguage} from './articles';
export const t=(es:string,en:string)=>({es,en});
export type Review={name:string;rating:number;date:string;url:string;body:{es:string;en:string};origin:{es:string;en:string};tour:{es:string;en:string};tourIds?:string[]};
// Publish only client-approved articles and verified Google reviews.
export let tours:any[]=[];
export let allTours:any[]=[];
export let reasons:any[]=[];
export let reviews:Review[]=[];
export const reviewsArePlaceholders=false;
onContent(()=>{
 allTours=doc('site/tours')?.tours||[];
 tours=allTours.filter(tour=>tour.published);
 reasons=doc('site/way')?.reasons||[];
 reviews=(doc('site/verifiedReviews')?.reviews||[]).filter((review:any)=>review.name&&review.url&&review.rating>=1&&review.rating<=5);
});
