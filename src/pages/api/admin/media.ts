// GET /api/admin/media/  Files the editor can pick: the ones uploaded to R2 (newest first) and the ones bundled with the site.
import type {APIRoute} from 'astro';
import {db,json,bundledMedia} from '../../../cms/api';
import {listMedia} from '../../../cms/db';
export const GET:APIRoute=async()=>json({ok:true,uploaded:await listMedia(db()),bundled:bundledMedia()});
