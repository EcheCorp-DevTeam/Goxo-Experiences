import {readFileSync,existsSync} from 'node:fs';
// Reads width and height from local WebP, PNG and JPEG files so article photos reserve their space before they load
// (no layout jumps when the reader follows a link from the article index).
export function imageDimensions(publicPath){
 const file=`public${publicPath}`;
 if(!/^\/media\/[^?#]+$/.test(publicPath)||publicPath.includes('..')||!existsSync(file))return null;
 const b=readFileSync(file);
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
  const kind=b.toString('ascii',12,16);
  if(kind==='VP8X')return{width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)};
  if(kind==='VP8 ')return{width:b.readUInt16LE(26)&0x3fff,height:b.readUInt16LE(28)&0x3fff};
  if(kind==='VP8L'){const bits=b.readUInt32LE(21);return{width:(bits&0x3fff)+1,height:((bits>>14)&0x3fff)+1}}
  return null;
 }
 if(b.readUInt32BE(0)===0x89504e47)return{width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
 if(b[0]===0xff&&b[1]===0xd8){
  let i=2;
  while(i<b.length-9){
   if(b[i]!==0xff){i++;continue}
   const marker=b[i+1],length=b.readUInt16BE(i+2);
   if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker))return{width:b.readUInt16BE(i+7),height:b.readUInt16BE(i+5)};
   i+=2+length;
  }
 }
 return null;
}
// Adds width/height to the <img> tags of a rendered article.
export const withImageDimensions=html=>html.replace(/<img ([^>]*?)src="([^"]+)"/g,(tag,before,src)=>{
 if(/\swidth=/.test(tag))return tag;
 const size=imageDimensions(src.replace(/&amp;/g,'&'));
 return size?`<img ${before}width="${size.width}" height="${size.height}" src="${src}"`:tag;
});
