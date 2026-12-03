# গৌড়ীয় বৈষ্ণব দর্শন

গৌড়ীয় বৈষ্ণব দর্শন নিয়ে বাংলা পাঠসঙ্গী। সাইটটিতে **পরিচিতি** এবং **তত্ত্বদর্শন**—দুটি tab আছে। তত্ত্বদর্শনের প্রতিটি পাঠ স্বতন্ত্র article page-এ খোলে।

## Build

Node.js 18+ দিয়ে repository directory থেকে চালান:

```powershell
node build.js
```

Builder source হিসেবে `00_porichiti.md` এবং `porbo1_sombondho_proyojon.md` পড়ে `index.html` ও `articles/sambandha-abhidheya-prayojana.html` তৈরি করে। Markdown source-ও repository-তে রাখা হয়েছে।

## Publish

`main` branch-এ push হলে GitHub Actions static validation চালিয়ে GitHub Pages-এ সাইট deploy করবে। Repository Settings → Pages-এ GitHub Actions source নির্বাচন করুন।
