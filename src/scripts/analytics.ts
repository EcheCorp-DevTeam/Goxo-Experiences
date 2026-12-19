// Google Analytics 4. Nothing is loaded and no cookie is set until the visitor accepts optional cookies
// in the cookie banner ('goxo:consent' event with choice 'accepted'). Review builds keep it off (see GA_ID).
export const COOKIE_KEY='goxo:cookie-consent';
// Bumped when the cookie policy changes, so earlier choices are asked again.
export const COOKIE_VERSION='2026-12-15';
// GOXO's GA4 property (web stream "Goxo Experiences"). Used on the public launch build (PUBLIC_INDEXABLE=true);
// PUBLIC_GA4_ID overrides it, and PUBLIC_GA4_ID=off turns analytics off.
const GOXO_GA4_ID='G-KY15F17ZFG';
const envId=String(import.meta.env?.PUBLIC_GA4_ID||'').trim().toUpperCase();
const GA_ID=envId==='OFF'?'':envId||(import.meta.env?.PUBLIC_INDEXABLE==='true'?GOXO_GA4_ID:'');
export const isMeasurementId=(id:string)=>/^G-[A-Z0-9]{4,}$/.test(id);
declare global{interface Window{dataLayer?:unknown[];gtag?:(...args:unknown[])=>void}}
let loaded=false,consented=false,lastPage='';
// gtag.js expects the arguments object itself in dataLayer.
function gtag(..._args:unknown[]){(window.dataLayer=window.dataLayer||[]).push(arguments)}
const excludedPath=()=>/^\/(keystatic|cms|admin)(\/|$)/.test(location.pathname);
export const analyticsAvailable=()=>isMeasurementId(GA_ID)&&!excludedPath();
export function readConsentChoice():'accepted'|'rejected'|null{try{const value=JSON.parse(localStorage.getItem(COOKIE_KEY)||'null');return value?.version===COOKIE_VERSION&&(value.choice==='accepted'||value.choice==='rejected')?value.choice:null}catch{return null}}
// Names of the cookies Google Analytics sets on this site: _ga and _ga_<container-id>.
export const isAnalyticsCookie=(name:string)=>name==='_ga'||name.startsWith('_ga_');
function clearAnalyticsCookies(){
 const host=location.hostname,domains=['',host,`.${host.replace(/^www\./,'')}`];
 document.cookie.split(';').map(part=>part.split('=')[0].trim()).filter(isAnalyticsCookie).forEach(name=>domains.forEach(domain=>{document.cookie=`${name}=; Max-Age=0; path=/${domain?`; domain=${domain}`:''}`}));
}
// Later page views: the site changes pages without full reloads (Astro view transitions), so each new URL is sent by hand.
function pageView(){
 if(!loaded||!consented||excludedPath()||lastPage===location.href)return;
 lastPage=location.href;
 gtag('event','page_view',{page_location:location.href,page_title:document.title,language:document.documentElement.lang||undefined});
}
function load(){
 if(loaded||!analyticsAvailable())return;
 loaded=true;window.gtag=gtag;
 gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 gtag('js',new Date());
 // gtag sends the first page view itself; sending it by hand as well made Google count it twice.
 lastPage=location.href;
 gtag('config',GA_ID,{allow_google_signals:false,allow_ad_personalization_signals:false});
 const script=document.createElement('script');script.async=true;script.src=`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;document.head.appendChild(script);
}
export function applyConsent(choice:string|null){
 consented=choice==='accepted';
 if(consented){if(loaded)gtag('consent','update',{analytics_storage:'granted'});load();pageView();return}
 if(loaded)gtag('consent','update',{analytics_storage:'denied'});
 lastPage='';clearAnalyticsCookies();
}
export function track(name:string,params:Record<string,string|number|undefined>={}){
 if(loaded&&consented&&!excludedPath())gtag('event',name,{page_path:location.pathname,...params});
}
// Which conversion event a clicked link counts as, if any.
export function contactEventFor(href:string):'whatsapp_click'|'email_click'|null{
 const value=href.trim().toLowerCase();
 if(value.startsWith('mailto:'))return 'email_click';
 if(/^https?:\/\/(wa\.me|api\.whatsapp\.com|(www\.)?whatsapp\.com)\//.test(value))return 'whatsapp_click';
 return null;
}
if(typeof window!=='undefined'){
 window.addEventListener('goxo:consent',(event:Event)=>applyConsent((event as CustomEvent).detail?.choice||null));
 document.addEventListener('astro:page-load',pageView);
 document.addEventListener('click',(event:MouseEvent)=>{
  const link=(event.target as Element|null)?.closest?.('a[href]') as HTMLAnchorElement|null;if(!link)return;
  const name=contactEventFor(link.getAttribute('href')||'');if(!name)return;
  track(name,{link_location:link.closest('[id]')?.id||link.className.split(' ')[0]||undefined});
 },{capture:true});
 applyConsent(readConsentChoice());
}
