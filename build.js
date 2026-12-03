const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const out = (file, value) => { const target = path.join(root, file); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, value, 'utf8'); };
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n').trim();
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(text) {
  return escapeHtml(text)
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([\s\S]+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

function renderMarkdown(markdown) {
  const lines = markdown.split('\n');
  const html = [];
  let paragraph = [], list = '', quote = [], table = [];
  const flushParagraph = () => { if (paragraph.length) { html.push(`<p>${paragraph.map(inline).join('<br>')}</p>`); paragraph = []; } };
  const flushList = () => { if (list) { html.push(`</${list}>`); list = ''; } };
  const flushQuote = () => { if (quote.length) { html.push(`<blockquote>${inline(quote.join('\n')).replace(/\n/g, '<br>')}</blockquote>`); quote = []; } };
  const flushTable = () => {
    if (!table.length) return;
    const rows = table.filter(row => !/^\|?\s*:?-{3,}/.test(row));
    const cells = row => row.replace(/^\||\|$/g, '').split('|').map(x => x.trim());
    const head = cells(rows[0] || '');
    html.push('<div class="table-scroll"><table><thead><tr>' + head.map(x => `<th>${inline(x)}</th>`).join('') + '</tr></thead><tbody>' + rows.slice(1).map(row => '<tr>' + cells(row).map(x => `<td>${inline(x)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>');
    table = [];
  };
  for (const line of lines) {
    if (/^\s*\|/.test(line)) { flushParagraph(); flushList(); flushQuote(); table.push(line); continue; }
    flushTable();
    const h = line.match(/^(#{1,6})\s+(.+)$/);
    if (h) { flushParagraph(); flushList(); flushQuote(); html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    if (/^\s*---+\s*$/.test(line)) { flushParagraph(); flushList(); flushQuote(); html.push('<hr>'); continue; }
    const q = line.match(/^>\s?(.*)$/);
    if (q) { flushParagraph(); flushList(); quote.push(q[1].replace(/\s{2,}$/g, '')); continue; }
    const li = line.match(/^\s*([-*]|\d+\.)\s+(.+)$/);
    if (li) { flushParagraph(); flushQuote(); const type = /^\d/.test(li[1]) ? 'ol' : 'ul'; if (list && list !== type) flushList(); if (!list) { list = type; html.push(`<${list}>`); } html.push(`<li>${inline(li[2])}</li>`); continue; }
    if (!line.trim()) { flushParagraph(); flushList(); flushQuote(); continue; }
    flushList(); flushQuote(); paragraph.push(line.trim());
  }
  flushTable(); flushParagraph(); flushList(); flushQuote();
  return html.join('\n');
}

const introduction = read('00_porichiti.md');
const firstBlog = read('porbo1_sombondho_proyojon.md');
const title = firstBlog.match(/^#\s+(.+)$/m)?.[1] || 'প্রথম পর্ব';
const subtitle = firstBlog.match(/^##\s+(.+)$/m)?.[1] || 'গৌড়ীয় বৈষ্ণব দর্শন';
const introTitle = introduction.match(/^#\s+(.+)$/m)?.[1] || 'গৌড়ীয় বৈষ্ণব দর্শন';
const introBody = introduction.replace(/^#\s+.+\n*/, '');
const blogBody = firstBlog.replace(/^#\s+.+\n*/, '').replace(/^##\s+.+\n*/, '');
function prepare(markdown, prefix, headingOffset = 0, porichoy = false) {
  const nav=[]; let count=0;
  let html=renderMarkdown(markdown).replace(/<h([1-4])>(.*?)<\/h\1>/g,(_,level,text)=>{
    const shifted=Math.min(6,Number(level)+headingOffset);
    const id=prefix+'-'+(++count); nav.push({id,title:text});
    const chapter=porichoy&&shifted===3&&/^([০-৯]+)[.।]/.test(text);
    const cls=porichoy?(chapter?' class="porichoy-chapter-heading"':shifted===3?' class="porichoy-plain-heading"':shifted===4?' class="porichoy-subheading"':''):'';
    return `<h${shifted} id="${id}"${cls}>${text}</h${shifted}>`;
  });
  if(porichoy) html=html.replace(/<blockquote>/g,'<blockquote class="porichoy-scripture-quote">');
  return {html,nav};
}
function sidebar(nav){
  const links=nav.map(n=>`<a href="${n.href||'#'+n.id}">${n.title}</a>`).join('');
  const search='<input class="search" type="search" aria-label="এই বিভাগে খুঁজুন" placeholder="এই বিভাগে খুঁজুন…">';
  return `<aside class="side" aria-label="এই বিভাগের সূচি"><div class="desktop-toc"><div class="side-title">এই বিভাগের সূচি</div>${search}${links}</div><details class="mobile-toc"><summary>এই বিভাগের সূচি</summary><div class="mobile-toc-links">${search}${links}</div></details></aside>`;
}
function page(id,label,content,active){return `<section class="page ${active?'active':''}" id="${id}" role="tabpanel" aria-labelledby="tab-${id}" ${active?'':'hidden'}>${sidebar(content.nav)}<main class="main-content" tabindex="-1"><article class="content ${id==='porichiti'?'porichoy-content':''}">${content.html}</article></main></section>`;}
const scripts=`<script>
const tabs=[...document.querySelectorAll('button[data-tab]')];
function select(id){tabs.forEach(t=>{const active=t.dataset.tab===id;t.classList.toggle('active',active);t.setAttribute('aria-selected',active);t.tabIndex=active?0:-1;const p=document.getElementById(t.dataset.tab);p.hidden=!active;p.classList.toggle('active',active);});}
tabs.forEach((t,i)=>{t.addEventListener('click',()=>{select(t.dataset.tab);history.replaceState(null,'','#'+t.dataset.tab)});t.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[n].click();tabs[n].focus();}})});
function hash(){if(tabs.some(t=>t.dataset.tab===location.hash.slice(1)))select(location.hash.slice(1));}hash();addEventListener('hashchange',hash);
document.querySelectorAll('.search').forEach(input=>input.addEventListener('input',()=>input.parentElement.querySelectorAll('a').forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(input.value.toLowerCase()))));
document.querySelectorAll('.side a').forEach(a=>a.addEventListener('click',()=>{a.closest('.side').querySelectorAll('a').forEach(l=>l.classList.remove('active'));a.classList.add('active');}));
</script>`;
function documentHtml(body,article=false){const base=article?'../':'';return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${article?escapeHtml(title)+' · ':''}${escapeHtml(introTitle)}</title><link rel="stylesheet" href="${base}assets/site.css?v=3"></head><body><header class="hero"><div class="eyebrow">শ্রবণ • কীর্তন • স্মরণ • ভক্তি</div><h1>${inline(introTitle)}</h1></header>${body}<footer class="site-footer-verse">তৃণাদপি সুনীচেন তরোরপি সহিষ্ণুনা।<br>অমানিনা মানদেন কীর্তনীয়ঃ সদা হরিঃ॥</footer>${scripts}</body></html>`;}
const intro=prepare(introBody,'intro',1,true);
const introDisplayTitle='গৌড়ীয় বৈষ্ণব দর্শনের পরিচয়';
intro.html=`<h2 id="porichoy-title">${inline(introDisplayTitle)}</h2>${intro.html}`;
intro.nav.unshift({id:'porichoy-title',title:inline(introDisplayTitle)});
const article=prepare(blogBody,'article');
const articlePath='articles/sambandha-abhidheya-prayojana.html';
const library={nav:[{href:articlePath,title:inline(title)}],html:`<section class="detailed-lessons"><div class="section-rule"><span>পাঠাগার</span></div><h3>তত্ত্বদর্শনের পাঠ</h3><div class="lesson-list"><article class="lesson-entry"><a class="lesson-open article-link" href="${articlePath}"><span class="lesson-mark" aria-hidden="true">◆</span><span class="lesson-card-body"><span class="lesson-card-kicker">ধারাবাহিক পাঠ · প্রথম পর্ব</span><strong class="lesson-card-title">${inline(title)}</strong><span class="lesson-card-teaching">${inline(subtitle)}</span></span><span class="lesson-card-arrow">পড়ুন →</span></a></article></div></section>`};
out('index.html',documentHtml(`<nav class="tabs" role="tablist" aria-label="প্রধান বিভাগ"><button class="tab active" id="tab-porichiti" role="tab" aria-selected="true" aria-controls="porichiti" data-tab="porichiti">পরিচিতি</button><button class="tab" id="tab-tottodorshon" role="tab" aria-selected="false" aria-controls="tottodorshon" data-tab="tottodorshon" tabindex="-1">তত্ত্বদর্শন</button></nav>${page('porichiti','পরিচিতি',intro,true)}${page('tottodorshon','তত্ত্বদর্শন',library,false)}`));
out(articlePath,documentHtml(`<nav class="tabs" aria-label="প্রধান বিভাগ"><a class="tab" href="../index.html">পরিচিতি</a><a class="tab active" href="../index.html#tottodorshon">তত্ত্বদর্শন</a></nav><section class="page active">${sidebar(article.nav)}<main class="main-content"><article class="content"><h2>${inline(title)}</h2><p class="article-deck">${inline(subtitle)}</p>${article.html}<p><a href="../index.html#tottodorshon">← তত্ত্বদর্শনের পাঠ</a></p></article></main></section>`,true));
