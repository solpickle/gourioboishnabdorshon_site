const fs = require('node:fs');
const articlePath = 'articles/sambandha-abhidheya-prayojana.html';
const required = ['index.html', articlePath, 'assets/site.css', 'assets/article.css', 'tattadorshon_tab_intro.md', 'porbo1_krishna_to_mahaprabhu.md', 'assets/images/restored-portrait-sri-chaitanya-mahaprabhu.png'];
for (const file of required) if (!fs.existsSync(file)) throw new Error(`Missing generated file: ${file}`);
const home = fs.readFileSync('index.html', 'utf8');
const article = fs.readFileSync(articlePath, 'utf8');
const introduction = fs.readFileSync('00_porichiti.md', 'utf8');
const articleSource = fs.readFileSync('porbo1_krishna_to_mahaprabhu.md', 'utf8');
const articleTitle = articleSource.match(/^#\s+(.+)$/m)?.[1];
for (const [file, html] of [['index.html', home], [articlePath, article]]) {
  if (!html.includes('<html lang="bn">')) throw new Error(`Missing Bengali document language: ${file}`);
}
for (const text of ['পরিচিতি', 'তত্ত্বদর্শন', 'গৌড়ীয় বৈষ্ণব দর্শন — শ্রীগৌরাঙ্গের প্রেমধর্মের শিকড়ের সন্ধানে']) {
  if (!home.includes(text)) throw new Error(`Home page is missing expected content: ${text}`);
}
if (!home.includes('articles/sambandha-abhidheya-prayojana.html')) throw new Error('The first Tattva article link is missing.');
if (!articleTitle || !article.includes(articleTitle)) throw new Error('The generated article title is missing.');
const articleDiagrams = [...articleSource.matchAll(/^```mermaid\s*$/gm)].length;
if ((article.match(/<pre class="mermaid">/g) || []).length !== articleDiagrams) throw new Error('A supplied article Mermaid diagram was not rendered.');
if (article.includes('```mermaid')) throw new Error('Raw article Mermaid fences are visible.');
if ((article.match(/<button[^>]*data-open-flowchart/g) || []).length !== articleDiagrams) throw new Error('An article Mermaid diagram is missing its viewer control.');
if (!article.includes('id="flowchart-viewer"') || !article.includes('mermaid.esm.min.mjs')) throw new Error('The standalone article Mermaid renderer or viewer is missing.');
const mainSections = [...introduction.matchAll(/^##\s+[০-৯]+\./gm)].length;
const diagrams = [...introduction.matchAll(/^```mermaid\s*$/gm)].length;
if (mainSections !== 16) throw new Error(`Expected 16 main sections, found ${mainSections}.`);
if ((home.match(/<pre class="mermaid">/g) || []).length !== diagrams) throw new Error('A Mermaid diagram was not rendered into a diagram container.');
if ((home.match(/class="porichoy-section-title"/g) || []).length !== 16 || home.includes('class="porichoy-section-title"></span>')) throw new Error('A numbered section heading is missing its title column.');
if (home.includes('```mermaid')) throw new Error('Raw Mermaid fences are visible in the generated page.');
if ((home.match(/<button[^>]*data-open-flowchart/g) || []).length !== diagrams) throw new Error('A Mermaid diagram is missing its interactive viewer control.');
if (!home.includes('id="flowchart-viewer"') || !home.includes('data-zoom-in')) throw new Error('The interactive flowchart viewer is incomplete.');
console.log('Generated site is complete.');
