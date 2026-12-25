// Field types of the GOXO CMS. They keep the names and options of Keystatic's `fields`, `singleton` and `collection`,
// so src/cms/schema.ts is the old keystatic.config.ts almost unchanged. The editor (src/components/cms/editor/) draws a
// form from these definitions and src/cms/validate-fields.ts checks a document against them before saving.
export type Bilingual={es:string;en:string};
type Validation={isRequired?:boolean;pattern?:{regex:RegExp;message:string};length?:{min?:number;max?:number}};
type Base={label:string;description?:string};
export type TextField=Base&{kind:'text';multiline?:boolean;defaultValue?:string;validation?:Validation};
export type UrlField=Base&{kind:'url';validation?:Validation};
export type IntegerField=Base&{kind:'integer';defaultValue?:number;validation?:{isRequired?:boolean;min?:number;max?:number}};
export type CheckboxField=Base&{kind:'checkbox';defaultValue?:boolean};
export type SelectField=Base&{kind:'select';options:{label:string;value:string}[];defaultValue:string};
export type FileField=Base&{kind:'image'|'file';directory?:string;publicPath:string;validation?:{isRequired?:boolean}};
export type MarkdocField=Base&{kind:'markdoc';options?:any};
export type SlugField={kind:'slug';label:string;description?:string;name:{label:string;validation?:Validation};slug:{label:string;description?:string;validation?:Validation}};
export type RelationshipField=Base&{kind:'relationship';collection:string};
export type ObjectField={kind:'object';label?:string;description?:string;fields:Record<string,Field>};
export type ArrayField={kind:'array';label?:string;description?:string;element:Field;itemLabel?:(props:any)=>string};
export type Field=TextField|UrlField|IntegerField|CheckboxField|SelectField|FileField|MarkdocField|SlugField|RelationshipField|ObjectField|ArrayField;

export const fields={
 text:(options:Omit<TextField,'kind'>):TextField=>({kind:'text',...options}),
 url:(options:Omit<UrlField,'kind'>):UrlField=>({kind:'url',...options}),
 integer:(options:Omit<IntegerField,'kind'>):IntegerField=>({kind:'integer',...options}),
 checkbox:(options:Omit<CheckboxField,'kind'>):CheckboxField=>({kind:'checkbox',...options}),
 select:(options:Omit<SelectField,'kind'>):SelectField=>({kind:'select',...options}),
 image:(options:Omit<FileField,'kind'>):FileField=>({kind:'image',...options}),
 file:(options:Omit<FileField,'kind'>):FileField=>({kind:'file',...options}),
 markdoc:{inline:(options:Omit<MarkdocField,'kind'>):MarkdocField=>({kind:'markdoc',...options})},
 slug:(options:{name:SlugField['name'];slug:SlugField['slug']}):SlugField=>({kind:'slug',label:options.name.label,...options}),
 relationship:(options:Omit<RelationshipField,'kind'>):RelationshipField=>({kind:'relationship',...options}),
 object:(fields:Record<string,Field>,options:{label?:string;description?:string}={}):ObjectField=>({kind:'object',fields,...options}),
 array:(element:Field,options:{label?:string;description?:string;itemLabel?:(props:any)=>string}={}):ArrayField=>({kind:'array',element,...options}),
};

export type Singleton={kind:'singleton';label:string;key:string;schema:Record<string,Field>};
export type Collection={kind:'collection';label:string;key:string;slugField:string;columns?:string[];previewUrl?:string;schema:Record<string,Field>};
// `path` keeps Keystatic's file layout ("src/content/site/tours", "src/content/articles/*"); the CMS key is the part after src/content/.
const keyOf=(path:string)=>path.replace(/^src\/content\//,'').replace(/\/\*$/,'');
export const singleton=(options:{label:string;path:string;format?:unknown;schema:Record<string,Field>}):Singleton=>({kind:'singleton',label:options.label,key:keyOf(options.path),schema:options.schema});
export const collection=(options:{label:string;path:string;slugField:string;format?:unknown;columns?:string[];previewUrl?:string;schema:Record<string,Field>}):Collection=>({kind:'collection',label:options.label,key:keyOf(options.path),slugField:options.slugField,columns:options.columns,previewUrl:options.previewUrl,schema:options.schema});
export type CmsConfig={navigation:Record<string,string[]>;collections:Record<string,Collection>;singletons:Record<string,Singleton>};
export const config=(options:{storage?:unknown;ui?:{navigation?:Record<string,string[]>};collections:Record<string,Collection>;singletons:Record<string,Singleton>}):CmsConfig=>({navigation:options.ui?.navigation||{},collections:options.collections,singletons:options.singletons});

// Default value of a field, used for new documents and new list items.
export function defaultValue(field:Field):any{
 switch(field.kind){
  case 'text':return field.defaultValue??'';
  case 'url':return null;
  case 'integer':return field.defaultValue??null;
  case 'checkbox':return field.defaultValue??false;
  case 'select':return field.defaultValue;
  case 'image':case 'file':return null;
  case 'markdoc':return '';
  case 'slug':return '';
  case 'relationship':return null;
  case 'object':return Object.fromEntries(Object.entries(field.fields).map(([key,child])=>[key,defaultValue(child)]));
  case 'array':return [];
 }
}
export const defaultDocument=(schema:Record<string,Field>)=>defaultValue({kind:'object',fields:schema});

// Keystatic-style props for itemLabel(): {value, fields:{name:{value, fields}}}.
export function labelProps(field:Field,value:any):any{
 if(field.kind==='object')return {value,fields:Object.fromEntries(Object.entries(field.fields).map(([key,child])=>[key,labelProps(child,value?.[key])]))};
 if(field.kind==='array')return {value,elements:(value||[]).map((item:any)=>labelProps(field.element,item))};
 return {value};
}

// Adds the fields the schema has but a saved document lacks (fields added later), without touching anything else:
// keys that the schema does not know are kept as they are.
export function fillDefaults(schema:Record<string,Field>,data:any){
 const fill=(field:Field,value:any):any=>{
  if(field.kind==='object'){const object=value&&typeof value==='object'&&!Array.isArray(value)?{...value}:{};for(const [key,child] of Object.entries(field.fields))object[key]=fill(child,object[key]);return object}
  if(field.kind==='array')return Array.isArray(value)?value.map(item=>fill(field.element,item)):[];
  return value===undefined?defaultValue(field):value;
 };
 return fill({kind:'object',fields:schema},data);
}
