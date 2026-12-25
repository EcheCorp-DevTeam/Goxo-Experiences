// Lists the files under public/media and measures every WebP, PNG and JPEG (run before each build). Writes src/data/media-library.json:
//   files  every public media path (the CMS accepts these, plus the files uploaded to R2)
//   sizes  width and height of each photo, so article images reserve their space before they load
import fs from 'node:fs';
import path from 'node:path';
import {imageSize} from '../src/data/image-size.mjs';
const files=[],sizes={};
for(const file of fs.readdirSync('public/media',{recursive:true}).map(String).sort()){
 const full=path.join('public/media',file);
 if(!fs.statSync(full).isFile())continue;
 const publicPath='/media/'+file.replaceAll('\\','/');
 files.push(publicPath);
 if(/\.(webp|png|jpe?g)$/i.test(file)){const size=imageSize(fs.readFileSync(full));if(size)sizes[publicPath]=size}
}
fs.writeFileSync('src/data/media-library.json',JSON.stringify({files,sizes},null,1)+'\n');
console.log(`Media library: ${files.length} files, ${Object.keys(sizes).length} photos measured.`);
