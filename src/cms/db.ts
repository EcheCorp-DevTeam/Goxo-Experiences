// D1 access for the CMS. The database sets itself up: on the first request after the first deploy the Worker creates
// the tables and copies in the content bundled at build time (src/content/**/*.json). From then on D1 is the source of truth.
//   documents          current JSON of each document
//   document_versions  every previous value, so a change can be undone
//   media              files uploaded to R2 from /admin
//   meta               "version": bumped on every save so each Worker reloads the content; "seeded": set once
import {setDocuments,contentVersion,bundledDocuments,type Documents} from './store';
import {setUploadedDimensions} from '../data/image-dimensions.mjs';

export type Db=D1Database;
const CHECK_EVERY_MS=10_000;
const bump="INSERT INTO meta(key,value) VALUES('version','1') ON CONFLICT(key) DO UPDATE SET value=CAST(value AS INTEGER)+1";
let lastCheck=0;
let pending:Promise<void>|undefined;

const SCHEMA=[
 'CREATE TABLE IF NOT EXISTS documents (key TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL, updated_by TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS document_versions (id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL, data TEXT NOT NULL, saved_at TEXT NOT NULL, saved_by TEXT NOT NULL)',
 'CREATE INDEX IF NOT EXISTS document_versions_key ON document_versions(key, id)',
 'CREATE TABLE IF NOT EXISTS media (path TEXT PRIMARY KEY, type TEXT NOT NULL, size INTEGER NOT NULL, width INTEGER, height INTEGER, alt TEXT, uploaded_at TEXT NOT NULL, uploaded_by TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
];

// Creates the tables and, only the very first time, copies in the bundled content. Safe to run more than once.
export async function setUpDatabase(db:Db){
 await db.batch(SCHEMA.map(sql=>db.prepare(sql)));
 const seeded=await db.prepare("SELECT value FROM meta WHERE key='seeded'").first();
 if(seeded)return false;
 const now=new Date().toISOString();
 const insert=db.prepare('INSERT OR IGNORE INTO documents(key,data,updated_at,updated_by) VALUES(?,?,?,?)');
 await db.batch([
  ...Object.entries(bundledDocuments).map(([key,data])=>insert.bind(key,JSON.stringify(data),now,'import')),
  db.prepare("INSERT OR IGNORE INTO meta(key,value) VALUES('seeded',?)").bind(now),
  db.prepare(bump),
 ]);
 return true;
}

async function readVersion(db:Db){
 const row=await db.prepare("SELECT value FROM meta WHERE key='version'").first<{value:string}>();
 return Number(row?.value??0);
}
async function readAll(db:Db):Promise<Documents>{
 const {results}=await db.prepare('SELECT key,data FROM documents').all<{key:string;data:string}>();
 return Object.fromEntries(results.map(row=>[row.key,JSON.parse(row.data)]));
}

// Makes sure the in-memory content is the one in D1. Checks the version at most every 10 s per Worker instance.
export async function refreshContent(db:Db|undefined,force=false){
 if(!db)return;
 const now=Date.now();
 if(!force&&now-lastCheck<CHECK_EVERY_MS&&contentVersion()>=0)return;
 pending??=(async()=>{
  try{
   let version:number;
   try{version=await readVersion(db)}
   catch(error){
    if(!/no such table/i.test(String((error as Error).message)))throw error;
    await setUpDatabase(db);
    version=await readVersion(db);
   }
   if(version!==contentVersion()){
    const [documents,sizes]=await Promise.all([readAll(db),db.prepare('SELECT path,width,height FROM media WHERE width IS NOT NULL').all<{path:string;width:number;height:number}>()]);
    setUploadedDimensions(sizes.results.map(row=>[row.path,{width:row.width,height:row.height}]));
    // An empty database (not migrated yet) keeps the bundled snapshot instead of an empty site.
    setDocuments(Object.keys(documents).length?documents:bundledDocuments,version);
   }
   lastCheck=Date.now();
  }catch(error){
   console.error('[cms] Could not read D1, keeping the current content:',(error as Error).message);
   lastCheck=Date.now();
  }finally{pending=undefined}
 })();
 await pending;
}

export async function getDocument(db:Db,key:string){
 const row=await db.prepare('SELECT data,updated_at,updated_by FROM documents WHERE key=?').bind(key).first<{data:string;updated_at:string;updated_by:string}>();
 return row?{data:JSON.parse(row.data),updatedAt:row.updated_at,updatedBy:row.updated_by}:null;
}

export async function listDocuments(db:Db){
 const {results}=await db.prepare('SELECT key,updated_at,updated_by FROM documents ORDER BY key').all<{key:string;updated_at:string;updated_by:string}>();
 return results.map(row=>({key:row.key,updatedAt:row.updated_at,updatedBy:row.updated_by}));
}

// Saves a document, keeping its previous value in document_versions. `expected` (updated_at read by the editor) stops
// two people from overwriting each other's changes: if the document changed meanwhile, nothing is saved.
export async function saveDocument(db:Db,key:string,data:unknown,user:string,expected?:string|null){
 const now=new Date().toISOString();
 const current=await db.prepare('SELECT data,updated_at FROM documents WHERE key=?').bind(key).first<{data:string;updated_at:string}>();
 if(expected!==undefined&&(current?.updated_at??null)!==expected)return {ok:false as const,conflict:true,updatedAt:current?.updated_at??null};
 const json=JSON.stringify(data);
 const statements:D1PreparedStatement[]=[];
 if(current)statements.push(db.prepare('INSERT INTO document_versions(key,data,saved_at,saved_by) VALUES(?,?,?,?)').bind(key,current.data,now,user));
 statements.push(db.prepare('INSERT INTO documents(key,data,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(key,json,now,user));
 statements.push(db.prepare(bump));
 await db.batch(statements);
 await refreshContent(db,true);
 return {ok:true as const,updatedAt:now};
}

export async function deleteDocument(db:Db,key:string,user:string){
 const now=new Date().toISOString();
 const current=await db.prepare('SELECT data FROM documents WHERE key=?').bind(key).first<{data:string}>();
 if(!current)return false;
 await db.batch([
  db.prepare('INSERT INTO document_versions(key,data,saved_at,saved_by) VALUES(?,?,?,?)').bind(key,current.data,now,user),
  db.prepare('DELETE FROM documents WHERE key=?').bind(key),
  db.prepare(bump),
 ]);
 await refreshContent(db,true);
 return true;
}

export async function listVersions(db:Db,key:string,limit=30){
 const {results}=await db.prepare('SELECT id,saved_at,saved_by,length(data) AS size FROM document_versions WHERE key=? ORDER BY id DESC LIMIT ?').bind(key,limit).all<{id:number;saved_at:string;saved_by:string;size:number}>();
 return results.map(row=>({id:row.id,savedAt:row.saved_at,savedBy:row.saved_by,size:row.size}));
}

export async function getVersion(db:Db,key:string,id:number){
 const row=await db.prepare('SELECT data FROM document_versions WHERE key=? AND id=?').bind(key,id).first<{data:string}>();
 return row?JSON.parse(row.data):null;
}

export async function recordMedia(db:Db,file:{path:string;type:string;size:number;width?:number|null;height?:number|null;user:string}){
 await db.prepare('INSERT INTO media(path,type,size,width,height,uploaded_at,uploaded_by) VALUES(?,?,?,?,?,?,?) ON CONFLICT(path) DO UPDATE SET type=excluded.type,size=excluded.size,width=excluded.width,height=excluded.height,uploaded_at=excluded.uploaded_at,uploaded_by=excluded.uploaded_by')
  .bind(file.path,file.type,file.size,file.width??null,file.height??null,new Date().toISOString(),file.user).run();
 await db.prepare(bump).run();
 await refreshContent(db,true);
}

export async function listMedia(db:Db){
 const {results}=await db.prepare('SELECT path,type,size,width,height,uploaded_at FROM media ORDER BY uploaded_at DESC LIMIT 500').all();
 return results;
}
