function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function inline(text) {
  const tokens = [];
  const stash = html => `\uE000${tokens.push(html) - 1}\uE001`;
  let value = String(text)
    .replace(/\\([\\`*_{}\[\]()#+.!>|-])/g, (_, character) => stash(escapeHtml(character)))
    .replace(/`([^`\n]+)`/g, (_, code) => stash(`<code>${escapeHtml(code)}</code>`))
    .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (match, label, href, title) => {
      const scheme = href.match(/^\s*([a-z][a-z\d+.-]*):/i)?.[1]?.toLowerCase();
      if (scheme && !['http', 'https', 'mailto', 'tel'].includes(scheme)) {
        throw new Error(`Unsupported Markdown link protocol: ${scheme}`);
      }
      const titleAttribute = title === undefined ? '' : ` title="${escapeHtml(title)}"`;
      return stash(`<a href="${escapeHtml(href)}"${titleAttribute}>${inline(label)}</a>`);
    });
  value = escapeHtml(value)
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*([\s\S]+?)\*(?!\*)/g, '<em>$1</em>');
  return value.replace(/\uE000(\d+)\uE001/g, (_, index) => tokens[Number(index)]);
}

function isTableRow(line) {
  return /^\s*\|/.test(line);
}

function renderList(lines, start) {
  const pattern = /^(\s*)([-*+]|\d+[.)])\s+(.+)$/;
  const initial = lines[start].match(pattern);
  const indentWidth = value => value.replace(/\t/g, '  ').length;
  const renderLevel = (level, index) => {
    const rootMatch = lines[index].match(pattern);
    const tag = /^\d/.test(rootMatch[2]) ? 'ol' : 'ul';
    const items = [];
    while (index < lines.length) {
      const match = lines[index].match(pattern);
      if (!match) break;
      const indent = indentWidth(match[1]);
      if (indent < level) break;
      if (indent > level) {
        if (!items.length || indent < level + 2) throw new Error(`Malformed nested list indentation at line ${index + 1}.`);
        const nested = renderLevel(indent, index);
        items[items.length - 1] += nested.html;
        index = nested.next;
        continue;
      }
      if ((/^\d/.test(match[2]) ? 'ol' : 'ul') !== tag) break;
      items.push(inline(match[3]));
      index++;
    }
    return { html: `<${tag}>${items.map(item => `<li>${item}</li>`).join('')}</${tag}>`, next: index };
  };
  return renderLevel(indentWidth(initial[1]), start);
}

function renderMarkdown(markdown) {
  const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n');
  const html = [];
  let paragraph = [], quote = [], table = [], fence = null, codeLines = [];
  const flushParagraph = () => {
    if (paragraph.length) {
      html.push(`<p>${inline(paragraph.join('\n')).replace(/\n/g, '<br>')}</p>`);
      paragraph = [];
    }
  };
  const flushQuote = () => {
    if (quote.length) {
      html.push(`<blockquote>${inline(quote.join('\n')).replace(/\n/g, '<br>')}</blockquote>`);
      quote = [];
    }
  };
  const flushTable = () => {
    if (!table.length) return;
    const rows = table.filter(row => !/^\|?\s*:?-{3,}/.test(row));
    const cells = row => row.replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
    const head = cells(rows[0] || '');
    html.push('<div class="table-scroll"><table><thead><tr>' + head.map(cell => `<th>${inline(cell)}</th>`).join('') + '</tr></thead><tbody>' + rows.slice(1).map(row => '<tr>' + cells(row).map(cell => `<td>${inline(cell)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>');
    table = [];
  };

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (fence) {
      const close = new RegExp(`^\\s*${fence.character === '`' ? '`' : '~'}{${fence.length},}\\s*$`);
      if (close.test(line)) {
        const code = codeLines.join('\n');
        html.push(fence.language === 'mermaid'
          ? `<figure class="knowledge-diagram"><figcaption>তত্ত্বচিত্র</figcaption><button type="button" class="diagram-expand" data-open-flowchart aria-haspopup="dialog" aria-controls="flowchart-viewer">⛶ বড় করে দেখুন</button><pre class="mermaid">${escapeHtml(code)}</pre></figure>`
          : `<pre><code>${escapeHtml(code)}</code></pre>`);
        fence = null;
        codeLines = [];
      } else codeLines.push(line);
      continue;
    }

    const fenceStart = line.match(/^\s*(`{3,}|~{3,})\s*([\w-]*)\s*$/);
    if (fenceStart) {
      flushParagraph(); flushQuote(); flushTable();
      fence = { character: fenceStart[1][0], length: fenceStart[1].length, language: fenceStart[2] || 'code', line: index + 1 };
      codeLines = [];
      continue;
    }
    if (isTableRow(line)) { flushParagraph(); flushQuote(); table.push(line); continue; }
    flushTable();
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) { flushParagraph(); flushQuote(); html.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`); continue; }
    if (/^\s*---+\s*$/.test(line)) { flushParagraph(); flushQuote(); html.push('<hr>'); continue; }
    const quoteMatch = line.match(/^>\s?(.*)$/);
    if (quoteMatch) { flushParagraph(); quote.push(quoteMatch[1].replace(/\s{2,}$/g, '')); continue; }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      flushParagraph(); flushQuote(); flushTable();
      const list = renderList(lines, index);
      html.push(list.html);
      index = list.next - 1;
      continue;
    }
    if (!line.trim()) { flushParagraph(); flushQuote(); continue; }
    flushQuote(); paragraph.push(line.trim());
  }

  if (fence) throw new Error(`Unclosed ${fence.language} code fence starting at line ${fence.line}.`);
  flushTable(); flushParagraph(); flushQuote();
  return html.join('\n');
}

module.exports = { escapeHtml, inline, renderMarkdown };
