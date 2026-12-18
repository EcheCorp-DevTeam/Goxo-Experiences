# Graph Report - goxo_experiences  (2026-12-15)

## Corpus Check
- 436 files · ~81,537 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .example 1, .ARW 1)

## Summary
- 536 nodes · 944 edges · 52 communities (25 shown, 27 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 20 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- ref:stylesheet:src/styles/blog-article.css / ref:s
- ref:stylesheet:src/styles/blog-preview.css / ref:s
- localizedHref() / initializePage() / buildCard() /
- src_content_site_verifiedreviews / google-reviews.
- Client final content integration / Client media in
- LegalPage.astro / external() / lang / paragraphs()
- src_content_site_interface / interface.ts / interf
- api/contact.js / handler() / functions/api/contact
- package.json / dependencies / @fontsource/cormoran
- ref:stylesheet:src/styles/cms-dashboard.css / Dash
- ref_sharp / prepare-client-media.mjs / media / pho
- ref:stylesheet:src/styles/home.css / Host.astro / 
- TourDetail.astro / galleryLabel() / lang / optionB
- astro:transitions / @fontsource/cormorant-garamond
- keystatic.config.ts / bilingualBlogText() / blog /
- Seo.astro / absolute() / graph / image
- Copy.astro / lang / ExperiencesMenu.astro / lang
- src_content_site_about / src_content_site_faq / sr
- astro.config.mjs / cmsIntegration / deploymentEnv 
- scripts / audit:seo / build / build:release
- audit-seo.mjs / attr() / decode() / errors
- gsap@^3.14.2 / gsap / experience-motion.ts / creat
- @keystatic/astro@^6.0.0 / react@^19.3.0 / @keystat
- ClientPhoto.astro / item / src_data_client_media /
- vercel.json / buildCommand / framework / outputDir
- @fontsource/montserrat / @fontsource/montserrat@^5
- ref_node_child_process / ref_vite / build-release.
- src_content_site_media / pages/credits/index.astro
- home-media.ts / initializeMedia() / command() / on
- astro/tsconfigs/strict / tsconfig.json / compilerO
- graphify usage rules / graphify skill trigger /gra
- Astro dev server background mode / Astro dev serve
- ExperienceReveal.astro / Props
- {notice,privacy,cookies,terms,cancellation}

## God Nodes (most connected - your core abstractions)
1. `initializePage()` - 38 edges
2. `languageOf()` - 18 edges
3. `tours` - 15 edges
4. `localizedHref()` - 14 edges
5. `handleContact()` - 11 edges
6. `scripts` - 9 edges
7. `posts` - 9 edges
8. `renderBlog()` - 9 edges
9. `text()` - 9 edges
10. `syncPublic()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `handler()` --calls--> `handleContact()`  [EXTRACTED]
  api/contact.js → server/contact.mjs
- `graphify skill trigger /graphify` --conceptually_related_to--> `graphify usage rules (CLAUDE.md)`  [INFERRED]
  .claude/CLAUDE.md → CLAUDE.md
- `CMS videos and presentation` --conceptually_related_to--> `Endika presentation video setup`  [INFERRED]
  docs/CMS-LOCAL.md → README.md
- `onRequestPost()` --calls--> `handleContact()`  [EXTRACTED]
  functions/api/contact.js → server/contact.mjs
- `validateCMS()` --calls--> `renderBlog()`  [EXTRACTED]
  scripts/validate-cms.mjs → src/data/blog-render.mjs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pre-launch readiness documentation** — docs_launch_checklist_review_delivery, docs_seo_geo_audit_audit, docs_client_content_integration [INFERRED 0.75]

## Communities (52 total, 27 thin omitted)

### Community 0 - "ref:stylesheet:src/styles/blog-article.css / ref:s"
Cohesion: 0.09
Nodes (25): manifest, root, mappings, readCMS(), validateCMS(), author, ctaTour, html (+17 more)

### Community 1 - "ref:stylesheet:src/styles/blog-preview.css / ref:s"
Cohesion: 0.08
Nodes (25): BlogPreview(), allPosts, BlogPost, files, hasLanguage(), postHref(), postLanguage(), posts (+17 more)

### Community 2 - "localizedHref() / initializePage() / buildCard() /"
Cohesion: 0.13
Nodes (36): localizedHref(), initializePage(), buildCard(), canAnimate(), changeLanguage(), copy(), element(), filterIds() (+28 more)

### Community 3 - "src_content_site_verifiedreviews / google-reviews."
Cohesion: 0.13
Nodes (24): env(), fetchPlace(), loadGoogleReviews(), ApiPlace, ApiReview, GoogleSummary, labels, mergeGoogleReviews() (+16 more)

### Community 4 - "Client final content integration / Client media in"
Cohesion: 0.08
Nodes (29): Client final content integration, Client media inventory and WebP pipeline, Pending external deliverables, Photo framing review, Six tours (rioja, costa-vasca, pintxos, bilbao-cultura, san-sebastian-getaria, multi-day), Content fidelity verification tests, Blog editor and previews, GOXO Studio admin overview (+21 more)

### Community 6 - "src_content_site_interface / interface.ts / interf"
Cohesion: 0.12
Nodes (21): interfaceCopy, COOKIE_KEY, consentText, Enquiry, fields, guestsLabel(), journeyInterests, makeConsentRecord() (+13 more)

### Community 7 - "api/contact.js / handler() / functions/api/contact"
Cohesion: 0.20
Nodes (17): handler(), json(), onRequest(), onRequestPost(), clean(), composeAcknowledgement(), composeEmail(), escape() (+9 more)

### Community 8 - "package.json / dependencies / @fontsource/cormoran"
Cohesion: 0.13
Nodes (21): dependencies, @fontsource/cormorant-garamond@^5.2.8, @markdoc/markdoc@^0.4.0, @photo-sphere-viewer/core@^5.14.0, @photo-sphere-viewer/markers-plugin@^5.14.0, react-dom@^19.3.0, three@^0.185.1, @types/react@^19.3.0 (+13 more)

### Community 9 - "ref:stylesheet:src/styles/cms-dashboard.css / Dash"
Cohesion: 0.10
Nodes (11): groups, rows, categories, Category, categoryFilters(), files, Mode, filters (+3 more)

### Community 10 - "ref_sharp / prepare-client-media.mjs / media / pho"
Cohesion: 0.09
Nodes (12): media, photos, replaced, ids, manifest, media, contain, square (+4 more)

### Community 11 - "ref:stylesheet:src/styles/home.css / Host.astro / "
Cohesion: 0.14
Nodes (8): lang, home, reasons, reviews, lang, claimEn, claimEs, lang

### Community 12 - "TourDetail.astro / galleryLabel() / lang / optionB"
Cohesion: 0.15
Nodes (8): lang, optionBlocks, relatedPosts, Text, tourReviews, tours, lang, lang

### Community 13 - "astro:transitions / @fontsource/cormorant-garamond"
Cohesion: 0.13
Nodes (4): business, clientMedia, clientTours, nav

### Community 14 - "keystatic.config.ts / bilingualBlogText() / blog /"
Cohesion: 0.16
Nodes (9): blog, categories, finalAboutFields, finalTourFields, itemLabel(), legalPage(), legalText(), @keystatic/core@^0.6.9 (+1 more)

### Community 15 - "Seo.astro / absolute() / graph / image"
Cohesion: 0.18
Nodes (9): graph, image, page, path, tour, aliases, isPublicProduction, Language (+1 more)

### Community 16 - "Copy.astro / lang / ExperiencesMenu.astro / lang"
Cohesion: 0.24
Nodes (6): lang, lang, multiDay, href, lang, languageOf()

### Community 18 - "astro.config.mjs / cmsIntegration / deploymentEnv "
Cohesion: 0.22
Nodes (7): cmsIntegration, deploymentEnv, localCMS, astro@^7.4.11, @astrojs/react@^7.0.0, astro, @astrojs/react

### Community 19 - "scripts / audit:seo / build / build:release"
Cohesion: 0.22
Nodes (9): scripts, audit:seo, build, build:release, dev, prepare:client-media, preview, test:cms (+1 more)

### Community 20 - "audit-seo.mjs / attr() / decode() / errors"
Cohesion: 0.25
Nodes (8): attr(), decode(), errors, files, production, robots, rows, sitemap

### Community 21 - "gsap@^3.14.2 / gsap / experience-motion.ts / creat"
Cohesion: 0.33
Nodes (5): gsap@^3.14.2, gsap, createExperienceMotion(), sync(), viewportChange()

### Community 22 - "@keystatic/astro@^6.0.0 / react@^19.3.0 / @keystat"
Cohesion: 0.33
Nodes (6): @keystatic/astro@^6.0.0, react@^19.3.0, @keystatic/astro, react, Editor(), Keystatic

### Community 24 - "vercel.json / buildCommand / framework / outputDir"
Cohesion: 0.29
Nodes (6): buildCommand, framework, outputDirectory, redirects, $schema, trailingSlash

### Community 25 - "@fontsource/montserrat / @fontsource/montserrat@^5"
Cohesion: 0.33
Nodes (3): @fontsource/montserrat@^5.2.8, @fontsource/montserrat, prerender

### Community 29 - "astro/tsconfigs/strict / tsconfig.json / compilerO"
Cohesion: 0.40
Nodes (4): astro/tsconfigs/strict, compilerOptions, noImplicitAny, extends

### Community 30 - "graphify usage rules / graphify skill trigger /gra"
Cohesion: 0.67
Nodes (3): graphify usage rules, graphify skill trigger /graphify, graphify usage rules (CLAUDE.md)

## Knowledge Gaps
- **14 isolated node(s):** `astro/tsconfigs/strict`, `{notice,privacy,cookies,terms,cancellation}`, `Astro dev server background mode`, `graphify usage rules`, `Astro dev server background mode (CLAUDE.md)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 255 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `initializePage()` connect `localizedHref() / initializePage() / buildCard() /` to `src_content_site_verifiedreviews / google-reviews.`, `src_content_site_interface / interface.ts / interf`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `initializePage()` (e.g. with `openFilm()` and `toggleMotion()`) actually correct?**
  _`initializePage()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/strict`, `{notice,privacy,cookies,terms,cancellation}`, `Astro dev server background mode` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ref:stylesheet:src/styles/blog-article.css / ref:s` be split into smaller, more focused modules?**
  _Cohesion score 0.09408033826638477 - nodes in this community are weakly interconnected._
- **Why does `localizedHref()` connect `localizedHref() / initializePage() / buildCard() /` to `ref:stylesheet:src/styles/blog-article.css / ref:s`, `ref:stylesheet:src/styles/blog-preview.css / ref:s`, `src_content_site_interface / interface.ts / interf`, `TourDetail.astro / galleryLabel() / lang / optionB`, `astro:transitions / @fontsource/cormorant-garamond`, `Seo.astro / absolute() / graph / image`, `Copy.astro / lang / ExperiencesMenu.astro / lang`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `ref:stylesheet:src/styles/blog-preview.css / ref:s` be split into smaller, more focused modules?**
  _Cohesion score 0.07505285412262157 - nodes in this community are weakly interconnected._
- **Why does `@fontsource/montserrat` connect `@fontsource/montserrat / @fontsource/montserrat@^5` to `package.json / dependencies / @fontsource/cormoran`, `ref:stylesheet:src/styles/blog-preview.css / ref:s`, `astro:transitions / @fontsource/cormorant-garamond`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._