const fs = require('node:fs');
const required = ['index.html', 'articles/sambandha-abhidheya-prayojana.html', 'assets/site.css'];
for (const file of required) if (!fs.existsSync(file)) throw new Error(`Missing generated file: ${file}`);
const home = fs.readFileSync('index.html', 'utf8');
const article = fs.readFileSync(required[1], 'utf8');
const introduction = fs.readFileSync('00_porichiti.md', 'utf8');
for (const [file, html] of [['index.html', home], [required[1], article]]) {
  if (!html.includes('<html lang="bn">')) throw new Error(`Missing Bengali document language: ${file}`);
}
for (const text of ['পরিচিতি', 'তত্ত্বদর্শন', 'গৌড়ীয় বৈষ্ণব দর্শন — শ্রীগৌরাঙ্গের প্রেমধর্মের শিকড়ের সন্ধানে']) {
  if (!home.includes(text)) throw new Error(`Home page is missing expected content: ${text}`);
}
if (!home.includes('articles/sambandha-abhidheya-prayojana.html')) throw new Error('The first Tattva article link is missing.');
if (!article.includes('সম্বন্ধ, অভিধেয় ও প্রয়োজন')) throw new Error('The generated article title is missing.');
const mainSections = [...introduction.matchAll(/^##\s+[০-৯]+\./gm)].length;
const diagrams = [...introduction.matchAll(/^```mermaid\s*$/gm)].length;
if (mainSections !== 16) throw new Error(`Expected 16 main sections, found ${mainSections}.`);
if ((home.match(/<pre class="mermaid">/g) || []).length !== diagrams) throw new Error('A Mermaid diagram was not rendered into a diagram container.');
if ((home.match(/class="porichoy-section-title"/g) || []).length !== 16 || home.includes('class="porichoy-section-title"></span>')) throw new Error('A numbered section heading is missing its title column.');
if (home.includes('```mermaid')) throw new Error('Raw Mermaid fences are visible in the generated page.');
if ((home.match(/<button[^>]*data-open-flowchart/g) || []).length !== diagrams) throw new Error('A Mermaid diagram is missing its interactive viewer control.');
if (!home.includes('id="flowchart-viewer"') || !home.includes('data-zoom-in')) throw new Error('The interactive flowchart viewer is incomplete.');
console.log('Generated site is complete.');
