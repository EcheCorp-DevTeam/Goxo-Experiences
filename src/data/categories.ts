import settings from '../content/site/settings.json';
export type Category={slug:string;name?:string;label:{es:string;en:string};order?:number;visible?:boolean};
const files=import.meta.glob<{default:Omit<Category,'slug'>}>('../content/categories/*.json',{eager:true});
// Categories are edited in Keystatic (Experiencias → Categorías); tours and articles reference them by URL slug.
export const categories:Category[]=Object.entries(files)
 .map(([path,module])=>({...module.default,slug:path.split('/').pop()!.replace(/\.json$/,'')}))
 .filter(category=>category.visible!==false)
 .sort((a,b)=>(a.order??99)-(b.order??99)||a.label.en.localeCompare(b.label.en));
export const categoriesOf=(ids:string[]|undefined)=>categories.filter(category=>ids?.includes(category.slug));
type Mode='auto'|'always'|'never';
const filterSettings=(settings as any).categoryFilters||{};
// Filters appear only when there is enough content: in "auto" mode, at least the minimum number of items and two categories in use.
export function categoryFilters(items:{categories?:string[]}[],area:'experiences'|'journal'){
 const mode:Mode=filterSettings[area]||'auto';
 const minimum=Number(filterSettings.minimumItems)||8;
 const used=categories.filter(category=>items.some(item=>item.categories?.includes(category.slug)));
 const show=mode==='always'?used.length>0:mode==='never'?false:items.length>=minimum&&used.length>=2;
 return show?used:[];
}
