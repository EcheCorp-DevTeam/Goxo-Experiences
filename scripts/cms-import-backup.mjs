// Copies a CMS backup (/admin → "Descargar copia de seguridad", or GET /api/admin/export/) into src/content/, so the
// content bundled with the code matches production. The bundled copy is what a brand-new database starts with and what
// the tests check; the live site always reads D1. Usage: npm run cms:import-backup -- goxo-cms-2026-12-25.json
import fs from 'node:fs';
import path from 'node:path';
const file=process.argv[2];
if(!file)throw new Error('Usage: npm run cms:import-backup -- <backup.json>');
const backup=JSON.parse(fs.readFileSync(file,'utf8'));
if(!backup.documents||typeof backup.documents!=='object')throw new Error('This file is not a GOXO CMS backup.');
const keys=Object.keys(backup.documents);
for(const key of keys){
 if(!/^(site|articles|categories)\/[a-zA-Z0-9-]+$/.test(key))throw new Error(`Unexpected document key: ${key}`);
 const target=path.join('src/content',key+'.json');
 fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.writeFileSync(target,JSON.stringify(backup.documents[key],null,2)+'\n');
}
// Articles and categories deleted in the CMS are removed here too.
for(const folder of ['articles','categories'])for(const name of fs.readdirSync(path.join('src/content',folder))){
 if(name.endsWith('.json')&&!keys.includes(`${folder}/${name.slice(0,-5)}`))fs.unlinkSync(path.join('src/content',folder,name));
}
console.log(`${keys.length} documents copied into src/content/ from the backup of ${backup.exportedAt}. Uploaded files stay in R2.`);
