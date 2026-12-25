// Photos are converted to WebP (at most 2400 px on the long side) in the browser before they are uploaded,
// so the site never serves a 10 MB camera file. Videos and subtitles are uploaded as they are.
const MAX=2400;
export async function prepareUpload(file:File):Promise<File>{
 if(!/^image\/(jpeg|png|webp)$/.test(file.type))return file;
 try{
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,MAX/Math.max(bitmap.width,bitmap.height));
  if(file.type==='image/webp'&&scale===1&&file.size<1.5*1024*1024){bitmap.close();return file}
  const canvas=new OffscreenCanvas(Math.round(bitmap.width*scale),Math.round(bitmap.height*scale));
  canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  const blob=await canvas.convertToBlob({type:'image/webp',quality:.84});
  return new File([blob],file.name.replace(/\.[a-z0-9]+$/i,'')+'.webp',{type:'image/webp'});
 }catch{return file}
}
