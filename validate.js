const fs = require('node:fs');
const articles = JSON.parse(fs.readFileSync('articles/manifest.json', 'utf8'));
const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
if (!Array.isArray(articles) || articles.length === 0) throw new Error('Article manifest must contain at least one article.');
const routeSet = new Set();
const sourceSet = new Set();
for (const article of articles) {
  if (!article.source || !article.path || !article.part || !Array.isArray(article.assets || [])) throw new Error('Invalid article manifest entry.');
  if (!article.source.endsWith('.md') || !article.path.startsWith('articles/') || !article.path.endsWith('.html') || article.path.includes('..')) throw new Error(`Invalid source or route in article manifest: ${article.path}`);
  if (routeSet.has(article.path) || sourceSet.has(article.source)) throw new Error(`Duplicate article route or source: ${article.path}`);
  routeSet.add(article.path);
  sourceSet.add(article.source);
}
const required = ['index.html', 'assets/site.css', 'assets/article.css', 'assets/mermaid.css', 'assets/mermaid-diagrams.js', 'assets/article-navigation.js', 'articles/manifest.json', 'tattadorshon_tab_intro.md', 'assets/images/restored-portrait-sri-chaitanya-mahaprabhu.png', ...articles.flatMap(article => [article.path, article.source, ...(article.assets || [])])];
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
  const source = fs.readFileSync(article.source, 'utf8').replace(/\r\n/g, '\n');
  const title = source.match(/^#\s+(.+)$/m)?.[1];
  const diagramBlocks = [...source.matchAll(/^```mermaid\s*\r?\n([\s\S]*?)^```/gm)].map(match => match[1]);
  const diagramCount = diagramBlocks.length;
  if (!title || !html.includes(title)) throw new Error(`Generated title is missing: ${article.path}`);
  if (!home.includes(article.path)) throw new Error(`The library link is missing: ${article.path}`);
  if ((html.match(/<pre class="mermaid">/g) || []).length !== diagramCount) throw new Error(`A supplied Mermaid diagram was not rendered: ${article.path}`);
  for (const diagram of diagramBlocks) {
    if (!html.includes(`<pre class="mermaid">${escapeHtml(diagram.replace(/\n$/, ''))}</pre>`)) throw new Error(`Mermaid source was changed or omitted: ${article.path}`);
  }
  if (html.includes('```mermaid')) throw new Error(`Raw Mermaid fences are visible: ${article.path}`);
  if ((html.match(/<button[^>]*data-open-flowchart/g) || []).length !== diagramCount) throw new Error(`An article diagram is missing its viewer control: ${article.path}`);
  if (!html.includes('id="flowchart-viewer"') || !html.includes('assets/mermaid-diagrams.js')) throw new Error(`The shared article Mermaid renderer or viewer is missing: ${article.path}`);
  if (!html.includes('assets/article-navigation.js')) throw new Error(`Article navigation behavior is missing: ${article.path}`);
  if (!home.includes(`href="${article.path}"`) || !home.includes(article.part)) throw new Error(`The manifest route or part label is missing from the generated library: ${article.path}`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate generated element ID: ${article.path}`);
  const tocTargets = [...html.matchAll(/<a[^>]*href="#([^"]+)"/g)].map(match => match[1]);
  for (const target of tocTargets) if (!ids.includes(target)) throw new Error(`Article contents link points to a missing heading: ${article.path}#${target}`);
}
const renderedArticles = articles.map(article => fs.readFileSync(article.path, 'utf8')).join('\n');
if (!/<em>[^<]+<\/em>/.test(renderedArticles)) throw new Error('Inline emphasis is missing from generated articles.');
if (!/<blockquote>[\s\S]*?<\/blockquote>/.test(renderedArticles)) throw new Error('Scripture blockquotes are missing from generated articles.');
if (!/<div class="table-scroll"><table>/.test(renderedArticles)) throw new Error('Scrollable tables are missing from generated articles.');
if (!/<(?:ul|ol)>[\s\S]*?<li>/.test(renderedArticles)) throw new Error('Markdown lists are missing from generated articles.');
const prayerArticle = articles.find(article => article.source === 'porbo_4_ramanondo.md');
if (prayerArticle) {
  const source = fs.readFileSync(prayerArticle.source, 'utf8').replace(/\r\n/g, '\n');
  const finalPrayer = [...source.matchAll(/\*\*([\s\S]*?)\*\*/g)].at(-1);
  if (!finalPrayer) throw new Error('The final bold prayer source is missing from Porbo 4.');
  const prayerLines = finalPrayer[1].trim().split('\n').map(line => escapeHtml(line.trim())).join('<br>');
  const expectedPrayer = `<strong>${prayerLines}</strong>`;
  const html = fs.readFileSync(prayerArticle.path, 'utf8');
  if (!html.includes(expectedPrayer)) throw new Error('The final multiline prayer is not rendered as bold text with preserved line breaks.');
  const prayerStart = html.lastIndexOf('<p>', html.indexOf(expectedPrayer));
  const prayerEnd = html.indexOf('</p>', html.indexOf(expectedPrayer)) + 4;
  if (html.slice(prayerStart, prayerEnd).includes('**')) throw new Error('Markdown bold markers are visible around the final prayer.');
}
const mainSections = [...introduction.matchAll(/^##\s+[০-৯]+\./gm)].length;
const diagrams = [...introduction.matchAll(/^```mermaid\s*$/gm)].length;
if (mainSections !== 16) throw new Error(`Expected 16 main sections, found ${mainSections}.`);
if ((home.match(/<pre class="mermaid">/g) || []).length !== diagrams) throw new Error('A Mermaid diagram was not rendered into a diagram container.');
if ((home.match(/class="porichoy-section-title"/g) || []).length !== 16 || home.includes('class="porichoy-section-title"></span>')) throw new Error('A numbered section heading is missing its title column.');
if (home.includes('```mermaid')) throw new Error('Raw Mermaid fences are visible in the generated page.');
if ((home.match(/<button[^>]*data-open-flowchart/g) || []).length !== diagrams) throw new Error('A Mermaid diagram is missing its interactive viewer control.');
if (!home.includes('id="flowchart-viewer"') || !home.includes('data-zoom-in') || !home.includes('assets/mermaid-diagrams.js')) throw new Error('The shared interactive flowchart viewer is incomplete.');
console.log('Generated site is complete.');
