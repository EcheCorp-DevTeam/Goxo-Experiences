import {tours} from './tours';
import {makeLocalizedHref} from './url-rules';
export {languageOf,siteOrigin,isPublicProduction,type Language} from './url-rules';
export const localizedHref=makeLocalizedHref(()=>tours);
