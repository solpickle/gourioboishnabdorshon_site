# গৌড়ীয় বৈষ্ণব দর্শন

গৌড়ীয় বৈষ্ণব দর্শন নিয়ে বাংলা পাঠসঙ্গী। সাইটটিতে **পরিচিতি** এবং **তত্ত্বদর্শন**—দুটি tab আছে। তত্ত্বদর্শনের প্রতিটি পাঠ স্বতন্ত্র article page-এ খোলে।

## Build

Node.js 18+ দিয়ে repository directory থেকে চালান:

```powershell
node build.js
```

Builder `00_porichiti.md`, `tattadorshon_tab_intro.md`, এবং `articles/manifest.json`-এ থাকা Markdown sources থেকে `index.html` ও standalone article pages তৈরি করে। Article manifest-ই build ও validation—দুই জায়গার একমাত্র article তালিকা।

### Add the next Tottodorshon article

1. Add the supplied Bengali Markdown source at the repository root without changing its content.
2. Add one object to `articles/manifest.json` with `source`, a unique stable `path` under `articles/`, its Bengali `part` label, and any intended local image paths in `assets`.
3. Add those image files at the paths listed in `assets` (if any). The validator checks that each listed asset exists.
4. Run `node build.js` and `node validate.js`. The builder creates the article page, table-of-contents navigation, and Tottodorshon library card from that manifest entry.

All generated Mermaid charts use the shared `assets/mermaid-diagrams.js` and `assets/mermaid.css` for rendering, node styling, mobile preview scrolling, failure recovery, and the accessible zoom/pan viewer.

## Publish

`main` branch-এ push হলে GitHub Actions static validation চালিয়ে GitHub Pages-এ সাইট deploy করবে। Repository Settings → Pages-এ GitHub Actions source নির্বাচন করুন।
