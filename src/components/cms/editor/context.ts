import {createContext,useContext} from 'react';
export type Option={value:string;label:string};
export type EditorContext={
 relations:Record<string,Option[]>;
 errors:Record<string,string>;
 upload:(file:File,folder:string)=>Promise<string|null>;
 pickMedia:(kind:'image'|'file',current:string|null)=>Promise<string|null>;
};
export const Ctx=createContext<EditorContext>(null as any);
export const useEditor=()=>useContext(Ctx);
// Path of a value inside the document, as the server reports problems: "tours.0.short.es".
export const join=(path:string,key:string|number)=>path?`${path}.${key}`:String(key);
export const anchor=(path:string)=>'item-'+path.replace(/\./g,'-');
