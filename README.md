# GOXO Experiences

Web bilingüe (inglés por defecto, español en `/es/`) de goxoexperiences.com: Astro 7, React 19, GSAP y three.js, servida por el Worker de Cloudflare `goxo-experiences`. El contenido se edita en el panel propio `/admin/` y se guarda en Cloudflare D1 (textos) y R2 (archivos subidos).

Guía del panel, puesta en marcha en Cloudflare y desarrollo local: [docs/CMS.md](docs/CMS.md).

| Comando | Qué hace |
| :-- | :-- |
| `npm install` | Instala las dependencias |
| `npm run dev` | Web y panel en `http://127.0.0.1:4321` con D1/R2 locales |
| `npm run build` | Valida el contenido y genera el Worker en `.cloudflare/output/` |
| `npm run build:release` | Build de producción (indexable); es el que usa Cloudflare |
| `npm run preview` | Sirve el último build en `http://127.0.0.1:4321` |
| `npm run test:cms` | Pruebas (necesitan un `npm run build` previo) |
| `npm run audit:seo` | Revisión SEO contra `npm run preview` en marcha |
| `npm run deploy` | Build de producción y despliegue con la CLI `cf` |
| `npm run cms:import-backup -- <copia.json>` | Copia el contenido de producción a `src/content/` |
