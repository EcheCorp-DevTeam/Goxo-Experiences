import Markdoc from '@markdoc/markdoc';
const safeLink=value=>typeof value==='string'&&(/^(https?:\/\/|mailto:|tel:|#)/i.test(value)||/^\/(?!\/)/.test(value))?value:'#';
const safeImage=value=>typeof value==='string'&&(/^https:\/\//i.test(value)||/^\/media\/(?!.*(?:\.\.|\.svg(?:$|[?#])))/i.test(value))?value:'';
export function normalizeBlog(post){
 const value={...post,image:post.image||'',published:post.published===true,categories:Array.isArray(post.categories)?post.categories.filter(Boolean):[]};
 value.coverInBody=post.coverInBody===true;
 for(const key of ['title','intro','category','body','imageAlt','seoTitle','seoDescription','ctaLabel','author'])value[key]={es:post[key]?.es||'',en:post[key]?.en||''};
 return value;
}
export function renderBlog(source=''){
  const ast=Markdoc.parse(source);
  for(const node of ast.walk()){
    if(node.type==='link')node.attributes.href=safeLink(node.attributes.href);
    if(node.type==='image')node.attributes.src=safeImage(node.attributes.src);
    if(node.type==='heading'&&node.attributes.level===1)node.attributes.level=2;
  }
  // Section headings get a stable anchor so the article index can link to them.
  const used=new Set();
  for(const node of ast.walk())if(node.type==='heading'&&node.attributes.level===2&&!node.attributes.id){
    const base=headingId(textOf(node))||'section';let id=base,n=2;while(used.has(id))id=`${base}-${n++}`;used.add(id);node.attributes.id=id;
  }
  const content=Markdoc.transform(ast);
  // Article photos load as the reader reaches them.
  return Markdoc.renderers.html(content).replace(/<img /g,'<img loading="lazy" decoding="async" ');
}
const textOf=node=>node.children.flatMap(child=>[...child.walk()].filter(n=>n.type==='text').map(n=>n.attributes.content)).join('');
export const headingId=(text='')=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80);
// Steps of a route are the section headings that start with a number ("1. Start with…"); they form the article index.
export const blogSteps=(source='')=>{
  const used=new Set(),steps=[];
  for(const node of Markdoc.parse(source).walk())if(node.type==='heading'&&(node.attributes.level===2||node.attributes.level===1)){
    const text=textOf(node),base=headingId(text)||'section';let id=base,n=2;while(used.has(id))id=`${base}-${n++}`;used.add(id);
    const match=text.match(/^\s*(\d+)[.)]\s+(.+)$/);if(match)steps.push({id,number:match[1],text:match[2]});
  }
  return steps;
};
export function blogStats(source=''){
  const ast=Markdoc.parse(source),text=[],headings=[];
  for(const node of ast.walk()){
    if(node.type==='text')text.push(node.attributes.content||'');
    if(node.type==='heading')headings.push(textOf(node));
  }
  const words=text.join(' ').trim().split(/\s+/).filter(Boolean).length;
  return{words,minutes:Math.max(1,Math.ceil(words/200)),headings};
}
