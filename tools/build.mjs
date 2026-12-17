#!/usr/bin/env node
// Build the page into public/. It opens from a server and also by a double-click on public/index.html:
// each data file is a classic script that sets a global, because a page from file:// cannot fetch.
// Usage: node tools/build.mjs [--index]   (--index prints each part of the word-for-word texts)
import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';
import { marked } from 'marked';
import { ROOT, WEIGHTS, loadResources, loadSeries, loadVerbatim, loadGlossary, readJson, sha256, convert, splitBlocks, blockTitle } from './lib.mjs';

const PUB = process.env.TL_OUT ? path.resolve(process.env.TL_OUT) : path.join(ROOT, 'public');
fs.mkdirSync(PUB, { recursive: true });
const DATA = path.join(PUB, 'data');
fs.rmSync(DATA, { recursive: true, force: true });
fs.mkdirSync(path.join(DATA, 'v'), { recursive: true });
const js = (v) => JSON.stringify(v);
const writeGlobal = (file, name, value) => fs.writeFileSync(path.join(DATA, file), 'window.' + name + ' = ' + js(value) + ';\n');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

// 1. Resources: a small index for the first view, and the details for the table.
const resources = loadResources();
const byId = new Map(resources.map((r) => [r.id, r]));
const built = process.env.BUILD_DATE || new Date().toISOString().slice(0, 10);
writeGlobal('resources.js', 'TL_RESOURCES', {
  weights: WEIGHTS, built,
  rows: resources.map((r) => ({ id: r.id, title: r.title, authors: r.authors || '', year: r.year || null, type: r.type, url: r.url, free: r.free !== false, access: r.access, area: r.area, review: r.review, c: r.credibility, r: r.relevancy, i: r.impact, overall: r.overall })),
});
writeGlobal('details.js', 'TL_DETAILS', Object.fromEntries(resources.map((r) => [r.id, { serves: r.serves || [], note: r.review_note || '', evidence: r.evidence || {}, license: r.license || '', points: r.key_points || [], price: r.price || '' }])));

// 2. Statistical series.
const series = loadSeries();
const seriesIds = new Set(series.map((s) => s.series_id));

// 3. Word-for-word texts: one script for each resource, loaded when a reader opens it.
const cfg = loadVerbatim(resources);
const blocks = [];
const perResource = new Map();
for (const s of cfg.sources) {
  if (!byId.has(s.resource_id)) throw new Error('word-for-word source of an unknown resource: ' + s.resource_id);
  const raw = fs.readFileSync(path.join(ROOT, s.file));
  const text = convert(raw.toString('utf8'), s.file, { selector: s.selector, drop: s.drop, url: s.source_url });
  const base = path.basename(s.file).replace(/\.[^.]+$/, '');
  const entry = perResource.get(s.resource_id) || { sources: [], blocks: [] };
  const n = entry.sources.length;
  const ids = splitBlocks(text, s.file).map((b, i) => {
    const id = s.resource_id + ':' + base + ':' + i;
    const row = { id, s: n, n: i, title: blockTitle(b.text, s.file), start: b.start, end: b.end, text: b.text };
    entry.blocks.push(row); blocks.push({ ...row, rid: s.resource_id });
    return id;
  });
  entry.sources.push({ ...s, sha256: sha256(raw), format: path.extname(s.file).slice(1), blocks: ids });
  perResource.set(s.resource_id, entry);
}
if (new Set(blocks.map((b) => b.id)).size !== blocks.length) throw new Error('two parts have the same id');
for (const [rid, e] of perResource) fs.writeFileSync(path.join(DATA, 'v', rid + '.js'), '(window.TL_V = window.TL_V || {})[' + js(rid) + '] = ' + js(e) + ';\n');
const known = new Set(blocks.map((b) => b.id));
const placed = new Set();
const order = (cfg.order || []).map((sec) => {
  const ids = sec.blocks.flatMap((ref) => {
    const [rid, base, sel] = ref.split(':');
    if (sel === '*') return blocks.filter((b) => b.id.startsWith(rid + ':' + base + ':') && !placed.has(b.id)).map((b) => b.id);
    const m = sel.match(/^(\d+)-(\d+)$/);
    return m ? Array.from({ length: m[2] - m[1] + 1 }, (_, k) => rid + ':' + base + ':' + (Number(m[1]) + k)) : [ref];
  });
  for (const id of ids) {
    if (!known.has(id)) throw new Error('the learning order names an unknown part: ' + id);
    if (placed.has(id)) throw new Error('the learning order places a part two times: ' + id);
    placed.add(id);
  }
  return { heading: sec.heading, why: sec.why || '', chapter: sec.chapter || '', blocks: ids };
});
const rest = blocks.filter((b) => !placed.has(b.id));
if (rest.length) { order.push({ heading: 'More parts', why: 'These parts keep their own order.', chapter: '', blocks: rest.map((b) => b.id) }); console.warn('not placed in the learning order: ' + [...new Set(rest.map((b) => b.id.replace(/:\d+$/, '')))].join(', ')); }
writeGlobal('verbatim.js', 'TL_VERBATIM', { order, linkOnly: cfg.linkOnly || {}, have: [...perResource.keys()].map((rid) => ({ rid, parts: perResource.get(rid).blocks.length, licenses: [...new Set(perResource.get(rid).sources.map((s) => s.license))] })) });
if (process.argv.includes('--index')) for (const b of blocks) console.log(b.id.padEnd(64), String(b.text.length).padStart(6), b.title);

// 4. The long reading.
const glossary = loadGlossary();
const terms = new Map(Object.keys(glossary).map((k) => [k.toLowerCase(), k]));
const lax = (m) => { if (!process.env.TL_LAX) throw new Error(m); console.warn('warning: ' + m); };
const htmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const usedSeries = new Set();
const citedAll = new Set();
const chDir = path.join(ROOT, 'src/chapters');
const chapters = (fs.existsSync(chDir) ? fs.readdirSync(chDir) : []).filter((f) => f.endsWith('.md')).sort().map((f) => {
  const src = fs.readFileSync(path.join(chDir, f), 'utf8').replace(/\r\n/g, '\n');
  const fm = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) throw new Error(f + ': no front matter');
  const meta = { can: [] };
  for (const line of fm[1].split('\n')) {
    const item = line.match(/^\s+- (.*)$/); const kv = line.match(/^(\w+):\s*(.*)$/);
    if (item) meta.can.push(item[1]); else if (kv && kv[2]) meta[kv[1]] = kv[2];
  }
  const refs = [];
  const inlineMarks = (html) => html
    .replace(/(\s*)\[@([a-z0-9-]+)\]/g, (m, sp, id) => {
      if (!byId.has(id)) { lax(f + ': citation of an unknown resource: ' + id); return m; }
      if (!refs.includes(id)) refs.push(id);
      citedAll.add(id);
      return '<a class="cite" href="#r/' + id + '" data-rid="' + id + '">' + (refs.indexOf(id) + 1) + '</a>';
    })
    .replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, (m, term, shown) => {
      const unEsc = (v) => v.replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      const key = terms.get(unEsc(term).trim().toLowerCase());
      if (!key) { lax(f + ': term without a definition: ' + term); return shown || term; }
      return '<button type="button" class="term" data-term="' + htmlEsc(key) + '">' + (shown || term) + '</button>';
    })
    .replace(/<p>Inference:\s*/g, '<p class="ours"><b>Our conclusion:</b> ')
    .replace(/<li>Inference:\s*/g, '<li class="ours"><b>Our conclusion:</b> ')
    .replace(/<table>/g, '<div class="scrollx"><table>').replace(/<\/table>/g, '</table></div>');
  const parts = [];
  const quiz = [];
  let buf = [];
  const flush = () => { const md = buf.join('\n'); buf = []; if (md.trim()) parts.push({ t: 'html', html: inlineMarks(marked.parse(md)) }); };
  let inQuiz = false;
  for (const line of src.slice(fm[0].length).split('\n')) {
    if (inQuiz) {
      const q = line.match(/^Q:\s*(.*)$/), a = line.match(/^A:\s*(.*)$/);
      if (q) quiz.push({ id: f.replace(/^\d+-/, '').replace(/\.md$/, '') + '-q' + (quiz.length + 1), q: q[1], a: '' });
      else if (a) quiz[quiz.length - 1].a = a[1];
      else if (line.trim() === ':::') inQuiz = false;
      else if (line.trim()) quiz[quiz.length - 1].a += ' ' + line.trim();
      continue;
    }
    const m = line.match(/^:::(widget|chart|quiz)\s*(\S*)\s*$/);
    if (!m) { buf.push(line); continue; }
    flush();
    if (m[1] === 'quiz') { inQuiz = true; parts.push({ t: 'quiz' }); continue; }
    if (m[1] === 'chart') for (const id of m[2].split('+')) { if (!seriesIds.has(id)) lax(f + ': unknown series ' + id); usedSeries.add(id); }
    parts.push({ t: m[1], name: m[2] });
  }
  flush();
  const words = parts.filter((p) => p.t === 'html').map((p) => p.html.replace(/<[^>]+>/g, ' ')).join(' ').split(/\s+/).filter(Boolean).length;
  for (const q of quiz) if (!q.a) lax(f + ': question without an answer: ' + q.q);
  return { id: f.replace(/^\d+-/, '').replace(/\.md$/, ''), title: meta.title, short: meta.short || meta.title, part: meta.part, when: meta.when || '', moment: meta.moment || '', can: meta.can, words, minutes: Math.max(1, Math.round(words / 190 + parts.filter((p) => p.t === 'widget').length)), parts, quiz, refs };
});
writeGlobal('reading.js', 'TL_READING', { chapters, glossary });
writeGlobal('series.js', 'TL_SERIES', series);

// 5. The scripts and styles.
const common = { bundle: true, minify: true, logLevel: 'warning', legalComments: 'none' };
await esbuild.build({ ...common, entryPoints: [path.join(ROOT, 'src/main.jsx')], format: 'iife', target: 'es2020', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, outfile: path.join(PUB, 'app.js') });
await esbuild.build({ ...common, entryPoints: [path.join(ROOT, 'src/styles/main.css')], outfile: path.join(PUB, 'app.css') });
await esbuild.build({ ...common, entryPoints: [path.join(ROOT, 'src/styles/fonts.css')], loader: { '.woff2': 'dataurl' }, outfile: path.join(PUB, 'fonts.css') });
for (const f of ['try.html', '_headers']) fs.copyFileSync(path.join(ROOT, 'src', f), path.join(PUB, f));
const v = (f) => f + '?v=' + sha256(fs.readFileSync(path.join(PUB, f))).slice(0, 10);
const stamp = sha256(fs.readdirSync(DATA, { recursive: true }).map(String).sort().filter((f) => f.endsWith('.js')).map((f) => sha256(fs.readFileSync(path.join(DATA, f)))).join('')).slice(0, 10);
const free90 = resources.filter((r) => r.free !== false && r.overall >= 90).length;
const html = fs.readFileSync(path.join(ROOT, 'src/index.html'), 'utf8')
  .replace('%CSS%', v('app.css')).replace('%FONTS%', v('fonts.css')).replace('%APP%', v('app.js'))
  .replace(/%DATA%/g, stamp).replace(/%N%/g, String(resources.length));
fs.writeFileSync(path.join(PUB, 'index.html'), html);

// 6. The notice of third-party texts.
const notice = ['# Third-party texts', '', 'The folder "sources" and the tabs "Word for word" and "In learning order" hold texts of other people. Each text keeps its own license. A script copied the texts and did not change the words. HTML pages were converted to Markdown for display: menus, buttons and scripts are not shown.', '', 'The typefaces use the SIL Open Font License 1.1: Andika (SIL Global), Literata (TypeTogether, for Google), Atkinson Hyperlegible Next (Braille Institute).', ''];
for (const [rid, e] of [...perResource].sort((a, b) => a[0].localeCompare(b[0]))) {
  notice.push('## ' + byId.get(rid).title, '');
  for (const s of e.sources) notice.push('- ' + s.title + '. ' + s.attribution + ' License: [' + s.license + '](' + s.license_url + '). Source: <' + s.source_url + '>');
  notice.push('');
}
fs.writeFileSync(path.join(ROOT, 'NOTICE.md'), notice.join('\n'));

const kb = (f) => Math.round(fs.statSync(path.join(PUB, f)).size / 1024) + ' KB';
console.log(resources.length + ' resources (' + resources.filter((r) => r.free === false).length + ' paid, ' + free90 + ' free at 90+), ' + series.length + ' series (' + usedSeries.size + ' shown), ' + blocks.length + ' word-for-word parts of ' + perResource.size + ' resources');
console.log(chapters.length + ' chapters, ' + chapters.reduce((s, c) => s + c.words, 0) + ' words, ' + chapters.reduce((s, c) => s + c.parts.filter((p) => p.t === 'widget').length, 0) + ' interactive parts, ' + chapters.reduce((s, c) => s + c.quiz.length, 0) + ' questions, ' + citedAll.size + ' resources cited');
console.log('app.js ' + kb('app.js') + ', app.css ' + kb('app.css') + ', fonts.css ' + kb('fonts.css') + ', reading.js ' + kb('data/reading.js') + ', resources.js ' + kb('data/resources.js') + ', details.js ' + kb('data/details.js'));
