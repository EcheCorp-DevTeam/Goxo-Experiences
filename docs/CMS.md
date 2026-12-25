# GOXO Studio · CMS online (Astro + Cloudflare D1 + R2)

El panel está en **https://goxoexperiences.com/admin/** (y en `https://goxo-experiences.goxo-experiences.workers.dev/admin/` mientras no apunte el dominio). Sustituye a Keystatic, que solo funcionaba en local.

## Cómo funciona

- La web la genera el Worker de Cloudflare `goxo-experiences` en cada visita, con Astro y el adaptador `@astrojs/cloudflare`. Las fotos de `public/`, el CSS y el JS se sirven como archivos estáticos.
- Los textos, tours, artículos y categorías están en la base de datos **D1 `goxo-cms`**. Cada documento es el mismo JSON que antes guardaba Keystatic (`site/tours`, `articles/one-day-in-bilbao`…), así que las páginas no cambiaron.
- Las fotos, vídeos y subtítulos que se suben desde el panel van al bucket **R2 `goxo-media`** y se sirven en `/media/uploads/…`.
- Al guardar, el cambio se ve en la web en unos segundos, sin build ni despliegue. Cloudflare guarda una copia de cada página ligada a la versión del contenido, así que las visitas no vuelven a generar la página hasta el siguiente cambio.
- **Primer arranque:** si D1 está vacía, el Worker crea las tablas y copia el contenido de `src/content/` la primera vez que alguien visita la web. A partir de ahí D1 manda y `src/content/` solo es la copia de partida.

Código: `src/cms/` (almacén, D1, esquema, validación, acceso), `src/pages/admin/` (pantallas), `src/pages/api/admin/` (guardar, historial, subidas, copia de seguridad), `src/components/cms/editor/` (formulario), `src/middleware.ts`.

## Uso del panel

1. Entra en `/admin/` con tu correo. Cloudflare Access te envía un código.
2. Elige una sección en el menú: experiencias, páginas, fotos y vídeos, blog o configuración.
3. Edita los campos Español / English. En las listas (tours, preguntas, galería…) puedes abrir un elemento, subirlo, bajarlo, duplicarlo o quitarlo.
4. **Fotos y vídeos:** «Subir foto» o «Subir archivo», o arrastra el archivo encima. Las fotos se convierten a WebP (máx. 2400 px) antes de subirlas. «Elegir de la biblioteca» reutiliza un archivo que ya esté en la web.
5. Pulsa **Guardar y publicar** (o Ctrl+S). Si algo no encaja (una URL repetida, una traducción que falta, un archivo que no existe), no se guarda y el campo aparece marcado.
6. **Historial:** cada guardado conserva la versión anterior. Desde «Historial» puedes recuperar cualquiera de las 30 últimas.
7. **Blog:** «Blog · Artículos» → «Crear nueva». El texto usa el formato del blog (Markdoc): `## Subtítulo`, `**negrita**`, `_cursiva_`, `[enlace](https://…)`, `- lista`. La barra inserta estos formatos e imágenes, y «Vista previa» muestra el resultado. «Previsualizar» abre el artículo guardado, incluidos los borradores, en móvil y escritorio.
8. **Copia de seguridad:** en la vista general, «Descargar copia de seguridad» baja todo el contenido en un JSON.

## Puesta en marcha en Cloudflare (una vez)

1. **Build** (Workers & Pages → goxo-experiences → Settings → Build):
   - Build command: `npm run build:release`
   - Deploy command: `npx cf deploy --prebuilt`
   - La variable de build `PUBLIC_CONTACT_ENDPOINT` ya no hace falta y se puede borrar. Se mantienen `PUBLIC_SITE_URL` y `PUBLIC_GA4_ID`.
2. **D1 y R2:** el primer despliegue crea `goxo-cms` y `goxo-media`. R2 exige tener un método de pago en la cuenta, aunque el uso entre en el plan gratuito. Si el despliegue no puede crearlos, créalos a mano con esos nombres (Storage & Databases → D1 / R2) y vuelve a desplegar.
3. **Cloudflare Access** (Zero Trust → Access → Applications → Add → Self-hosted):
   - Dominios: `goxoexperiences.com/admin`, `goxoexperiences.com/api/admin` y lo mismo con el dominio `workers.dev`.
   - Política «Allow» con los correos autorizados (Endika y tú). Método de acceso: One-time PIN.
   - Copia el **Application Audience (AUD) Tag** y el nombre del equipo (el `xxx` de `xxx.cloudflareaccess.com`).
4. **Secretos del Worker** (Settings → Variables and Secrets, tipo Secret): `BREVO_API_KEY` (ya existe), `CMS_ACCESS_AUD` y `CMS_ACCESS_TEAM`. Si se usan las reseñas de Google, también `GOOGLE_PLACES_API_KEY`. El remitente y el destinatario del formulario están en `cloudflare.config.ts`.
5. **Plan:** se recomienda Workers Paid (5 USD/mes). El plan gratuito limita cada petición a 10 ms de CPU, y generar una página nueva puede superarlo justo después de un cambio.

Sin `CMS_ACCESS_AUD` y `CMS_ACCESS_TEAM` el panel responde «Acceso restringido» a todo el mundo. El Worker comprueba la firma de Access en cada petición, aunque alguien quitara la aplicación de Access por error.

## Desarrollo local

- `npm run dev` arranca la web en `workerd` con una D1 y un R2 locales (en `.cloudflare/state/`), que se llenan solos con `src/content/`.
- Para entrar en `/admin/` en local sin Access, crea `.env.local` con `CMS_DEV_USER=tu-correo@ejemplo.com`. Solo funciona en `localhost`.
- `npm run build` y `npm run preview` (http://localhost:4321) prueban el build de producción.
- `npm run test:cms`: las pruebas que miran páginas arrancan el build solas, así que hace falta `npm run build` antes.
- `npm run audit:seo` (con `npm run preview` en marcha) revisa títulos, canónicas, hreflang, enlaces y sitemap. Añade `-- --production` tras un `build:release`.
- Para traer al repositorio el contenido de producción: descarga la copia de seguridad y ejecuta `npm run cms:import-backup -- goxo-cms-AAAA-MM-DD.json`.

## Notas del primer despliegue

- Los dominios personalizados (`goxoexperiences.com` y `www`) se añadieron en el panel de Cloudflare y el despliegue no los toca.
- Los secretos (`BREVO_API_KEY`…) se conservan entre despliegues. Las variables de texto del panel que no estén en `cloudflare.config.ts` desaparecen al desplegar: `PUBLIC_CONTACT_ENDPOINT` ya no se usa y `CONTACT_FROM_EMAIL` / `CONTACT_TO_EMAIL` están en el archivo.
- El build de producción (`build:release`) mantiene la web indexable: `robots.txt` con `Allow: /`, sin `noindex` y con sitemap.
- Si el primer despliegue avisa de que la configuración del panel difiere de la local, es por esas variables; se puede continuar.
