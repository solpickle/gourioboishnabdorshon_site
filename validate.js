const fs = require('node:fs');
const articles = [
  { path: 'articles/sambandha-abhidheya-prayojana.html', source: 'porbo1_krishna_to_mahaprabhu.md' },
  { path: 'articles/porbo-2-mohaprabhu.html', source: 'porbo_2_mohaprabhu.md' },
  { path: 'articles/porbo-3-ponchototto.html', source: 'porbo_3_ponchototto.md' }
];
const required = ['index.html', 'assets/site.css', 'assets/article.css', 'tattadorshon_tab_intro.md', 'assets/images/restored-portrait-sri-chaitanya-mahaprabhu.png', ...articles.flatMap(article => [article.path, article.source])];
for (const file of required) if (!fs.existsSync(file)) throw new Error(`Missing generated file: ${file}`);
const home = fs.readFileSync('index.html', 'utf8');
const introduction = fs.readFileSync('00_porichiti.md', 'utf8');
for (const [file, html] of [['index.html', home], ...articles.map(article => [article.path, fs.readFileSync(article.path, 'utf8')])]) {
  if (!html.includes('<html lang="bn">')) throw new Error(`Missing Bengali document language: ${file}`);
}
for (const text of ['পরিচিতি', 'তত্ত্বদর্শন', 'গৌড়ীয় বৈষ্ণব দর্শন — শ্রীগৌরাঙ্গের প্রেমধর্মের শিকড়ের সন্ধানে']) {
  if (!home.includes(text)) throw new Error(`Home page is missing expected content: ${text}`);
}
for (const article of articles) {
  const html = fs.readFileSync(article.path, 'utf8');
  const source = fs.readFileSync(article.source, 'utf8');
  const title = source.match(/^#\s+(.+)$/m)?.[1];
  const diagramCount = [...source.matchAll(/^```mermaid\s*$/gm)].length;
  if (!title || !html.includes(title)) throw new Error(`Generated title is missing: ${article.path}`);
  if (!home.includes(article.path)) throw new Error(`The library link is missing: ${article.path}`);
  if ((html.match(/<pre class="mermaid">/g) || []).length !== diagramCount) throw new Error(`A supplied Mermaid diagram was not rendered: ${article.path}`);
  if (html.includes('```mermaid')) throw new Error(`Raw Mermaid fences are visible: ${article.path}`);
  if ((html.match(/<button[^>]*data-open-flowchart/g) || []).length !== diagramCount) throw new Error(`An article diagram is missing its viewer control: ${article.path}`);
  if (!html.includes('id="flowchart-viewer"') || !html.includes('mermaid.esm.min.mjs')) throw new Error(`The article Mermaid renderer or viewer is missing: ${article.path}`);
}
const mainSections = [...introduction.matchAll(/^##\s+[০-৯]+\./gm)].length;
const diagrams = [...introduction.matchAll(/^```mermaid\s*$/gm)].length;
if (mainSections !== 16) throw new Error(`Expected 16 main sections, found ${mainSections}.`);
if ((home.match(/<pre class="mermaid">/g) || []).length !== diagrams) throw new Error('A Mermaid diagram was not rendered into a diagram container.');
if ((home.match(/class="porichoy-section-title"/g) || []).length !== 16 || home.includes('class="porichoy-section-title"></span>')) throw new Error('A numbered section heading is missing its title column.');
if (home.includes('```mermaid')) throw new Error('Raw Mermaid fences are visible in the generated page.');
if ((home.match(/<button[^>]*data-open-flowchart/g) || []).length !== diagrams) throw new Error('A Mermaid diagram is missing its interactive viewer control.');
if (!home.includes('id="flowchart-viewer"') || !home.includes('data-zoom-in')) throw new Error('The interactive flowchart viewer is incomplete.');
console.log('Generated site is complete.');
