// Google reviews from the Places API (New), fetched by the Worker so the API key never reaches the browser.
// Needs the GOOGLE_PLACES_API_KEY secret in Cloudflare. The place comes from GOOGLE_PLACE_ID or from the placeid in the CMS's
// "Enlace a Google Reviews". Without a key, or if Google fails, the site falls back to the reviews entered in the CMS.
// Google returns at most 5 reviews per place. Results are kept for 12 hours per Worker instance to limit paid API calls.
import {env as workerEnv} from 'cloudflare:workers';
import {doc} from '../cms/store';
import {mergeGoogleReviews,placeIdFrom,type ApiPlace,type SiteReview,type GoogleSummary} from './google-reviews-merge';
const env=(key:string)=>String((workerEnv as any)?.[key]??'').trim();
const TTL_MS=12*60*60*1000;

async function fetchPlace(placeId:string,key:string,languageCode:string):Promise<ApiPlace>{
 const response=await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=${languageCode}`,{
  headers:{'X-Goog-Api-Key':key,'X-Goog-FieldMask':'rating,userRatingCount,googleMapsUri,reviews'},signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error(`Places API ${response.status}`);
 return response.json();
}
let cached:{at:number;value:Promise<{reviews:SiteReview[];summary:GoogleSummary|null}>}|undefined;
export function loadGoogleReviews():Promise<{reviews:SiteReview[];summary:GoogleSummary|null}>{
 if(cached&&Date.now()-cached.at<TTL_MS)return cached.value;
 const settings=doc('site/settings')||{},verified=doc('site/verifiedReviews')||{reviews:[]};
 const value=(async()=>{
  const key=env('GOOGLE_PLACES_API_KEY'),placeId=env('GOOGLE_PLACE_ID')||placeIdFrom(settings.googleReviewsUrl||'');
  if(!key||!placeId)return {reviews:[],summary:null};
  try{const [es,en]=await Promise.all([fetchPlace(placeId,key,'es'),fetchPlace(placeId,key,'en')]);return mergeGoogleReviews(es,en,verified.reviews as SiteReview[],settings.googleReviewsUrl||'')}
  catch(error){console.warn(`[google-reviews] Using the CMS reviews: ${(error as Error).message}`);cached=undefined;return {reviews:[],summary:null}}
 })();
 cached={at:Date.now(),value};
 return value;
}
