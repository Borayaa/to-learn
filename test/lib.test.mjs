// Helpers of the build and the check: scores, conversion of HTML, parts of a text, record checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { overall, convert, splitBlocks, blockTitle, letters, mainElement, validateRecord, OPEN } from '../tools/lib.mjs';

test('overall = 0.5 relevancy + 0.3 credibility + 0.2 impact, one decimal', () => {
  assert.equal(overall({ relevancy: 100, credibility: 100, impact: 100 }), 100);
  assert.equal(overall({ relevancy: 90, credibility: 80, impact: 70 }), 83);
  assert.equal(overall({ relevancy: 77, credibility: 61, impact: 33 }), 63.4);
  assert.equal(overall({ relevancy: 1, credibility: 1, impact: 1 }), 1);
});

const PAGE = `<!doctype html><html><head><title>T</title><script>var x = 1;</script></head><body>
<nav>Menu Home About</nav>
<main><h1>Prices and <em>demand</em></h1>
<p>A price of <b>Rp 100.000</b> buys one hour.<br>A second line.</p>
<ul><li>First point</li><li>Second <a href="/x">point</a></li></ul>
<h2>Tables</h2><table><tr><th>Item</th><th>Rp</th></tr><tr><td>Hour</td><td>100.000</td></tr></table>
<pre>code  stays
  as it is</pre>
<button>Press</button><img src="a.png" alt="A chart">
<h2>End</h2><p>Last words.</p></main><footer>Footer text</footer></body></html>`;

test('convert: HTML becomes Markdown with the same words, without page furniture', () => {
  const md = convert(PAGE, 'page.html', { url: 'https://example.org/a/' });
  assert.match(md, /^# Prices and \*demand\*$/m);
  assert.match(md, /\*\*Rp 100\.000\*\*/);
  assert.match(md, /^- First point$/m);
  assert.match(md, /\[point\]\(https:\/\/example\.org\/x\)/);
  assert.match(md, /^\| Item \| Rp \|$/m);
  assert.match(md, /```\ncode {2}stays\n {2}as it is\n```/);
  assert.match(md, /!\[A chart\]\(https:\/\/example\.org\/a\/a\.png\)/);
  for (const gone of ['Menu', 'Press', 'Footer', 'var x']) assert.ok(!md.includes(gone), gone + ' must not be in the text');
});

test('convert with plain: the letters are those of the main element, in the same order', () => {
  const plain = convert(PAGE, 'page.html', { plain: true });
  const { el } = mainElement(PAGE, {});
  assert.equal(letters(plain), letters(el.textContent));
  assert.ok(!/[*#|`]/.test(plain), 'plain text has no Markdown marks');
});

test('convert: Markdown loses only its front matter; other text stays the same', () => {
  assert.equal(convert('---\ntitle: x\n---\n# A\ntext\n', 'a.md'), '# A\ntext\n');
  assert.equal(convert('a\r\nb', 'a.txt'), 'a\nb');
  assert.equal(convert('Title\n=====\n', 'a.rst'), 'Title\n=====\n');
});

test('splitBlocks: parts touch, cover the text, and split at level 1 and 2 headings only', () => {
  const text = 'intro\n\n# One\na\n\n## Two\n```\n# not a heading\n```\n### three stays\n\n## Four\nend\n';
  const parts = splitBlocks(text, 'x.md');
  assert.equal(parts.length, 4);
  assert.equal(parts.map((p) => p.text).join(''), text);
  for (const p of parts) assert.equal(text.slice(p.start, p.end), p.text);
  for (let i = 1; i < parts.length; i++) assert.equal(parts[i].start, parts[i - 1].end);
  assert.equal(blockTitle(parts[2].text, 'x.md'), 'Two');
  assert.ok(parts[2].text.includes('### three stays'));
});

test('splitBlocks: reStructuredText headings, and a .txt file is one part', () => {
  const rst = 'Intro\n=====\n\ntext\n\nNext\n----\n\nmore\n';
  const parts = splitBlocks(rst, 'a.rst');
  assert.equal(parts.length, 2);
  assert.equal(blockTitle(parts[1].text, 'a.rst'), 'Next');
  assert.equal(splitBlocks('all\n\n# of it\n', 'a.txt').length, 1);
  assert.deepEqual(splitBlocks('  \n', 'a.txt'), []);
});

test('OPEN: licenses that permit a copy', () => {
  for (const l of ['CC BY 4.0', 'CC BY-SA 3.0', 'CC0 1.0', 'MIT', 'Apache-2.0', 'public domain']) assert.ok(OPEN.test(l), l);
  for (const l of ['All rights reserved', 'Proprietary', '']) assert.ok(!OPEN.test(l), l);
});

const good = {
  id: 'web-x', title: 'X', type: 'docs', url: 'https://x.org', area: 'web', review: 'full', review_note: 'read it', access: 'open', free: true,
  credibility: 80, relevancy: 90, impact: 70, serves: ['stack: X'], evidence: { credibility: 'a', relevancy: 'b', impact: 'c' }, key_points: ['a', 'b', 'c'],
};
test('validateRecord: a good record passes', () => {
  assert.deepEqual(validateRecord(good, null).errors, []);
});
test('validateRecord: each rule of the four kinds of access', () => {
  const e = (patch) => validateRecord({ ...good, ...patch }, null).errors.join(' ');
  assert.match(e({ access: 'paid' }), /free must be false/);
  assert.match(e({ access: 'paid', free: false, review: 'full' }), /never read/);
  assert.match(e({ free: false }), /access must be paid/);
  assert.match(e({ review: 'search results only' }), /accessible, but review/);
  assert.match(e({ access: 'nope' }), /access nope/);
  assert.equal(e({ access: 'blocked', review: 'search results only' }), '');
  assert.match(e({ relevancy: 101 }), /bad relevancy/);
  assert.match(e({ evidence: { credibility: 'a' } }), /evidence/);
  assert.match(e({ serves: [] }), /no serves/);
});
