import { defineConfig } from 'astro/config';
import {loadEnv} from 'vite';
import react from '@astrojs/react';
import cloudflare from '@astrojs/cloudflare';
const deploymentEnv=loadEnv(process.env.NODE_ENV||'production',process.cwd(),'PUBLIC_');
// Pages are rendered by the Cloudflare Worker from the content in D1 (src/cms/), so a change made in /admin is live
// without a new build. Files in public/ and the built CSS/JS are served as static assets. Worker settings: cloudflare.config.ts.
export default defineConfig({
  output: 'server',
  adapter: cloudflare({imageService: 'passthrough'}),
  // The CMS keeps its own state in D1; Astro sessions (and their KV namespace) are not needed.
  session: false,
  site: process.env.PUBLIC_SITE_URL || deploymentEnv.PUBLIC_SITE_URL || 'https://goxoexperiences.com',
  i18n: {defaultLocale: 'en', locales: ['en','es'], routing: {prefixDefaultLocale: false}},
  devToolbar: {enabled: false},
  // Page URLs end in "/" (src/middleware.ts redirects the ones without it); files such as /media/uploads/x.webp do not.
  trailingSlash: 'ignore',
  integrations: [react(),{
    name: 'separate-command-caches',
    hooks: {
      // Building while dev is running must not invalidate its optimized viewer modules.
      'astro:config:setup': ({ command, updateConfig }) => {
        updateConfig({ vite: { cacheDir: `node_modules/.vite-${command}` } });
      },
    },
  }],
});
