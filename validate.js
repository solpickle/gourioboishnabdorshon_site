const fs = require('node:fs');
const required = ['index.html', 'articles/sambandha-abhidheya-prayojana.html', 'assets/site.css'];
for (const file of required) if (!fs.existsSync(file)) throw new Error(`Missing generated file: ${file}`);
const home = fs.readFileSync('index.html', 'utf8');
const article = fs.readFileSync(required[1], 'utf8');
for (const [file, html] of [['index.html', home], [required[1], article]]) {
  if (!html.includes('<html lang="bn">')) throw new Error(`Missing Bengali document language: ${file}`);
}
for (const text of ['পরিচিতি', 'তত্ত্বদর্শন', 'প্রেমের সম্পর্কে ভগবানের পরিচয়']) {
  if (!home.includes(text)) throw new Error(`Home page is missing expected content: ${text}`);
}
if (!home.includes('articles/sambandha-abhidheya-prayojana.html')) throw new Error('The first Tattva article link is missing.');
if (!article.includes('সম্বন্ধ, অভিধেয় ও প্রয়োজন')) throw new Error('The generated article title is missing.');
console.log('Generated site is complete.');
