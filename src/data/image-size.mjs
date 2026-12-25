// Reads width and height from the header of a WebP, PNG or JPEG file (bytes as a Uint8Array). Returns null for other formats.
export function imageSize(bytes){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 const view=new DataView(b.buffer,b.byteOffset,b.byteLength);
 const ascii=(start,end)=>String.fromCharCode(...b.subarray(start,end));
 const u24=at=>b[at]|(b[at+1]<<8)|(b[at+2]<<16);
 if(b.length<30)return null;
 if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'){
  const kind=ascii(12,16);
  if(kind==='VP8X')return{width:1+u24(24),height:1+u24(27)};
  if(kind==='VP8 ')return{width:view.getUint16(26,true)&0x3fff,height:view.getUint16(28,true)&0x3fff};
  if(kind==='VP8L'){const bits=view.getUint32(21,true);return{width:(bits&0x3fff)+1,height:((bits>>>14)&0x3fff)+1}}
  return null;
 }
 if(view.getUint32(0)===0x89504e47)return{width:view.getUint32(16),height:view.getUint32(20)};
 if(b[0]===0xff&&b[1]===0xd8){
  let i=2;
  while(i<b.length-9){
   if(b[i]!==0xff){i++;continue}
   const marker=b[i+1],length=view.getUint16(i+2);
   if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker))return{width:view.getUint16(i+7),height:view.getUint16(i+5)};
   i+=2+length;
  }
 }
 return null;
}
