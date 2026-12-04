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
  let paragraph = [], list = '', quote = [], table = [], fence = null, codeLines = [];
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
    if (fence) {
      if (/^\s*```/.test(line)) {
        const code=codeLines.join('\n');
        html.push(fence==='mermaid'?`<figure class="knowledge-diagram"><figcaption>তত্ত্বচিত্র</figcaption><button type="button" class="diagram-expand" data-open-flowchart aria-haspopup="dialog" aria-controls="flowchart-viewer">⛶ বড় করে দেখুন</button><pre class="mermaid">${escapeHtml(code)}</pre></figure>`:`<pre><code>${escapeHtml(code)}</code></pre>`);
        fence=null; codeLines=[];
      } else codeLines.push(line);
      continue;
    }
    const fenceStart=line.match(/^\s*```\s*([\w-]*)\s*$/);
    if(fenceStart){flushParagraph();flushList();flushQuote();flushTable();fence=fenceStart[1]||'code';codeLines=[];continue;}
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
const firstBlog = read('porbo1_krishna_to_mahaprabhu.md');
const introTitle = introduction.match(/^#\s+(.+)$/m)?.[1] || 'গৌড়ীয় বৈষ্ণব দর্শন';
const siteTitle = 'গৌড়ীয় বৈষ্ণব দর্শন';
const introBody = introduction.replace(/^#\s+.+\n*/, '');
function prepare(markdown, prefix, headingOffset = 0, porichoy = false) {
  const nav=[]; let count=0;
  let html=renderMarkdown(markdown).replace(/<h([1-4])>(.*?)<\/h\1>/g,(_,level,text)=>{
    const shifted=Math.min(6,Number(level)+headingOffset);
    const id=prefix+'-'+(++count);
    const plain=text.replace(/<[^>]*>/g,'');
    const chapterMatch=plain.match(/^([০-৯]+)[.।]\s*/);
    const chapter=porichoy&&shifted===3&&Boolean(chapterMatch);
    if(!porichoy||chapter)nav.push({id,title:text});
    const cls=porichoy?(chapter?' class="porichoy-chapter-heading"':shifted===3?' class="porichoy-plain-heading"':shifted===4?' class="porichoy-subheading"':''):'';
    const displayText=chapter?text.replace(/^([০-৯]+)[.।]\s*/,`<span class="porichoy-section-number">${chapterMatch[1]}.</span><span class="porichoy-section-title">`)+'</span>':text;
    return `<h${shifted} id="${id}"${cls}>${displayText}</h${shifted}>`;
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
const tattvaSearch=document.querySelector('#tattva-search');if(tattvaSearch)tattvaSearch.addEventListener('input',()=>{const query=tattvaSearch.value.trim().toLowerCase();document.querySelectorAll('.tattva-library .lesson-entry').forEach(card=>{card.hidden=!card.textContent.toLowerCase().includes(query);});});
document.querySelectorAll('.side a').forEach(a=>a.addEventListener('click',()=>{a.closest('.side').querySelectorAll('a').forEach(l=>l.classList.remove('active'));a.classList.add('active');}));
const sectionObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){document.querySelectorAll('.porichoy-content .porichoy-chapter-heading').forEach(h=>{const link=document.querySelector('.side a[href="#'+h.id+'"]');if(link)link.classList.toggle('active',h===entry.target);});}}),{rootMargin:'-15% 0px -75% 0px'});
document.querySelectorAll('.porichoy-content .porichoy-chapter-heading').forEach(h=>sectionObserver.observe(h));
</script>`;
function documentHtml(body,article=false){const base=article?'../':'';return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${article?escapeHtml(title)+' · ':''}${escapeHtml(siteTitle)}</title><link rel="stylesheet" href="${base}assets/site.css?v=15"></head><body><header class="hero"><div class="eyebrow">শ্রবণ • কীর্তন • স্মরণ • ভক্তি</div><h1>${inline(siteTitle)}</h1></header>${body}<footer class="site-footer-verse">তৃণাদপি সুনীচেন তরোরপি সহিষ্ণুনা।<br>অমানিনা মানদেন কীর্তনীয়ঃ সদা হরিঃ॥</footer><dialog class="flowchart-viewer" id="flowchart-viewer" aria-labelledby="flowchart-title"><div class="flowchart-shell"><header class="flowchart-toolbar"><h2 id="flowchart-title">তত্ত্বচিত্র</h2><div><button type="button" data-zoom-out aria-label="চিত্র ছোট করুন">−</button><button type="button" data-zoom-in aria-label="চিত্র বড় করুন">+</button><button type="button" data-fit>ফিট</button><button type="button" data-close-flowchart>বন্ধ</button></div></header><div class="flowchart-viewport"><div class="flowchart-stage"></div></div></div></dialog>${scripts}<script type="module">import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';const compact=matchMedia('(max-width: 900px)').matches;mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'base',themeVariables:{fontFamily:'Noto Serif Bengali, Nirmala UI, serif',fontSize:compact?'10px':'16px',primaryColor:'#fbf2e8',primaryTextColor:'#282828',primaryBorderColor:'#bd6b40',lineColor:'#8b7662',edgeLabelBackground:'#fcfaf6',clusterBkg:'#fcfaf6',clusterBorder:'#dedbd4'},flowchart:{htmlLabels:true,curve:'basis',nodeSpacing:compact?12:42,rankSpacing:compact?18:56,padding:compact?4:14,wrappingWidth:compact?110:170,useMaxWidth:true}});await mermaid.run();document.querySelectorAll('.knowledge-diagram svg .node').forEach(node=>{const label=node.textContent||'';let tone='warm';if(/মহাপ্রভু|পঞ্চতত্ত্ব|রাধাকৃষ্ণ/.test(label))tone='saffron';else if(/গোস্বামী|আচার্য|পুরী|প্রভু|দেবী|ঠাকুর/.test(label))tone='sage';else if(/ভক্তি|প্রেম|সংকীর্তন|কীর্তন/.test(label))tone='rose';else if(/দর্শন|তত্ত্ব|শক্তি|পরমসত্য|সৃষ্টি/.test(label))tone='blue';else if(/সময়|ঘটনা|যুগ|সাল|শতাব্দী/.test(label))tone='stone';node.setAttribute('data-tone',tone)});const dialog=document.getElementById('flowchart-viewer'),stage=dialog.querySelector('.flowchart-stage'),viewport=dialog.querySelector('.flowchart-viewport');let scale=1;function applyScale(){stage.style.transform='translate(-50%,-50%) scale('+scale+')'}function fit(){const svg=stage.querySelector('svg');if(!svg)return;const box=svg.viewBox.baseVal;if(!box.width||!box.height)return;scale=Math.min((viewport.clientWidth-48)/box.width,(viewport.clientHeight-48)/box.height,1);applyScale()}document.querySelectorAll('[data-open-flowchart]').forEach(button=>button.addEventListener('click',()=>{const svg=button.closest('.knowledge-diagram').querySelector('svg');if(!svg)return;const copy=svg.cloneNode(true),box=svg.viewBox.baseVal;copy.setAttribute('width',box.width);copy.setAttribute('height',box.height);copy.style.maxWidth='none';stage.replaceChildren(copy);scale=1;dialog.showModal();requestAnimationFrame(fit)}));dialog.querySelector('[data-zoom-in]').addEventListener('click',()=>{scale=Math.min(2.5,scale+.15);applyScale()});dialog.querySelector('[data-zoom-out]').addEventListener('click',()=>{scale=Math.max(.5,scale-.15);applyScale()});dialog.querySelector('[data-fit]').addEventListener('click',fit);dialog.querySelector('[data-close-flowchart]').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});</script></body></html>`;}
const intro=prepare(introBody,'intro',1,true);
const introDisplayTitle='গৌড়ীয় বৈষ্ণব দর্শনের পরিচয়';
intro.html=`<h2 id="porichoy-title">${inline(introDisplayTitle)}</h2><figure class="porichoy-hero-image"><img src="assets/images/sri-chaitanya-dancing-jagannatha.png" alt="শ্রীচৈতন্য মহাপ্রভু জগন্নাথদেবের সম্মুখে নৃত্যরত" loading="eager" decoding="async"></figure>${intro.html}`;
intro.nav.unshift({id:'porichoy-title',title:inline(introDisplayTitle)});
const articlePath='articles/sambandha-abhidheya-prayojana.html';
const articleDefinitions=[
  {source:firstBlog,path:articlePath,part:'প্রথম পর্ব',prefix:'article'},
  {source:read('porbo_2_mohaprabhu.md'),path:'articles/porbo-2-mohaprabhu.html',part:'দ্বিতীয় পর্ব',prefix:'article2'},
  {source:read('porbo_3_ponchototto.md'),path:'articles/porbo-3-ponchototto.html',part:'তৃতীয় পর্ব',prefix:'article3'}
];
const articles=articleDefinitions.map(definition=>{
  const articleTitle=definition.source.match(/^#\s+(.+)$/m)?.[1]||'তত্ত্বদর্শন';
  const articleSubtitle=definition.source.match(/^##\s+(.+)$/m)?.[1]||'গৌড়ীয় বৈষ্ণব দর্শন';
  const body=definition.source.replace(/^#\s+.+\n*/,'').replace(/^##\s+.+\n*/,'');
  return {...definition,title:articleTitle,subtitle:articleSubtitle,prepared:prepare(body,definition.prefix,1)};
});
const firstArticle=articles[0];
const title=firstArticle.title;
const subtitle=firstArticle.subtitle;
const lessonCards=articles.map(article=>`<article class="lesson-entry"><a class="lesson-open article-link" href="${article.path}"><span class="lesson-mark" aria-hidden="true">◆</span><span class="lesson-card-body"><span class="lesson-card-kicker">ধারাবাহিক পাঠ · ${article.part}</span><strong class="lesson-card-title">${inline(article.title)}</strong><span class="lesson-card-teaching">${inline(article.subtitle)}</span></span><span class="lesson-card-arrow">পড়ুন →</span></a></article>`).join('');
const library={nav:articles.map(article=>({href:article.path,title:inline(article.title)})),html:`<section class="detailed-lessons"><div class="section-rule"><span>পাঠাগার</span></div><h3>তত্ত্বদর্শনের পাঠ</h3><div class="lesson-list">${lessonCards}</div></section>`};
const tattvaIntroSource=read('tattadorshon_tab_intro.md');
const tattvaIntroParts=tattvaIntroSource.match(/^([^\r\n]+)\r?\n\r?\n#\s+([^\r\n]+)\r?\n\r?\n##\s+([^\r\n]+)\r?\n\r?\n\*([\s\S]+?)\*\r?\n\r?\n([\s\S]+?)\r?\n\r?\n\*\*([\s\S]+?)\*\*$/);
if(!tattvaIntroParts)throw new Error('The supplied Tottodorshon introduction does not match the expected source structure.');
const seriesTitle='গৌড়ীয় বৈষ্ণব দর্শন — মহাপ্রভুর আবির্ভাব থেকে কৃষ্ণপ্রেম';
library.html=`<div class="life-philosophy-page tattva-philosophy-page"><section class="tattva-landing-card"><header class="life-philosophy-header"><p class="life-philosophy-kicker">${inline(tattvaIntroParts[1])}</p><h2>${inline(tattvaIntroParts[2])}</h2><h3>${inline(tattvaIntroParts[3])}</h3><p class="life-philosophy-subtitle">${inline(tattvaIntroParts[4])}</p></header><div class="life-philosophy-intro"><div class="tattva-intro-copy">${renderMarkdown(tattvaIntroParts[5])}<p class="tattva-intro-closing">${inline(tattvaIntroParts[6])}</p></div><figure class="tattva-intro-illustration"><img src="assets/images/restored-portrait-sri-chaitanya-mahaprabhu.png" alt="শ্রীচৈতন্য মহাপ্রভুর প্রতিকৃতি" loading="eager" decoding="async"></figure></div></section><section class="detailed-lessons tattva-library" aria-labelledby="tattva-library-heading"><div class="section-rule"><span>পাঠাগার</span></div><h3 id="tattva-library-heading">তত্ত্বদর্শনের পাঠ</h3><label class="tattva-library-search"><span class="sr-only">শিরোনাম, মহাপুরুষ বা বিষয় খুঁজুন...</span><input id="tattva-search" type="search" placeholder="শিরোনাম, মহাপুরুষ বা বিষয় খুঁজুন..." autocomplete="off"></label><p class="tattva-series-title">${inline(seriesTitle)}</p><div class="lesson-list">${lessonCards}</div></section></div>`;
out('index.html',documentHtml(`<nav class="tabs" role="tablist" aria-label="প্রধান বিভাগ"><button class="tab active" id="tab-porichiti" role="tab" aria-selected="true" aria-controls="porichiti" data-tab="porichiti">পরিচিতি</button><button class="tab" id="tab-tottodorshon" role="tab" aria-selected="false" aria-controls="tottodorshon" data-tab="tottodorshon" tabindex="-1">তত্ত্বদর্শন</button></nav>${page('porichiti','পরিচিতি',intro,true)}${page('tottodorshon','তত্ত্বদর্শন',library,false)}`));
const flowchartDialog=`<dialog class="flowchart-viewer" id="flowchart-viewer" aria-labelledby="flowchart-title"><div class="flowchart-shell"><header class="flowchart-toolbar"><h2 id="flowchart-title">তত্ত্বচিত্র</h2><div><button type="button" data-zoom-out aria-label="চিত্র ছোট করুন">−</button><button type="button" data-zoom-in aria-label="চিত্র বড় করুন">+</button><button type="button" data-fit>ফিট</button><button type="button" data-close-flowchart>বন্ধ</button></div></header><div class="flowchart-viewport"><div class="flowchart-stage"></div></div></div></dialog>`;
const articleFlowchartScript=`<script type="module">import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';const compact=matchMedia('(max-width: 900px)').matches;mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'base',themeVariables:{fontFamily:'Noto Serif Bengali, Nirmala UI, serif',fontSize:compact?'10px':'16px',primaryColor:'#fbf2e8',primaryTextColor:'#282828',primaryBorderColor:'#bd6b40',lineColor:'#8b7662',edgeLabelBackground:'#fcfaf6',clusterBkg:'#fcfaf6',clusterBorder:'#dedbd4'},flowchart:{htmlLabels:true,curve:'basis',nodeSpacing:compact?12:42,rankSpacing:compact?18:56,padding:compact?4:14,wrappingWidth:compact?110:170,useMaxWidth:true}});await mermaid.run();document.querySelectorAll('.knowledge-diagram svg .node').forEach(node=>{const label=node.textContent||'';let tone='warm';if(/মহাপ্রভু|পঞ্চতত্ত্ব|রাধাকৃষ্ণ/.test(label))tone='saffron';else if(/গোস্বামী|আচার্য|পুরী|প্রভু|দেবী|ঠাকুর/.test(label))tone='sage';else if(/ভক্তি|প্রেম|সংকীর্তন|কীর্তন/.test(label))tone='rose';else if(/দর্শন|তত্ত্ব|শক্তি|পরমসত্য|সৃষ্টি/.test(label))tone='blue';else if(/সময়|ঘটনা|যুগ|সাল|শতাব্দী/.test(label))tone='stone';node.setAttribute('data-tone',tone)});const dialog=document.getElementById('flowchart-viewer'),stage=dialog.querySelector('.flowchart-stage'),viewport=dialog.querySelector('.flowchart-viewport');let scale=1;function applyScale(){stage.style.transform='translate(-50%,-50%) scale('+scale+')'}function fit(){const svg=stage.querySelector('svg');if(!svg)return;const box=svg.viewBox.baseVal;if(!box.width||!box.height)return;scale=Math.min((viewport.clientWidth-48)/box.width,(viewport.clientHeight-48)/box.height,1);applyScale()}document.querySelectorAll('[data-open-flowchart]').forEach(button=>button.addEventListener('click',()=>{const svg=button.closest('.knowledge-diagram').querySelector('svg');if(!svg)return;const copy=svg.cloneNode(true),box=svg.viewBox.baseVal;copy.setAttribute('width',box.width);copy.setAttribute('height',box.height);copy.style.maxWidth='none';stage.replaceChildren(copy);scale=1;dialog.showModal();requestAnimationFrame(fit)}));dialog.querySelector('[data-zoom-in]').addEventListener('click',()=>{scale=Math.min(2.5,scale+.15);applyScale()});dialog.querySelector('[data-zoom-out]').addEventListener('click',()=>{scale=Math.max(.5,scale-.15);applyScale()});dialog.querySelector('[data-fit]').addEventListener('click',fit);dialog.querySelector('[data-close-flowchart]').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});</script>`;
function renderStandalone(article){
const articleToc=article.prepared.nav.map(item=>{
  const plain=item.title.replace(/<[^>]*>/g,'');
  const numbered=plain.match(/^([০-৯]+)[.।]\s*/);
  const number=numbered?numbered[1]+'.':'·';
  const label=numbered?plain.slice(numbered[0].length):plain;
  return `<a href="#${item.id}"><span class="toc-number">${number}</span><span class="toc-title">${escapeHtml(label)}</span></a>`;
}).join('');
const standalone=`<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f8f6f1"><title>${escapeHtml(article.title)} · ${escapeHtml(siteTitle)}</title><link rel="stylesheet" href="../assets/article.css?v=3"><style>.gbd-article #article blockquote{margin:1.1rem 0 1.3rem;padding:1rem clamp(1rem,3vw,1.5rem);border:1px solid #d5e0e2;border-inline-start:3px solid #497285;border-radius:4px;background:#f4f8f8;color:#17556f}.gbd-article #article blockquote:before{display:none}.gbd-article #article blockquote strong{color:inherit;font-weight:500}.site-footer-verse{display:block;width:100%;margin:0;padding:30px;text-align:center;color:#4a443d;background:#f8f6f1;border-top:1px solid #dedbd4;font-size:1.12rem;line-height:1.7}</style></head><body class="gbd-article"><a class="skip-link" href="#article">মূল লেখায় যান</a><div class="reading-progress" aria-hidden="true"></div><header class="article-topbar"><a href="../index.html#tottodorshon">← তত্ত্বদর্শনে ফিরুন</a><a class="site-name" href="../index.html">গৌড়ীয় বৈষ্ণব দর্শন</a><a href="#contents">সূচিপত্র</a></header><header class="article-hero"><p class="eyebrow">তত্ত্বদর্শন · ${article.part}</p><h1>${inline(article.title)}</h1><p class="article-deck">${inline(article.subtitle)}</p></header><main class="article-layout"><aside class="article-toc" id="contents" aria-label="পাঠের সূচিপত্র"><details open><summary>এই পাঠের সূচি</summary><nav>${articleToc}</nav></details></aside><article id="article"><div class="article-part">${article.prepared.html}<div class="article-end"><p>গৌড়ীয় বৈষ্ণব দর্শন · তত্ত্বদর্শন</p><a href="../index.html#tottodorshon">← তত্ত্বদর্শনে ফিরুন</a></div></div></article></main><footer class="site-footer-verse">তৃণাদপি সুনীচেন তরোরপি সহিষ্ণুনা।<br>অমানিনা মানদেন কীর্তনীয়ঃ সদা হরিঃ॥</footer>${flowchartDialog}${articleFlowchartScript}</body></html>`;
out(article.path,standalone);
}
articles.forEach(renderStandalone);
