#!/usr/bin/env node
// The full check of the repository and of the built page. Usage: node tools/check.mjs   (exit 1 on any error)
// Environment: TL_OUT = the built folder (default public/), TL_CACHE = the folder with cache/ and scan.sh (default ../handoff).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import esbuild from 'esbuild';
import { JSDOM } from 'jsdom';
import { ROOT, ACCESS, OPEN, readJson, sha256, convert, splitBlocks, mainElement, validateRecord, letters, loadGlossary } from './lib.mjs';

const PUB = process.env.TL_OUT ? path.resolve(process.env.TL_OUT) : path.join(ROOT, 'public');
const CACHE = process.env.TL_CACHE || path.resolve(ROOT, '../handoff');
const CHAPTERS = '01-learn 02-economics 03-statistics 04-business 05-marketing 06-sales 07-operations 08-management 09-leadership 10-law 11-matching 12-learning-apps 13-ads 14-web 15-server 16-app 17-accountable 18-numbers 19-method'.split(' ');
const errors = [], warnings = [];
const err = (m) => errors.push(m), warn = (m) => warnings.push(m);
const rel = (p) => path.relative(ROOT, p);
const step = (name, f) => { try { f(); } catch (e) { err(name + ': ' + (e && e.stack || e)); } };

// 1. Resource records.
const all = new Map();
let quotes = 0;
const haveCache = fs.existsSync(path.join(CACHE, 'cache'));
if (!haveCache) warn('the saved copies (' + path.join(CACHE, 'cache') + ') are not here: quotes are not checked');
step('resources', () => {
  const dir = path.join(ROOT, 'research/resources');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    let list;
    try { list = readJson(path.join(dir, f)); } catch (e) { err(f + ': ' + e.message); continue; }
    if (!Array.isArray(list)) { err(f + ': not an array'); continue; }
    for (const r of list) {
      if (all.has(r.id)) err('duplicate id ' + r.id + ' (' + f + ' and ' + all.get(r.id).file + ')');
      all.set(r.id, { ...r, file: f });
      const v = validateRecord(r, haveCache ? CACHE : null);
      v.errors.forEach((m) => err(f + ': ' + m)); v.warnings.forEach(warn); quotes += v.quotes;
    }
  }
});
const recs = [...all.values()];
const count = (k) => recs.filter((r) => r.access === k).length;
const open = recs.filter((r) => r.access === 'open');
const readWell = open.filter((r) => r.review === 'full' || r.review === 'main parts');
const share = open.length ? readWell.length / open.length : 0;
if (share < 0.85) err('only ' + Math.round(share * 100) + ' % of accessible resources were read in full or in main parts (85 % needed). Not yet: ' + open.filter((r) => !readWell.includes(r)).length);
for (const k of ACCESS) if (!count(k)) err('no resource has access "' + k + '": all four kinds must be in the table');

// 2. Series.
let seriesIds = new Set();
step('series', () => {
  const list = [];
  const sdir = path.join(ROOT, 'research/series');
  for (const f of fs.existsSync(sdir) ? fs.readdirSync(sdir).filter((x) => x.endsWith('.json')).sort() : []) {
    let part;
    try { part = readJson(path.join(sdir, f)); } catch (e) { err('series ' + f + ': ' + e.message); continue; }
    for (const s of part) { if (seriesIds.has(s.series_id)) err('duplicate series ' + s.series_id + ' in ' + f); seriesIds.add(s.series_id); list.push(s); }
  }
  for (const s of list) {
    for (const k of ['series_id', 'title', 'unit', 'resource_id', 'source_url', 'points']) if (!s[k]) err('series ' + s.series_id + ': no ' + k);
    if (s.resource_id && !all.has(s.resource_id)) err('series ' + s.series_id + ': unknown resource ' + s.resource_id);
    if (!Array.isArray(s.points) || !s.points.length || s.points.some((p) => typeof p.y !== 'number' || !Number.isFinite(p.y))) err('series ' + s.series_id + ': bad points');
  }
});

// 3. Chapters and the interactive parts that they name.
function widgetNames() {
  const out = esbuild.buildSync({
    stdin: { contents: "import { WIDGETS } from './src/widgets/index.js'; window.__names = Object.keys(WIDGETS);", resolveDir: ROOT, loader: 'js' },
    bundle: true, write: false, format: 'iife', jsx: 'automatic', loader: { '.js': 'jsx' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
  });
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true });
  Object.assign(dom.window, { TL_RESOURCES: { rows: [], weights: {} }, TL_READING: { chapters: [], glossary: {} }, TL_SERIES: [], ResizeObserver: class { observe() {} disconnect() {} } });
  dom.window.eval(out.outputFiles[0].text);
  return new Set(dom.window.__names);
}
let widgets = null;
step('widgets', () => {
  try { widgets = widgetNames(); } catch (e) {
    // Fall back to the keys of each "export default { ... }".
    warn('the interactive parts could not run in a test window (' + String(e.message).split('\n')[0] + '): their names come from the source text');
    widgets = new Set();
    for (const f of fs.readdirSync(path.join(ROOT, 'src/widgets')).filter((x) => x.endsWith('.jsx'))) {
      const m = fs.readFileSync(path.join(ROOT, 'src/widgets', f), 'utf8').match(/export default\s*\{([\s\S]*?)\};?\s*$/);
      if (m) for (const k of m[1].matchAll(/(?:^|,)\s*([A-Za-z_$][\w$]*)\s*(?::|,|$)/g)) widgets.add(k[1]);
    }
  }
});
let chapterCount = 0, widgetUses = 0;
const glossary = (() => { try { return loadGlossary(); } catch (e) { err('glossary: ' + e.message); return {}; } })();
const terms = new Set(Object.keys(glossary).map((k) => k.toLowerCase()));
const chDir = path.join(ROOT, 'src/chapters');
const chFiles = fs.existsSync(chDir) ? fs.readdirSync(chDir).filter((f) => f.endsWith('.md')) : [];
for (const id of CHAPTERS) if (!chFiles.includes(id + '.md')) err('chapter file missing: src/chapters/' + id + '.md');
for (const f of chFiles.sort()) {
  chapterCount++;
  const src = fs.readFileSync(path.join(chDir, f), 'utf8').replace(/\r\n/g, '\n');
  const fm = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) { err(f + ': no front matter'); continue; }
  for (const k of ['title', 'part', 'when', 'moment']) if (!new RegExp('^' + k + ':\\s*\\S', 'm').test(fm[1])) err(f + ': front matter has no ' + k);
  const part = (fm[1].match(/^part:\s*(\S+)/m) || [])[1];
  if (part && !['merah', 'biru', 'abu', 'akhir'].includes(part)) err(f + ': part must be merah, biru, abu or akhir, not ' + part);
  const body = src.slice(fm[0].length);
  for (const c of new Set([...body.matchAll(/\[@([a-z0-9-]+)\]/g)].map((m) => m[1]))) {
    const r = all.get(c);
    if (!r) err(f + ': citation of an unknown resource ' + c);
    else if (r.access === 'paid') err(f + ': cites a paid resource ' + c);
    else if (r.review !== 'full' && r.review !== 'main parts') warn(f + ': cites ' + c + ', which nobody really read (' + r.review + ')');
  }
  for (const m of body.matchAll(/\{\{([^}|]+)(?:\|[^}]+)?\}\}/g)) if (!terms.has(m[1].trim().toLowerCase())) err(f + ': term without a definition: ' + m[1]);
  for (const m of body.matchAll(/^:::widget\s+(\S+)/gm)) { widgetUses++; if (widgets && !widgets.has(m[1])) err(f + ': the interactive part "' + m[1] + '" is not in src/widgets'); }
  for (const m of body.matchAll(/^:::chart\s+(\S+)/gm)) for (const s of m[1].split('+')) if (!seriesIds.has(s)) err(f + ': unknown series ' + s);
  const q = (body.match(/^Q:/gm) || []).length;
  if (q < 4) warn(f + ': fewer than 4 questions');
}

// 4. The built page.
const need = ['index.html', 'app.js', 'app.css', 'fonts.css', 'data/resources.js', 'data/details.js', 'data/reading.js', 'data/series.js', 'data/verbatim.js'];
const haveBuild = fs.existsSync(PUB);
if (!haveBuild) err('the built folder ' + rel(PUB) + ' does not exist. Run node tools/build.mjs first');
else for (const f of need) if (!fs.existsSync(path.join(PUB, f))) err(rel(PUB) + '/' + f + ' is missing');
const load = (file, ctx = { window: {} }) => { vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file }); return ctx.window; };

if (haveBuild && fs.existsSync(path.join(PUB, 'index.html'))) step('index.html', () => {
  const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) if (!/\bsrc=/.test(m[1]) || m[2].trim()) err('index.html has an inline script');
  if (/<style\b/i.test(html)) err('index.html has a style element');
  if (/\sstyle\s*=/i.test(html)) err('index.html has a style attribute');
  if (/\son[a-z]+\s*=/i.test(html)) err('index.html has an event handler attribute');
  if (/%[A-Z]+%/.test(html)) err('index.html still has a placeholder: ' + html.match(/%[A-Z]+%/)[0]);
  for (const m of html.matchAll(/<(?:script|link|img)\b[^>]*(?:src|href)="(https?:[^"]+)"/gi)) err('index.html loads from another host: ' + m[1]);
});
for (const f of ['app.js', 'app.css', 'fonts.css']) {
  const p = path.join(PUB, f);
  if (!fs.existsSync(p)) continue;
  const t = fs.readFileSync(p, 'utf8');
  const pats = [/\b(?:fetch|importScripts|sendBeacon|EventSource|WebSocket|import)\s*\(\s*['"`](?:https?:|wss?:)?\/\/[^'"`]+/g, /\.open\(\s*['"`][A-Z]+['"`]\s*,\s*['"`]https?:[^'"`]+/g, /url\(\s*['"]?(?:https?:)?\/\/[^)'"]+/g, /@import\s+['"]?(?:url\()?['"]?https?:[^'");]+/g];
  for (const re of pats) for (const m of t.matchAll(re)) if (!/\/\/(www\.)?example\.(com|org|net)\b/.test(m[0])) err(f + ' requests another host: ' + m[0].slice(0, 100)); // example.com is reserved (RFC 2606): text in a lesson, never a real request
}

// 5. Word for word: each part is at its place in the saved file, and tab 3 holds exactly the parts of tab 2.
let parts = 0, partFiles = 0, htmlProofs = 0;
const vdir = path.join(PUB, 'data/v');
if (haveBuild && fs.existsSync(path.join(PUB, 'data/verbatim.js'))) step('word for word', () => {
  const V = load(path.join(PUB, 'data/verbatim.js')).TL_VERBATIM;
  const tab2 = new Set();
  for (const h of V.have) {
    const file = path.join(vdir, h.rid + '.js');
    if (!fs.existsSync(file)) { err('word for word: data/v/' + h.rid + '.js is missing'); continue; }
    const e = load(file).TL_V[h.rid];
    const r = all.get(h.rid);
    if (!r) err('word for word: unknown resource ' + h.rid);
    else if (r.access !== 'open') err('word for word: ' + h.rid + ' is not accessible');
    for (const [k, s] of e.sources.entries()) {
      partFiles++;
      if (!OPEN.test(s.license || '')) err('word for word: ' + s.file + ': license does not permit a copy: ' + s.license);
      for (const x of ['title', 'source_url', 'license', 'license_url', 'attribution']) if (!s[x]) err('word for word: ' + s.file + ': no ' + x);
      const p = path.join(ROOT, s.file);
      if (!fs.existsSync(p)) { err('word for word: source file missing: ' + s.file); continue; }
      const raw = fs.readFileSync(p);
      if (sha256(raw) !== s.sha256) err('word for word: ' + s.file + ' changed after the build (sha256)');
      const opts = { selector: s.selector, drop: s.drop, url: s.source_url };
      const text = convert(raw.toString('utf8'), s.file, opts);
      const mine = e.blocks.filter((b) => b.s === k);
      const again = splitBlocks(text, s.file);
      if (again.length !== mine.length) err('word for word: ' + s.file + ': ' + again.length + ' parts now, ' + mine.length + ' in the build');
      for (const b of mine) {
        parts++;
        if (tab2.has(b.id)) err('word for word: part id two times: ' + b.id);
        tab2.add(b.id);
        if (text.slice(b.start, b.end) !== b.text) err('word for word: ' + b.id + ' is not at its place in ' + s.file + ' (' + b.start + '-' + b.end + ')');
      }
      if (/\.x?html?$/i.test(s.file)) {
        htmlProofs++;
        const plain = convert(raw.toString('utf8'), s.file, { ...opts, plain: true });
        const { el, h1 } = mainElement(raw.toString('utf8'), opts);
        const want = letters((h1 ? h1.textContent : '') + ' ' + el.textContent);
        const got = letters(plain);
        if (want !== got) { let i = 0; while (i < want.length && want[i] === got[i]) i++; err('word for word: ' + s.file + ': the converted text loses or moves letters near "' + want.slice(Math.max(0, i - 30), i + 30) + '" (page) / "' + got.slice(Math.max(0, i - 30), i + 30) + '" (converted)'); }
      }
    }
  }
  const tab3 = V.order.flatMap((s) => s.blocks);
  const seen = new Set();
  for (const id of tab3) { if (seen.has(id)) err('tab 3 has a part two times: ' + id); seen.add(id); if (!tab2.has(id)) err('tab 3 has a part that tab 2 does not have: ' + id); }
  for (const id of tab2) if (!seen.has(id)) err('tab 3 lacks a part of tab 2: ' + id);
  for (const sec of V.order) if (!sec.heading) err('tab 3: a section without a heading');
  const unplaced = V.order.find((s) => s.heading === 'More parts');
  if (unplaced) warn('tab 3: ' + unplaced.blocks.length + ' parts are not placed in a section of the learning order ("More parts")');
});

// 6. Privacy. The private pattern is not in this public repository; it is read from the handover folder when present.
const scanSh = path.join(CACHE, 'scan.sh');
const pm = fs.existsSync(scanSh) ? fs.readFileSync(scanSh, 'utf8').match(/^P='(.*)'$/m) : null;
if (!pm) warn('scan.sh is not here: only a small privacy check runs');
const P = pm ? new RegExp(pm[1] + '|\\bthe\\x20owner\\b|our\\x20dashboard|web\\/dashboard|web\\/site', 'gi') : /\/home\/|\/tmp\/claude/gi;
/** The first private match of a line. A folder name inside a public web address is not private. */
const hit = (l) => { for (const m of l.matchAll(P)) { if (/^\/home\/$/i.test(m[0]) && /https?:\/\/[^\s"']+$/.test(l.slice(0, m.index))) continue; return m; } return null; };
const REQ = /(?<!\d{4}[ -]?)\b(?!R2\b)[RQ][0-9]{1,2}\b/; // requirement numbers; R2 is a storage product, 2024 Q1 a quarter
const SKIP = /^(node_modules|sources|public|shots|\.git|\.wrangler|pnpm-lock\.yaml)(\/|$)/;
let scanned = 0;
const walk = (dir) => {
  for (const d of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const f = path.join(dir, d.name);
    if (SKIP.test(f)) continue;
    if (d.isDirectory()) { walk(f); continue; }
    if (!/\.(md|json|jsonc|mjs|js|jsx|css|html|txt|yml|yaml|toml|sh|tsv)$|^_headers$/.test(d.name)) continue;
    scanned++;
    const req = /^(research\/resources|src\/chapters|src\/glossary)\//.test(f);
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((l, i) => {
      const m = /new RegExp\(pm\[1\]/.test(l) ? null : hit(l) || (req && l.match(REQ)); // the line that builds the pattern is not a hit
      if (m) err('private wording in ' + f + ':' + (i + 1) + ': "' + l.slice(Math.max(0, m.index - 40), m.index + 60).trim() + '"');
    });
  }
};
step('privacy', () => walk('.'));
if (haveBuild) for (const f of ['app.js', 'data/resources.js', 'data/details.js', 'data/reading.js', 'data/verbatim.js', 'data/series.js']) {
  const p = path.join(PUB, f);
  if (!fs.existsSync(p)) continue;
  const t = fs.readFileSync(p, 'utf8');
  const m = hit(t);
  if (m) err('private wording in the built ' + f + ': "' + t.slice(Math.max(0, m.index - 40), m.index + 60) + '"');
}

for (const w of warnings) console.log('warning: ' + w);
for (const e of errors) console.log('ERROR: ' + e);
console.log(recs.length + ' resources (accessible ' + open.length + ', read in full or main parts ' + Math.round(share * 100) + ' %, paid ' + count('paid') + ', blocked ' + count('blocked') + ', needs a person ' + count('human') + '), ' +
  quotes + ' quotes checked, ' + seriesIds.size + ' series, ' + chapterCount + ' of ' + CHAPTERS.length + ' chapters, ' + (widgets ? widgets.size : 0) + ' interactive parts (' + widgetUses + ' uses), ' +
  parts + ' word-for-word parts in ' + partFiles + ' files (' + htmlProofs + ' HTML proofs), ' + scanned + ' files scanned. ' + warnings.length + ' warnings, ' + errors.length + ' errors.');
process.exit(errors.length ? 1 : 0);
