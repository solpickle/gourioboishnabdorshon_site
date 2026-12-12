const test = require('node:test');
const assert = require('node:assert/strict');
const { inline, renderMarkdown } = require('../lib/markdown-renderer.cjs');

test('multiline bold, inline emphasis, code and intentional line breaks render safely', () => {
  assert.equal(renderMarkdown('**প্রার্থনা\nদ্বিতীয় পঙ্‌ক্তি**'), '<p><strong>প্রার্থনা<br>দ্বিতীয় পঙ্‌ক্তি</strong></p>');
  assert.equal(inline('*জোর* এবং `কোড`'), '<em>জোর</em> এবং <code>কোড</code>');
  assert.equal(inline('এটি \\*চিহ্ন\\*'), 'এটি *চিহ্ন*');
});

test('scripture quotations and Bengali text keep their line structure', () => {
  assert.match(renderMarkdown('> **শ্লোক**\n> দ্বিতীয় পঙ্‌ক্তি'), /<blockquote><strong>শ্লোক<\/strong><br>দ্বিতীয় পঙ্‌ক্তি<\/blockquote>/);
});

test('nested ordered and unordered lists preserve each level', () => {
  const html = renderMarkdown('1. প্রথম\n   - অন্তর্বর্তী\n     1. গভীর\n2. দ্বিতীয়');
  assert.equal((html.match(/<ol>/g) || []).length, 2);
  assert.equal((html.match(/<ul>/g) || []).length, 1);
  assert.equal((html.match(/<li>/g) || []).length, 4);
});

test('links, tables, headings, Mermaid fences and code fences stay structured', () => {
  assert.match(inline('[উৎস](https://example.org)'), /<a href="https:\/\/example.org">উৎস<\/a>/);
  assert.throws(() => inline('[ঝুঁকি](javascript:alert(1))'), /Unsupported Markdown link protocol/);
  assert.match(renderMarkdown('| শিরোনাম |\n| --- |\n| মান |'), /<div class="table-scroll"><table>/);
  assert.match(renderMarkdown('## শিরোনাম'), /<h2>শিরোনাম<\/h2>/);
  assert.match(renderMarkdown('~~~mermaid\ngraph TD\n A-->B\n~~~'), /<figure class="knowledge-diagram">[\s\S]*<pre class="mermaid">/);
  assert.match(renderMarkdown('```text\n<x>\n```'), /<pre><code>&lt;x&gt;<\/code><\/pre>/);
});

test('malformed nested lists and unclosed fences fail clearly', () => {
  assert.throws(() => renderMarkdown('- root\n - child'), /Malformed nested list indentation/);
  assert.throws(() => renderMarkdown('```mermaid\ngraph TD\nA-->B'), /Unclosed mermaid code fence starting at line 1/);
});
