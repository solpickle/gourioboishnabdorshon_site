# গৌড়ীয় বৈষ্ণব দর্শন

গৌড়ীয় বৈষ্ণব দর্শন নিয়ে বাংলা পাঠসঙ্গী। সাইটটিতে **পরিচিতি** এবং **তত্ত্বদর্শন**—দুটি tab আছে। তত্ত্বদর্শনের প্রতিটি পাঠ স্বতন্ত্র article page-এ খোলে।

## Build

Node.js 18+ দিয়ে repository directory থেকে চালান:

```powershell
node build.js
```

Builder `00_porichiti.md`, `tattadorshon_tab_intro.md`, এবং `porbo1_krishna_to_mahaprabhu.md` থেকে `index.html` ও `articles/sambandha-abhidheya-prayojana.html` তৈরি করে। Mermaid flowcharts main page ও standalone article—দুই জায়গাতেই responsive styling এবং zoom viewer-সহ render হয়। Markdown source-ও repository-তে রাখা হয়েছে।

## Publish

`main` branch-এ push হলে GitHub Actions static validation চালিয়ে GitHub Pages-এ সাইট deploy করবে। Repository Settings → Pages-এ GitHub Actions source নির্বাচন করুন।
