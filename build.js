const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const out = (file, value) => { const target = path.join(root, file); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, value, 'utf8'); };
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n').trim();
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

function renderMarkdown(markdown) {
  const lines = markdown.split('\n');
  const html = [];
  let paragraph = [], list = '', quote = [], table = [];
  const flushParagraph = () => { if (paragraph.length) { html.push(`<p>${paragraph.map(inline).join('<br>')}</p>`); paragraph = []; } };
  const flushList = () => { if (list) { html.push(`</${list}>`); list = ''; } };
  const flushQuote = () => { if (quote.length) { html.push(`<blockquote>${quote.map(x => `<p>${inline(x)}</p>`).join('')}</blockquote>`); quote = []; } };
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
const shell = (pageTitle, body, active = 'porichiti', css = 'assets/site.css') => `<!doctype html>
<html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f8f6f1"><meta name="description" content="গৌড়ীয় বৈষ্ণব দর্শনের পরিচয় ও তত্ত্ব নিয়ে বাংলা পাঠ।"><title>${escapeHtml(pageTitle)} · গৌড়ীয় বৈষ্ণব দর্শন</title><link rel="stylesheet" href="${css}"></head>
<body><header class="site-header"><a class="brand" href="${css.startsWith('../') ? '../index.html' : 'index.html'}"><span class="brand-mark">গৌ</span><span>গৌড়ীয় বৈষ্ণব দর্শন<small>একটি বাংলা পাঠসঙ্গী</small></span></a><nav aria-label="প্রধান নেভিগেশন"><a class="${active === 'porichiti' ? 'active' : ''}" href="${css.startsWith('../') ? '../index.html' : 'index.html'}">পরিচিতি</a><a class="${active === 'tattva' ? 'active' : ''}" href="${css.startsWith('../') ? '../index.html#tottodorshon' : 'index.html#tottodorshon'}">তত্ত্বদর্শন</a></nav></header>
<main>${body}</main><footer>গৌড়ীয় বৈষ্ণব দর্শন <span>·</span> অধ্যয়ন, অনুধ্যান ও পাঠ</footer></body></html>`;

out('index.html', shell(introTitle, `<section class="hero"><p class="eyebrow">প্রেম · ভক্তি · তত্ত্ব</p><h1>${inline(introTitle)}</h1><p class="hero-copy">শ্রীকৃষ্ণ, শ্রীরাধা ও প্রেমভক্তিকে কেন্দ্র করে গড়ে ওঠা গৌড়ীয় বৈষ্ণব দর্শনের একটি সহজ বাংলা পাঠসঙ্গী।</p><div class="hero-rule"></div></section>
<div class="tabs" role="tablist" aria-label="বিষয় নির্বাচন"><button class="tab active" role="tab" aria-selected="true" aria-controls="porichiti-panel" id="porichiti-tab">পরিচিতি</button><button class="tab" role="tab" aria-selected="false" aria-controls="tottodorshon-panel" id="tottodorshon-tab">তত্ত্বদর্শন</button></div>
<section class="tab-panel reading" id="porichiti-panel" role="tabpanel" aria-labelledby="porichiti-tab">${renderMarkdown(introBody)}</section>
<section class="tab-panel library" id="tottodorshon-panel" role="tabpanel" aria-labelledby="tottodorshon-tab" hidden><p class="eyebrow">তত্ত্বদর্শন · পাঠমালা</p><h2>মূল তত্ত্বের পাঠ</h2><p class="library-intro">গৌড়ীয় বৈষ্ণব দর্শনের মূল ধারণাগুলি নিয়ে ধারাবাহিক স্বতন্ত্র পাঠ।</p><a class="article-card" href="articles/sambandha-abhidheya-prayojana.html"><span class="article-index">প্রথম পর্ব</span><span><strong>${inline(title)}</strong><small>${inline(subtitle)}</small></span><span class="arrow" aria-hidden="true">↗</span></a></section>
<script>const tabs=[...document.querySelectorAll('.tab')];tabs.forEach(tab=>tab.addEventListener('click',()=>{tabs.forEach(t=>{const on=t===tab;t.classList.toggle('active',on);t.setAttribute('aria-selected',String(on));document.getElementById(t.getAttribute('aria-controls')).hidden=!on;});history.replaceState(null,'',tab.id==='tottodorshon-tab'?'#tottodorshon':'#porichiti')}));if(location.hash==='#tottodorshon'){document.getElementById('tottodorshon-tab').click()}</script>`));
out('articles/sambandha-abhidheya-prayojana.html', shell(title, `<a class="back-link" href="../index.html#tottodorshon">← তত্ত্বদর্শনে ফিরুন</a><article class="reading article"><header class="article-header"><p class="eyebrow">তত্ত্বদর্শন · প্রথম পর্ব</p><h1>${inline(title)}</h1><p class="article-deck">${inline(subtitle)}</p></header>${renderMarkdown(blogBody)}</article><a class="back-link bottom-back" href="../index.html#tottodorshon">← সব তত্ত্বের পাঠ</a>`, 'tattva', '../assets/site.css'));
