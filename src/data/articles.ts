import {normalizeBlog} from './blog-render.mjs';
export type BlogPost={slug:string;entry?:string;published:boolean;image:string;imageAlt?:{es:string;en:string};category:{es:string;en:string};title:{es:string;en:string};intro:{es:string;en:string};body:{es:string;en:string};seoTitle?:{es:string;en:string};seoDescription?:{es:string;en:string};relatedTourIds?:string[];categories?:string[];ctaTourId?:string;ctaLabel?:{es:string;en:string};author?:{es:string;en:string};coverInBody?:boolean};
const files=import.meta.glob<{default:Omit<BlogPost,'slug'>}>('../content/articles/*.json',{eager:true});
export const allPosts:BlogPost[]=Object.entries(files).map(([path,module])=>normalizeBlog({...module.default,slug:path.split('/').pop()!.replace(/\.json$/,'')}));
// A published article appears in each language that has its own title and text. A missing translation is never generated automatically:
// until the Spanish version is written and reviewed in Keystatic, the article is only published in English (and vice versa).
export const hasLanguage=(post:Pick<BlogPost,'title'|'body'>,lang:'es'|'en')=>Boolean(post.title?.[lang]?.trim()&&post.body?.[lang]?.trim());
export const posts=allPosts.filter(post=>post.published&&(hasLanguage(post,'en')||hasLanguage(post,'es')));
export const postsIn=(lang:'es'|'en')=>posts.filter(post=>hasLanguage(post,lang));
// Language in which a post is read from a page in `lang`: its own language when translated, otherwise the one available.
export const postLanguage=(post:BlogPost,lang:'es'|'en'):'es'|'en'=>hasLanguage(post,lang)?lang:(lang==='es'?'en':'es');
export const postHref=(post:BlogPost,lang:'es'|'en')=>`${postLanguage(post,lang)==='es'?'/es':''}/journal/${post.slug}/`;
