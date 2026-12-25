// Width and height of the site's photos, so article images reserve their space before they load (no layout jumps).
// Files in public/media are measured at build time (scripts/media-library.mjs → media-library.json);
// files uploaded from /admin are measured on upload and stored in D1 (see src/cms/db.ts).
import library from './media-library.json' with {type:'json'};
const built=library.sizes;
const uploaded=new Map();
export function setUploadedDimensions(entries){uploaded.clear();for(const [path,size] of entries)uploaded.set(path,size)}
export function imageDimensions(publicPath){
 if(!/^\/media\/[^?#]+$/.test(publicPath)||publicPath.includes('..'))return null;
 return uploaded.get(publicPath)||built[publicPath]||null;
}
// Adds width/height to the <img> tags of a rendered article.
export const withImageDimensions=html=>html.replace(/<img ([^>]*?)src="([^"]+)"/g,(tag,before,src)=>{
 if(/\swidth=/.test(tag))return tag;
 const size=imageDimensions(src.replace(/&amp;/g,'&'));
 return size?`<img ${before}width="${size.width}" height="${size.height}" src="${src}"`:tag;
});
