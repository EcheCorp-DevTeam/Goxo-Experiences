// Who is using /admin. Cloudflare Access (Zero Trust) sits in front of /admin and /api/admin: people sign in there with a
// one-time code sent to an authorised email, and Access adds a signed token (Cf-Access-Jwt-Assertion) to each request.
// The Worker checks that token itself, so the panel stays closed even if the Access application were removed by mistake.
// Settings (Worker secrets): CMS_ACCESS_TEAM (xxx in xxx.cloudflareaccess.com) and CMS_ACCESS_AUD (the application's AUD tag).
// Local development: with CMS_DEV_USER=email in .env.local (read when building or running `npm run dev`), requests to
// localhost are accepted as that email. Requests that reach Cloudflare never have a localhost host, so this cannot open production.
type Env={CMS_ACCESS_TEAM?:string;CMS_ACCESS_AUD?:string;CMS_DEV_USER?:string};
type Jwk=JsonWebKey&{kid:string};
let keys:{at:number;team:string;list:Jwk[]}|undefined;

const base64url=(text:string)=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(text.length/4)*4,'=')),c=>c.charCodeAt(0));
const decode=(part:string)=>JSON.parse(new TextDecoder().decode(base64url(part)));

async function accessKeys(team:string,refresh=false){
 if(!refresh&&keys&&keys.team===team&&Date.now()-keys.at<60*60*1000)return keys.list;
 const response=await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
 if(!response.ok)throw new Error(`Access certs ${response.status}`);
 keys={at:Date.now(),team,list:(await response.json() as {keys:Jwk[]}).keys};
 return keys.list;
}

async function verify(token:string,team:string,aud:string){
 const [head,body,signature]=token.split('.');
 if(!head||!body||!signature)return null;
 const header=decode(head),claims=decode(body);
 if(header.alg!=='RS256')return null;
 let key=(await accessKeys(team)).find(key=>key.kid===header.kid);
 if(!key)key=(await accessKeys(team,true)).find(key=>key.kid===header.kid);
 if(!key)return null;
 const cryptoKey=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 const valid=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',cryptoKey,base64url(signature),new TextEncoder().encode(`${head}.${body}`));
 const now=Date.now()/1000;
 const audiences=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(!valid||!audiences.includes(aud)||claims.iss!==`https://${team}.cloudflareaccess.com`||!(claims.exp>now)||(claims.nbf&&claims.nbf>now+60))return null;
 return typeof claims.email==='string'?claims.email:null;
}

// Returns the editor's email, or null when the request is not authorised.
export async function cmsUser(request:Request,env:Env):Promise<string|null>{
 const url=new URL(request.url);
 const devUser=env.CMS_DEV_USER||(typeof import.meta.env!=='undefined'?import.meta.env.CMS_DEV_USER:undefined);
 if(devUser&&['localhost','127.0.0.1'].includes(url.hostname))return String(devUser);
 const team=String(env.CMS_ACCESS_TEAM||'').trim(),aud=String(env.CMS_ACCESS_AUD||'').trim();
 const token=request.headers.get('Cf-Access-Jwt-Assertion');
 if(!team||!aud||!token)return null;
 try{return await verify(token,team,aud)}catch(error){console.error('[cms] Access check failed:',(error as Error).message);return null}
}

// Changes must come from the panel itself (same origin), never from another site using the editor's session.
export function sameOrigin(request:Request){
 const origin=request.headers.get('Origin');
 return origin===new URL(request.url).origin;
}
