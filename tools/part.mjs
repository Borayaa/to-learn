#!/usr/bin/env node
// Check the files of one research key while the work is in progress. Usage: node tools/part.mjs <key> [--index] [chapter-id ...]
// It reads research/resources/<key>.json, research/series/<key>.json, research/verbatim/<key>.json and the named chapters.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, ACCESS, OPEN, overall, readJson, convert, splitBlocks, blockTitle, loadGlossary } from './lib.mjs';

const [key, ...rest] = process.argv.slice(2);
const index = rest.includes('--index');
const chapterIds = rest.filter((a) => !a.startsWith('--'));
const CACHE = process.env.TL_CACHE || path.resolve(ROOT, '../handoff');
const WIDGETS = 'memory digits market price inflation marketsize identification average sample abtest confounder unit cash density funnel lifetime negotiation reply queue bottleneck bullwhip buffer route hiring luck delegate consent payslip stable score reach game examclock item auction caused journey code box state stack rows payment hash threads offline review package'.split(' ');
const errors = []; const warn = [];
const err = (m) => errors.push(m);
const all = new Map();
for (const f of fs.readdirSync(path.join(ROOT, 'research/resources')).filter((f) => f.endsWith('.json'))) {
  try { for (const r of readJson(path.join(ROOT, 'research/resources', f))) { if (all.has(r.id)) err('duplicate id ' + r.id + ' (' + f + ' and ' + all.get(r.id).file + ')'); all.set(r.id, { ...r, file: f }); } } catch (e) { (f === key + '.json' ? err : (m) => warn.push(m))(f + ': ' + e.message); }
}
const mine = [...all.values()].filter((r) => r.file === key + '.json');
const norm = (s) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();
const TYPES = 'paper article website docs book course video dataset standard law report tool'.split(' ');
const REVIEWS = ['full', 'main parts', 'abstract only', 'search results only', 'public page only'];
let quotes = 0;
for (const r of mine) {
  for (const k of ['id', 'title', 'type', 'url', 'area', 'review', 'review_note']) if (!r[k]) err(r.id + ': no ' + k);
  if (!TYPES.includes(r.type)) err(r.id + ': type ' + r.type);
  if (!REVIEWS.includes(r.review)) err(r.id + ': review ' + r.review);
  for (const k of ['credibility', 'relevancy', 'impact']) if (typeof r[k] !== 'number' || r[k] < 1 || r[k] > 100) err(r.id + ': bad ' + k);
  if (!ACCESS.includes(r.access)) err(r.id + ': access ' + r.access);
  if (r.access === 'paid' && r.free !== false) err(r.id + ': paid, so free must be false');
  if (r.access !== 'paid' && r.free === false) err(r.id + ': free is false, so access must be paid');
  if (r.access === 'paid' && r.review !== 'public page only' && r.review !== 'search results only') err(r.id + ': a paid resource is never read');
  if (r.access === 'open' && !['full', 'main parts', 'abstract only'].includes(r.review)) err(r.id + ': accessible, but review is "' + r.review + '". Read it, or set access to blocked or human with the reason');
  if (!Array.isArray(r.serves) || !r.serves.length) err(r.id + ': no serves');
  if (!r.evidence || !r.evidence.credibility || !r.evidence.relevancy || !r.evidence.impact) err(r.id + ': evidence is not complete');
  if (r.access === 'open' && (!Array.isArray(r.key_points) || r.key_points.length < 3)) warn.push(r.id + ': fewer than 3 key points');
  for (const q of r.quotes || []) {
    quotes++;
    const p = path.join(CACHE, q.file || '');
    const alt = path.join(ROOT, q.file || '');
    const file = fs.existsSync(p) && fs.statSync(p).isFile() ? p : fs.existsSync(alt) && fs.statSync(alt).isFile() ? alt : null;
    if (!file) { err(r.id + ': quote file not found: ' + q.file); continue; }
    let text = fs.readFileSync(file, 'utf8');
    if (/\.x?html?$/.test(file)) text = text.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&nbsp;/g, ' ');
    if (!norm(text).includes(norm(q.text))) err(r.id + ': quote is not in ' + q.file + ': "' + q.text.slice(0, 60) + '..."');
    if (q.text.split(/\s+/).length > 40) warn.push(r.id + ': quote longer than 40 words');
  }
}
const open = mine.filter((r) => r.access === 'open');
const read = open.filter((r) => r.review === 'full' || r.review === 'main parts');
const count = (k) => mine.filter((r) => r.access === k).length;
console.log(key + ': ' + mine.length + ' records. accessible ' + open.length + ' (really read ' + read.length + ' = ' + (open.length ? Math.round((read.length / open.length) * 100) : 0) + ' %), paid ' + count('paid') + ', blocked ' + count('blocked') + ', needs a person ' + count('human') + '. At 90 or more: ' + mine.filter((r) => overall(r) >= 90).length + '. Relevancy 90+: ' + mine.filter((r) => r.relevancy >= 90).length + '. Quotes checked: ' + quotes);
const notRead = open.filter((r) => !read.includes(r)).map((r) => r.id);
if (notRead.length) console.log('accessible but not really read: ' + notRead.join(' '));

const sfile = path.join(ROOT, 'research/series', key + '.json');
const seriesAll = new Set();
for (const f of fs.existsSync(path.join(ROOT, 'research/series')) ? fs.readdirSync(path.join(ROOT, 'research/series')) : []) { try { for (const s of readJson(path.join(ROOT, 'research/series', f))) seriesAll.add(s.series_id); } catch (e) { warn.push(f + ': ' + e.message); } }
if (fs.existsSync(sfile)) {
  const list = readJson(sfile);
  for (const s of list) {
    for (const k of ['series_id', 'title', 'unit', 'resource_id', 'source_url', 'points']) if (!s[k]) err('series ' + s.series_id + ': no ' + k);
    if (s.resource_id && !all.has(s.resource_id)) err('series ' + s.series_id + ': unknown resource ' + s.resource_id);
    if (!Array.isArray(s.points) || !s.points.length || s.points.some((p) => typeof p.y !== 'number')) err('series ' + s.series_id + ': bad points');
  }
  console.log(list.length + ' series');
}

const vfile = path.join(ROOT, 'research/verbatim', key + '.json');
if (fs.existsSync(vfile)) {
  const v = readJson(vfile);
  const ids = new Set();
  for (const s of v.sources || []) {
    for (const k of ['resource_id', 'file', 'title', 'source_url', 'license', 'license_url', 'attribution']) if (!s[k]) err('verbatim ' + s.file + ': no ' + k);
    if (!all.has(s.resource_id)) { err('verbatim: unknown resource ' + s.resource_id); continue; }
    if (!OPEN.test(s.license || '')) err('verbatim ' + s.file + ': license does not permit a copy: ' + s.license);
    const p = path.join(ROOT, s.file || '');
    if (!fs.existsSync(p)) { err('verbatim: file not found ' + s.file); continue; }
    try {
      const text = convert(fs.readFileSync(p, 'utf8'), s.file, { selector: s.selector, drop: s.drop, url: s.source_url });
      const base = path.basename(s.file).replace(/\.[^.]+$/, '');
      splitBlocks(text, s.file).forEach((b, i) => { const id = s.resource_id + ':' + base + ':' + i; if (ids.has(id)) err('verbatim: two parts with id ' + id + ' (give the files different names)'); ids.add(id); if (index) console.log(id.padEnd(70), String(b.text.length).padStart(6), blockTitle(b.text, s.file)); });
      if (text.length < 400) warn.push('verbatim ' + s.file + ': only ' + text.length + ' characters after conversion. Check the selector');
    } catch (e) { err('verbatim ' + s.file + ': ' + e.message); }
  }
  const placed = new Set();
  for (const sec of v.order || []) {
    if (!sec.heading || !sec.chapter) err('verbatim order: a section needs heading and chapter');
    for (const ref of sec.blocks || []) {
      const [rid, base, sel] = ref.split(':');
      const m = (sel || '').match(/^(\d+)-(\d+)$/);
      const list = sel === '*' ? [...ids].filter((x) => x.startsWith(rid + ':' + base + ':') && !placed.has(x)) : m ? Array.from({ length: m[2] - m[1] + 1 }, (_, k) => rid + ':' + base + ':' + (Number(m[1]) + k)) : [ref];
      if (!list.length) err('verbatim order: nothing matches ' + ref);
      for (const id of list) { if (!ids.has(id)) err('verbatim order: unknown part ' + id); if (placed.has(id)) err('verbatim order: part placed two times ' + id); placed.add(id); }
    }
  }
  for (const rid of Object.keys(v.linkOnly || {})) if (!all.has(rid)) err('verbatim linkOnly: unknown resource ' + rid);
  console.log('word for word: ' + (v.sources || []).length + ' files, ' + ids.size + ' parts, ' + placed.size + ' placed in the learning order, ' + Object.keys(v.linkOnly || {}).length + ' link-only notes');
}

const glossary = loadGlossary();
const terms = new Set(Object.keys(glossary).map((k) => k.toLowerCase()));
for (const id of chapterIds) {
  const f = fs.readdirSync(path.join(ROOT, 'src/chapters')).find((x) => x.replace(/^\d+-/, '').replace(/\.md$/, '') === id);
  if (!f) { err('chapter not found: ' + id); continue; }
  const src = fs.readFileSync(path.join(ROOT, 'src/chapters', f), 'utf8');
  const fm = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) { err(f + ': no front matter'); continue; }
  for (const k of ['title', 'part', 'when', 'moment']) if (!new RegExp('^' + k + ':\\s*\\S', 'm').test(fm[1])) err(f + ': front matter has no ' + k);
  const body = src.slice(fm[0].length);
  const cites = [...body.matchAll(/\[@([a-z0-9-]+)\]/g)].map((m) => m[1]);
  for (const c of new Set(cites)) { if (!all.has(c)) err(f + ': citation of an unknown resource ' + c); else if (all.get(c).access === 'paid') err(f + ': cites a paid resource ' + c); else if (!['full', 'main parts'].includes(all.get(c).review)) warn.push(f + ': cites ' + c + ', which nobody really read (' + all.get(c).review + ')'); }
  for (const m of body.matchAll(/\{\{([^}|]+)(?:\|[^}]+)?\}\}/g)) if (!terms.has(m[1].trim().toLowerCase())) err(f + ': term without a definition: ' + m[1]);
  const widgets = [...body.matchAll(/^:::widget\s+(\S+)/gm)].map((m) => m[1]);
  for (const w of widgets) if (!WIDGETS.includes(w)) err(f + ': unknown interactive part ' + w);
  for (const m of body.matchAll(/^:::chart\s+(\S+)/gm)) for (const s of m[1].split('+')) if (!seriesAll.has(s)) err(f + ': unknown series ' + s);
  const quiz = (body.match(/^Q:/gm) || []).length;
  const prose = body.replace(/^:::quiz[\s\S]*?^:::\s*$/gm, '').replace(/^:::.*$/gm, '').replace(/```[\s\S]*?```/g, '').replace(/^\|.*$/gm, '').replace(/\[@[^\]]+\]/g, '').replace(/\{\{([^}|]+)(\|[^}]+)?\}\}/g, '$1');
  const words = prose.split(/\s+/).filter(Boolean).length;
  const long = prose.split(/(?<=[.!?])\s+|\n\n+/).map((s) => s.replace(/^[#>*\-\d. ]+/, '').trim()).filter((s) => s.split(/\s+/).length > 25);
  console.log(f + ': ' + words + ' words, ' + new Set(cites).size + ' resources cited, ' + widgets.length + ' interactive parts, ' + quiz + ' questions, ' + long.length + ' sentences over 25 words');
  if (index) for (const s of long) console.log('  long: ' + s.slice(0, 110));
  if (quiz < 4) warn.push(f + ': fewer than 4 questions');
  if (words < 2000) warn.push(f + ': fewer than 2,000 words');
}

// The private pattern is not in this public repository. It is read from the handover folder (scan.sh) when present.
const scanSh = path.join(CACHE, 'scan.sh');
const pm = fs.existsSync(scanSh) ? fs.readFileSync(scanSh, 'utf8').match(/^P='(.*)'$/m) : null;
const P = pm ? new RegExp(pm[1].replace(/\\b/g, '\\b') + '|\\b[RQ][0-9]{1,2}\\b|\\bthe owner\\b|our dashboard|web\\/dashboard|web\\/site', 'i') : /\/home\/|\/tmp\//;
if (!pm) warn.push('the handover folder is not present: only a small privacy check ran');
const scanFiles = [path.join('research/resources', key + '.json'), path.join('research/series', key + '.json'), path.join('research/verbatim', key + '.json'), path.join('src/glossary', key + '.json'), ...chapterIds.map((id) => path.join('src/chapters', fs.readdirSync(path.join(ROOT, 'src/chapters')).find((x) => x.replace(/^\d+-/, '').replace(/\.md$/, '') === id) || 'x'))];
for (const f of scanFiles) { const p = path.join(ROOT, f); if (!fs.existsSync(p)) continue; fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { const m = l.match(P); if (m) err('private wording in ' + f + ':' + (i + 1) + ': "' + l.slice(Math.max(0, m.index - 40), m.index + 60).trim() + '"'); }); }

for (const w of warn) console.log('warning: ' + w);
for (const e of errors) console.log('ERROR: ' + e);
console.log(errors.length ? errors.length + ' errors' : 'ok');
process.exit(errors.length ? 1 : 0);
