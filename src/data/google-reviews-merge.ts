// Turns Places API (New) responses into the site's bilingual review format. Pure, so it can be unit tested.
export type SiteReview={name:string;rating:number;date:string;url:string;body:{es:string;en:string};origin:{es:string;en:string};tour:{es:string;en:string};tourIds?:string[];authorUrl?:string};
export type GoogleSummary={rating:number;count:number;url:string};
export type ApiReview={name?:string;rating?:number;publishTime?:string;googleMapsUri?:string;text?:{text?:string;languageCode?:string};originalText?:{text?:string;languageCode?:string};authorAttribution?:{displayName?:string;uri?:string}};
export type ApiPlace={rating?:number;userRatingCount?:number;googleMapsUri?:string;reviews?:ApiReview[]};

export function placeIdFrom(url:string){try{return new URL(url).searchParams.get('placeid')||''}catch{return ''}}

const labels={
 original:{es:'Reseña de Google',en:'Google review'},
 translatedEs:{es:'Reseña de Google · traducida por Google',en:'Google review'},
 translatedEn:{es:'Reseña de Google',en:'Google review · translated by Google'},
};
// Joins the Spanish and English responses of the same place into bilingual reviews.
export function mergeGoogleReviews(es:ApiPlace,en:ApiPlace,curatedReviews:SiteReview[]=[],reviewsUrl=''):{reviews:SiteReview[];summary:GoogleSummary|null}{
 const english=new Map((en.reviews||[]).map(review=>[review.name,review]));
 const curated=new Map(curatedReviews.map(review=>[review.name.trim().toLowerCase(),review]));
 const reviews=(es.reviews||[]).flatMap(review=>{
  const other=english.get(review.name)||review;
  const name=review.authorAttribution?.displayName?.trim()||'';
  const textEs=review.text?.text?.trim()||review.originalText?.text?.trim()||'';
  const textEn=other.text?.text?.trim()||review.originalText?.text?.trim()||'';
  const rating=Math.round(Number(review.rating));
  if(!name||!textEs||!textEn||!(rating>=1&&rating<=5))return [];
  const lang=(review.originalText?.languageCode||'').slice(0,2);
  const match=curated.get(name.toLowerCase());
  return [{name,rating,date:(review.publishTime||'').slice(0,7),url:review.googleMapsUri||es.googleMapsUri||'',authorUrl:review.authorAttribution?.uri,
   body:{es:textEs,en:textEn},origin:lang==='es'?labels.translatedEn:lang==='en'?labels.translatedEs:labels.original,
   tour:match?.tour||{es:'',en:''},tourIds:match?.tourIds||[]}];
 });
 const summary=es.rating&&es.userRatingCount?{rating:es.rating,count:es.userRatingCount,url:reviewsUrl||es.googleMapsUri||''}:null;
 return {reviews,summary};
}
