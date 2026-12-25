// POST /api/contact: "Plan your experience" and corporate forms. Email goes through Brevo (server/contact.mjs).
// Settings: BREVO_API_KEY (secret), CONTACT_FROM_EMAIL and CONTACT_TO_EMAIL (cloudflare.config.ts).
import type {APIRoute} from 'astro';
import {env} from 'cloudflare:workers';
import {contactResponse} from '../../../server/contact-http.mjs';

export const ALL:APIRoute=({request})=>contactResponse(request,env);
