import {collection,doc,onContent} from '../cms/store';
export type Category={slug:string;name?:string;label:{es:string;en:string};order?:number;visible?:boolean};
// Categories are edited in the CMS (Experiencias → Categorías); tours and articles reference them by URL slug.
export let categories:Category[]=[];
onContent(()=>{
 categories=collection<Omit<Category,'slug'>>('categories')
  .map(({slug,data})=>({...data,slug}))
  .filter(category=>category.visible!==false)
  .sort((a,b)=>(a.order??99)-(b.order??99)||a.label.en.localeCompare(b.label.en));
});
export const categoriesOf=(ids:string[]|undefined)=>categories.filter(category=>ids?.includes(category.slug));
type Mode='auto'|'always'|'never';
// Filters appear only when there is enough content: in "auto" mode, at least the minimum number of items and two categories in use.
export function categoryFilters(items:{categories?:string[]}[],area:'experiences'|'journal'){
 const filterSettings=doc('site/settings')?.categoryFilters||{};
 const mode:Mode=filterSettings[area]||'auto';
 const minimum=Number(filterSettings.minimumItems)||8;
 const used=categories.filter(category=>items.some(item=>item.categories?.includes(category.slug)));
 const show=mode==='always'?used.length>0:mode==='never'?false:items.length>=minimum&&used.length>=2;
 return show?used:[];
}
