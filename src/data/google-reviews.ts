// Google reviews fetched from the Places API (New) at build time, so the API key never reaches the browser.
// Needs GOOGLE_PLACES_API_KEY in Vercel (server-only, no PUBLIC_ prefix). The place comes from GOOGLE_PLACE_ID
// or from the placeid in Keystatic's "Enlace a Google Reviews". Without a key, or if Google fails,
// the site falls back to the reviews entered in Keystatic. Google returns at most 5 reviews per place.
import settings from '../content/site/settings.json';
import verified from '../content/site/verifiedReviews.json';
import {mergeGoogleReviews,placeIdFrom,type ApiPlace,type SiteReview,type GoogleSummary} from './google-reviews-merge';
const env=(key:string)=>String((import.meta as any).env?.[key]??(globalThis as any).process?.env?.[key]??'').trim();

async function fetchPlace(placeId:string,key:string,languageCode:string):Promise<ApiPlace>{
 const response=await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=${languageCode}`,{
  headers:{'X-Goog-Api-Key':key,'X-Goog-FieldMask':'rating,userRatingCount,googleMapsUri,reviews'},signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error(`Places API ${response.status}`);
 return response.json();
}
let cached:Promise<{reviews:SiteReview[];summary:GoogleSummary|null}>|undefined;
export function loadGoogleReviews():Promise<{reviews:SiteReview[];summary:GoogleSummary|null}>{
 cached??=(async()=>{
  const key=env('GOOGLE_PLACES_API_KEY'),placeId=env('GOOGLE_PLACE_ID')||placeIdFrom(settings.googleReviewsUrl||'');
  if(!key||!placeId)return {reviews:[],summary:null};
  try{const [es,en]=await Promise.all([fetchPlace(placeId,key,'es'),fetchPlace(placeId,key,'en')]);return mergeGoogleReviews(es,en,verified.reviews as SiteReview[],settings.googleReviewsUrl||'')}
  catch(error){console.warn(`[google-reviews] Using Keystatic reviews: ${(error as Error).message}`);return {reviews:[],summary:null}}
 })();
 return cached;
}
