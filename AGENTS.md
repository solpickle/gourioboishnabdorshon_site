# Gauriya Vaishnava Darshan site guidelines

## Project purpose and structure

- This repository builds the Bengali **গৌড়ীয় বৈষ্ণব দর্শন** website.
- Keep the two primary tabs: **পরিচিতি** and **তত্ত্বদর্শন**.
- `00_porichiti.md` is the complete introduction source. Keep it as one continuous reading page with a generated contents sidebar.
- Each Tottodorshon reading is a separate standalone article under `articles/`, linked from the Tottodorshon tab. Future article titles may be listed before their articles exist, but must not point to broken routes.
- `build.js` generates the committed HTML from the Markdown sources. Edit the builder and source files, then rebuild; do not hand-edit generated HTML as the only change.
- `validate.js` checks the generated pages, all 16 numbered introduction sections, Mermaid diagrams, and viewer controls. Run it after content or builder changes.

## Content preservation

- Treat Bengali Markdown supplied by the user as locked source text. Preserve every word, heading, paragraph, spelling, verse, reference, table cell, diagram label, edge label, and their order.
- Do not rewrite, summarize, translate, correct, omit, or expand religious or historical content unless the user explicitly asks for an editorial change.
- Do not silently change Sanskrit transliteration, Bengali spelling, citations, dates, or theological statements. Report suspected issues separately.
- Keep source Markdown unchanged when making presentation-only fixes. Regenerate HTML from the source rather than editing its generated text.
- Do not add unpublished article content or invent relationships between teachers, disciples, or historical figures.

## Shared visual language

Use the existing Shreemad Bhagavatam site as the visual reference and reuse the bundled styles, fonts, and patterns in this repository.

- Keep the calm editorial layout: white and warm off-white reading surfaces, restrained terracotta/saffron accents, muted blue-green details, thin dividers, and comfortable whitespace.
- Use the local Noto Serif Bengali files in `assets/fonts/` for Bengali text. Keep the existing font weights and serif fallbacks.
- Preserve the reference masthead and single horizontal primary tab bar. Avoid adding a second navigation bar inside the main page.
- Keep long-form reading width, paragraph rhythm, heading hierarchy, and table treatment consistent with the reference.
- When changing `assets/site.css`, update its query version in `build.js` so browsers fetch the new stylesheet.
- Avoid new visual themes, frameworks, dependencies, decorative emoji, heavy shadows, and dashboard-like layouts.

## পরিচিতি page

- Use the reference site's page shell: masthead, two primary tabs, a left contents sidebar on desktop, and the reading pane on the right.
- Generate the contents list from the 16 numbered main sections only, plus the page title where appropriate. Do not fill the default sidebar with every subsection.
- Keep search, anchor navigation, active section highlighting, desktop sidebar scrolling, and the collapsed mobile contents list working.
- Numbered section headings use a two-column grid. The number and title must be explicit children, `.porichoy-section-number` and `.porichoy-section-title`; never put a bare heading text node into the grid, since it can wrap in the narrow number column.
- Unnumbered headings must use a full-width style and must not inherit the number grid.
- The Porichoy page may include a responsive hero illustration just below its generated page title; keep it centered, contained to the reading column, and modest in height on phones. Keep image assets inside `assets/images/` and provide meaningful Bengali alt text.
- Render all Markdown tables with headers and a contained horizontal scroller on narrow screens. Do not truncate cell contents.

## Scripture and quotations

- Preserve verse line breaks and the citation and explanation in their original positions.
- Use the site's restrained blue scripture block: pale blue-green background, blue left rule, blue text, and comfortable line spacing.
- Do not show a large decorative quotation mark. The verse must not display Markdown `**` markers; multiline emphasis must render correctly while preserving the source.

## Mermaid diagrams

- Render every Mermaid flowchart as a visual diagram; never expose Mermaid source code as ordinary prose.
- Preserve each node's text, every edge and direction, and all edge labels exactly. Presentation changes may adjust wrapping, spacing, colors, and layout only.
- Keep node sizes and labels visually consistent. Use rounded cards, subtle shadows and borders, readable Bengali type, and restrained category colors: warm cream/saffron for central figures, sage for acharyas, soft blue for philosophical concepts, muted rose for bhakti/prema, and warm neutral for historical events.
- Keep edge arrows and labels easy to distinguish from nodes.
- Every chart has a **বড় করে দেখুন** control that opens the shared full-screen viewer. The enlarged SVG must keep the same node colors, edges, labels, and typography as the preview. Keep zoom, fit, and close controls working.
- On mobile, keep chart labels readable and allow contained horizontal scrolling for wide diagrams rather than shrinking the whole chart until Bengali text becomes illegible. Keep the full-screen viewer usable on touch screens.
- The homepage and all standalone articles must load Mermaid through the shared `assets/mermaid-diagrams.js` module and shared `assets/mermaid.css`; do not duplicate initialization, node-category styling, or viewer interactions in page templates.
- Render each chart independently. A CDN, parse, or render failure must show an accessible Bengali retry message for that diagram and must not block other diagrams, tabs, search, article navigation, or viewer controls.
- On mobile, keep node and edge labels readable through responsive Mermaid typography and chart spacing. Do not force all labels to a tiny fixed size. Wide previews must scroll inside their own chart container without creating page-wide horizontal overflow.
- In the full-screen viewer, support zoom and fit, pointer/touch dragging to pan, arrow-key panning, keyboard zoom/reset, the close button, Escape, and backdrop close. Keep the entire diagram reachable after zooming.

### Regression workflow

- Run `npm ci`, `npm run build`, `npm run validate`, `npm run test:unit`, and `npm run test:browser` before submitting site changes. The Playwright suite covers all manifest articles and the introduction from 320px phone width through 1440px desktop width, plus a reduced viewport equivalent to browser zoom.
- Mermaid labels should follow the local Bengali font metrics and remain readable; do not force tiny fixed mobile font sizes. Prefer contained chart scrolling for wide diagrams and centered SVGs when they fit. Never cause page-wide horizontal overflow.
- Exercise a wide preview and the full-screen viewer with pointer/touch pan, zoom, fit, keyboard, close button, Escape, and backdrop close. Confirm after zoom that every chart edge is reachable.
- Keep the shared Mermaid renderer, tone styling, and viewer behavior in `assets/mermaid-diagrams.js`, with shared Mermaid layout and viewer styles in `assets/mermaid.css`.
- `articles/manifest.json` is the only article list. Adding an article requires a manifest entry, its supplied Markdown source, and any intended image assets; then build and validate. Do not create placeholder links.
- The pull-request quality workflow runs the same build, validation, and browser regression checks. Keep generated output in sync with the sources and avoid editing supplied Markdown for presentation fixes.
- Publication checklist for each new article: read this guide; preserve supplied Markdown; add only its manifest entry, source, and intended assets; reuse shared components; build; validate; run unit and browser tests; inspect representative desktop and mobile screenshots; exercise Mermaid and the viewer; verify source preservation and generated output; run `git diff --check`; report results and unresolved issues. Do not consider an article ready just because it builds.

## Tottodorshon standalone articles

- Build the Tottodorshon tab introduction from `tattadorshon_tab_intro.md` without rewriting its Bengali text. Keep its heading, divider, text, closing statement, and supplied portrait together inside one rounded responsive card. Use the existing `life-philosophy` components and preserve the portrait's aspect ratio; stack copy and image on mobile.
- Keep the library label, heading, search field, and series title from the approved page brief. Render cards only for supplied/published articles; the series has 12 planned parts, but do not create placeholder cards or broken links for unpublished parts. Search should filter available cards by title, subject, and metadata.
- `articles/manifest.json` is the single source of truth for article source files, stable routes, Bengali part labels, and optional local assets. `build.js` and `validate.js` must both consume this manifest; do not maintain parallel article arrays. To add an article, add one manifest entry, its supplied Markdown source, and any intended image assets. Preserve every supplied article exactly. Each generated article gets its own standalone page, contents navigation, library link, and the shared Mermaid viewer. Validation must verify every manifest source, asset, route, library link, and diagram.
- Follow the reference standalone article pattern from the Shreemad Bhagavatam site: sticky top bar with a return link, centered site name and contents link; article title/deck header; then a contents column beside the reading column on desktop.
- Reuse `assets/article.css` and its local Bengali fonts. Keep the article's warm paper, terracotta headings, restrained blue scripture style, and the centered footer verse.
- On mobile, move the contents navigation above the article and make it collapsible. Keep headings and tables within the viewport; allow contained table scrolling when needed.
- Give every article heading a stable, unique anchor. Numbered contents links must have explicit `.toc-number` and `.toc-title` spans so the title never falls into a narrow number column.
- Preserve Markdown paragraphs, lists, quotations, and tables as distinct structures. Do not turn ordinary prose into cards.

## Desktop and mobile

- The site must work on desktop and mobile. Check both whenever a change affects layout or interactive controls.
- For responsive work, inspect a desktop width and phone widths around 360px and 390px. Look for horizontal page overflow, clipped Bengali text, oversized diagram nodes, inaccessible controls, and broken sticky/collapsible contents navigation.
- Diagram cards may scroll horizontally inside their own boundary; the page itself should not acquire horizontal overflow.
- Keep keyboard focus visible and controls labeled. Dialogs must close through their close button and backdrop; zoom controls must remain usable by touch.

## Workflow

1. Inspect the relevant source, builder, stylesheet, and current generated markup before editing.
2. Make targeted presentation or integration changes and preserve the Markdown content.
3. Rebuild with `node build.js` and run `node validate.js` for builder/content changes.
4. Review generated output at desktop width and around 360px and 390px when responsive layout or viewer behavior changes. Exercise wide-chart scrolling and viewer zoom, panning, fit, keyboard controls, and close behavior; check that Bengali labels are legible and the page itself does not overflow horizontally.
5. Check `git diff` and staged files so only intended site files are included.
