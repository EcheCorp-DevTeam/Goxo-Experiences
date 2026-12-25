// Cloudflare Worker "goxo-experiences" (Workers & Pages). Read by @astrojs/cloudflare and the `cf` CLI; replaces wrangler.jsonc.
// Astro renders the pages on the Worker reading the content from D1 (see src/cms/). Files in public/ and the built CSS/JS are static assets.
//   DB     D1 database with the site content (texts, tours, articles...). Created automatically on the first deploy.
//   MEDIA  R2 bucket with the photos, videos and files uploaded from /admin. Created automatically on the first deploy.
// Secrets (Settings → Variables and Secrets; locally in .dev.vars):
//   BREVO_API_KEY          API key of the client's Brevo account (contact form).
//   CMS_ACCESS_TEAM        Cloudflare Access team name (the "xxx" of xxx.cloudflareaccess.com).
//   CMS_ACCESS_AUD         Application Audience (AUD) tag of the Access application that protects /admin.
// Optional secrets, read only if present: GOOGLE_PLACES_API_KEY and GOOGLE_PLACE_ID (Google reviews on the home page),
// The other settings are below as plain text.
import {bindings,defineConfig} from 'cf/config';

export default defineConfig({
 worker:{
  name:'goxo-experiences',
  compatibilityDate:'2026-12-01',
  compatibilityFlags:['nodejs_compat'],
  env:{
   DB:bindings.d1({name:'goxo-cms'}),
   MEDIA:bindings.r2({name:'goxo-media'}),
   BREVO_API_KEY:bindings.secret(),
   CMS_ACCESS_AUD:bindings.secret(),
   CMS_ACCESS_TEAM:bindings.secret(),
   CONTACT_FROM_EMAIL:bindings.text('GOXO Experiences <web@goxoexperiences.com>'),
   CONTACT_TO_EMAIL:bindings.text('kaixo@goxoexperiences.com'),
  },
 },
});
