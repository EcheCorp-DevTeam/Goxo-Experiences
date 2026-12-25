// GET /api/admin/export/  Downloads every CMS document as one JSON file (a backup, or to refresh src/content with
// `npm run cms:import-backup -- <file>` so the bundled snapshot matches production).
import type {APIRoute} from 'astro';
import {db} from '../../../cms/api';
export const GET:APIRoute=async()=>{
 const {results}=await db().prepare('SELECT key,data,updated_at,updated_by FROM documents ORDER BY key').all<{key:string;data:string;updated_at:string;updated_by:string}>();
 const body={exportedAt:new Date().toISOString(),documents:Object.fromEntries(results.map(row=>[row.key,JSON.parse(row.data)])),saved:Object.fromEntries(results.map(row=>[row.key,{at:row.updated_at,by:row.updated_by}]))};
 return new Response(JSON.stringify(body,null,1),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Content-Disposition':`attachment; filename="goxo-cms-${body.exportedAt.slice(0,10)}.json"`}});
};
