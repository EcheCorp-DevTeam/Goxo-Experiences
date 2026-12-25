import {doc,onContent} from '../cms/store';
// The page texts of home, way, about, faq, reviews and tours merged into one object, as the pages expect.
let official:any={};
onContent(()=>{official={...doc('site/home'),...doc('site/way'),...doc('site/about'),...doc('site/faq'),...doc('site/reviews'),...doc('site/tours')}});
export {official as default};
