// Shared helpers of build.mjs and check.mjs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const WEIGHTS = { relevancy: 0.5, credibility: 0.3, impact: 0.2 };
/** open: free and the text opened. paid: costs money. blocked: the site refuses automatic requests. human: a person must act first. */
export const ACCESS = ['open', 'paid', 'blocked', 'human'];
export const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
export const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export const overall = (r) =>
  Math.round((WEIGHTS.relevancy * r.relevancy + WEIGHTS.credibility * r.credibility + WEIGHTS.impact * r.impact) * 10) / 10;

/** All resource records (research/resources/*.json) with the computed overall score, best first. */
export function loadResources() {
  const dir = path.join(ROOT, 'research/resources');
  const out = [];
  const seen = new Set();
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    for (const r of readJson(path.join(dir, f))) {
      if (seen.has(r.id)) throw new Error('duplicate resource id ' + r.id);
      seen.add(r.id);
      for (const k of ['credibility', 'relevancy', 'impact']) {
        if (typeof r[k] !== 'number' || r[k] < 1 || r[k] > 100) throw new Error(r.id + ': bad ' + k);
      }
      const access = r.free === false ? 'paid' : r.access || 'open';
      if (!ACCESS.includes(access)) throw new Error(r.id + ': bad access ' + access);
      if (access === 'open' && r.review === 'search results only') { const m = r.id + ': accessible, but nobody opened it. Open it, or say why not (blocked or human)'; if (process.env.TL_LAX) console.warn('warning: ' + m); else throw new Error(m); }
      out.push({ ...r, access, overall: overall(r) });
    }
  }
  return out.sort((a, b) => b.overall - a.overall || a.id.localeCompare(b.id));
}

/**
 * Convert a saved source file to the text that tabs 2 and 3 show. A pure function of the file, so check.mjs can run
 * it again. Markdown, MDX, RST and plain text stay as they are, without the YAML front matter (metadata, not content).
 * HTML becomes Markdown: the same words in the same order, with marks for headings, lists, links, tables and code.
 */
export function convert(raw, file, opts = {}) {
  if (/\.x?html?$/i.test(file)) return htmlToMarkdown(raw, opts);
  const text = raw.replace(/\r\n/g, '\n');
  if (/\.mdx?$/i.test(file) && text.startsWith('---\n')) {
    const end = text.indexOf('\n---\n', 4);
    if (end > 0) return text.slice(end + 5);
  }
  return text;
}

const DROP = 'script,style,noscript,template,button,svg,iframe,form,nav,video,audio,object,embed,' +
  'devsite-feedback,devsite-recommendations,devsite-thumb-rating,devsite-hats-survey,devsite-page-rating,devsite-video,' +
  'devsite-content-footer,devsite-actions,devsite-bookmark,.devsite-article-meta,.nocontent,.devsite-floating-action-buttons,.recommendations';

/** The main element of a saved page after the page furniture is out. */
export function mainElement(html, { selector, drop, url } = {}) {
  const doc = new JSDOM(html, { url: url || 'https://example.org/' }).window.document;
  // Without a selector, the first of these that exists (in this order of preference; querySelector with a list would pick the first in the page, the body).
  const el = selector ? doc.querySelector(selector) : ['.devsite-article-body', 'main', 'article', 'body'].map((s) => doc.querySelector(s)).find(Boolean);
  if (!el) throw new Error('selector finds nothing: ' + selector);
  el.querySelectorAll(DROP + (drop ? ',' + drop : '')).forEach((n) => n.remove());
  const h1 = doc.querySelector('h1.devsite-page-title') || (el.querySelector('h1') ? null : doc.querySelector('h1'));
  return { el, h1: h1 && !el.contains(h1) ? h1 : null };
}

export function htmlToMarkdown(html, opts = {}) {
  const { el, h1 } = mainElement(html, opts);
  const plain = opts.plain;
  const esc = (s) => (plain ? s : s.replace(/([*_\x60\\])/g, '\\$1').replace(/</g, '&lt;'));
  const wrap = (mark, s) => { const t = s.trim(); return !t || plain ? s : s.replace(t, () => mark + t + mark); };
  const inline = (n) => {
    let s = '';
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { s += esc(c.textContent.replace(/\s+/g, ' ')); continue; }
      if (c.nodeType !== 1) continue;
      const t = c.tagName.toLowerCase();
      if (t === 'code' || t === 'kbd' || t === 'samp' || t === 'tt') { const v = c.textContent.replace(/\s+/g, ' ').trim(); s += plain ? v : '\x60' + v + '\x60'; }
      else if (t === 'br') s += plain ? ' ' : '<br>';
      else if (t === 'b' || t === 'strong') s += wrap('**', inline(c));
      else if (t === 'i' || t === 'em' || t === 'cite' || t === 'dfn') s += wrap('*', inline(c));
      else if (t === 'sup' || t === 'sub') s += plain ? inline(c) : '<' + t + '>' + inline(c) + '</' + t + '>';
      else if (t === 'img') s += plain ? '' : '![' + (c.getAttribute('alt') || '').replace(/[\[\]\n]/g, ' ').trim() + '](' + encodeURI(c.src || '') + ')';
      else if (t === 'a' && c.getAttribute('href') && !plain && inline(c).trim()) {
        const v = inline(c); const href = c.href;
        s += /^https?:/.test(href) && !/\]\(/.test(v) ? v.replace(v.trim(), () => '[' + v.trim() + '](' + href.replace(/\)/g, '%29').replace(/\(/g, '%28').replace(/ /g, '%20') + ')') : v;
      } else if (t === 'pre') s += ' ' + c.textContent + ' ';
      else s += inline(c);
    }
    return s;
  };
  const out = [];
  const BLOCK = /^(p|div|section|article|main|ul|ol|dl|table|pre|blockquote|figure|h[1-6]|aside|details|summary|header|footer|hr|center|address|fieldset|devsite-code|devsite-selector|li|dd|dt|tbody|thead|tr)$/;
  const hasBlock = (n) => [...n.children].some((c) => BLOCK.test(c.tagName.toLowerCase()) || (/^[a-z]+-/.test(c.tagName.toLowerCase()) && hasBlock(c)) || (/^(span|a|b|i|em|strong|font)$/i.test(c.tagName) && hasBlock(c)));
  const push = (s, pad = '') => { const v = s.replace(/[ \t]+/g, ' ').trim(); if (v) out.push(pad + v, ''); };
  const code = (c, pad = '') => { const v = c.textContent.replace(/^\n+|\s+$/g, ''); if (!v) return; if (plain) out.push(v, ''); else out.push(pad + '\x60\x60\x60', ...v.split('\n').map((l) => pad + l), pad + '\x60\x60\x60', ''); };
  const walk = (n, pad = '') => {
    let run = null; // loose inline content between blocks
    const flush = () => { if (run) { push(inline(run), pad); run = null; } };
    for (const c of [...n.childNodes]) {
      const t = c.nodeType === 1 ? c.tagName.toLowerCase() : '';
      const block = c.nodeType === 1 && (BLOCK.test(t) || hasBlock(c));
      if (!block) { if (c.nodeType === 3 || c.nodeType === 1) { run = run || n.ownerDocument.createElement('span'); run.appendChild(c.cloneNode(true)); } continue; }
      flush();
      if (/^h[1-6]$/.test(t)) { const v = inline(c).replace(/\s+/g, ' ').trim(); if (v) out.push(plain ? v : '#'.repeat(Number(t[1])) + ' ' + v, ''); }
      else if (t === 'pre') code(c, pad);
      else if (t === 'hr') { if (!plain) out.push('', '---', ''); }
      else if (t === 'ul' || t === 'ol') list(c, t, pad);
      else if (t === 'dl') { for (const d of c.children) { const k = d.tagName.toLowerCase(); if (k === 'dt') push(wrap('**', inline(d)), pad); else if (hasBlock(d)) walk(d, pad); else push(inline(d), pad); } }
      else if (t === 'table') table(c, pad);
      else if (t === 'blockquote') { const at = out.length; hasBlock(c) ? walk(c, '') : push(inline(c)); if (!plain) for (let i = at; i < out.length; i++) out[i] = pad + '> ' + out[i]; out.push(''); }
      else if (t === 'p' && !hasBlock(c)) push(inline(c), pad);
      else if (hasBlock(c)) walk(c, pad);
      else push(inline(c), pad);
    }
    flush();
  };
  const list = (c, t, pad) => {
    let i = Number(c.getAttribute('start') || 1) - 1;
    for (const li of c.children) {
      if (li.tagName.toLowerCase() !== 'li') { const at = li.tagName.toLowerCase(); if (at === 'ul' || at === 'ol') list(li, at, pad + '  '); else walk({ childNodes: [li], ownerDocument: c.ownerDocument }, pad); continue; }
      i++;
      const mark = plain ? '' : t === 'ol' ? i + '. ' : '- ';
      const sub = pad + ' '.repeat(mark.length);
      const at = out.length;
      if (hasBlock(li)) walk(li, sub); else push(inline(li), sub);
      if (out.length > at) out[at] = pad + mark + out[at].slice(sub.length); else if (mark) continue;
      if (!hasBlock(li) && out[out.length - 1] === '') out.pop();
    }
    out.push('');
  };
  const table = (c, pad) => {
    const rows = [...c.querySelectorAll('tr')].filter((tr) => tr.closest('table') === c);
    const cap = c.querySelector('caption'); if (cap) push(wrap('**', inline(cap)), pad);
    const cells = rows.map((tr) => [...tr.children].map((td) => inline(td).replace(/\s+/g, ' ').trim()));
    const n = Math.max(0, ...cells.map((r) => r.length));
    if (!n) return;
    if (plain) { for (const r of cells) out.push(r.join(' ')); out.push(''); return; }
    const line = (r) => pad + '| ' + Array.from({ length: n }, (_, k) => (r[k] || '').replace(/\|/g, '\\|')).join(' | ') + ' |';
    out.push(line(cells[0]), pad + '|' + ' --- |'.repeat(n), ...cells.slice(1).map(line), '');
  };
  if (h1) { const v = inline(h1).replace(/\s+/g, ' ').trim(); if (v) out.push(plain ? v : '# ' + v, ''); }
  if (hasBlock(el)) walk(el); else push(inline(el));
  return out.join('\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/** Split converted text into parts at level-1 and level-2 headings. The parts are exact, touching substrings. */
export function splitBlocks(text, file) {
  if (/\.txt$/i.test(file)) return text.trim() ? [{ start: 0, end: text.length, text }] : [];
  const lines = text.split('\n');
  const starts = [0];
  let pos = 0;
  let fence = null;
  const rst = /\.rst$/i.test(file);
  const rule = (l) => /^(-{4,}|={4,})\s*$/.test(l || '');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(/^\s*(\x60{3,}|~{3,})/);
    if (m) fence = fence ? (line.trim().startsWith(fence) ? null : fence) : m[1];
    if (!fence && i > 0) {
      const mdHead = !rst && /^#{1,2} \S/.test(line);
      const rstHead = rst && rule(lines[i + 1]) && line.trim() && !rule(line) && !rule(lines[i - 1]);
      if ((mdHead || rstHead) && pos > 0) starts.push(pos);
    }
    pos += line.length + 1;
  }
  const blocks = [];
  for (let i = 0; i < starts.length; i++) {
    const end = i + 1 < starts.length ? starts[i + 1] : text.length;
    const body = text.slice(starts[i], end);
    if (body.trim()) blocks.push({ start: starts[i], end, text: body });
  }
  return blocks;
}

export function blockTitle(text, file) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < Math.min(lines.length, 8); i++) {
    const h = lines[i].match(/^#{1,6}\s+(.*)$/);
    if (h) return h[1].replace(/\s*\{[#/][^}]*\}\s*$/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_\x60\\]/g, '');
    if (/\.rst$/i.test(file) && /^(-{4,}|={4,}|~{4,})$/.test(lines[i + 1] || '')) return lines[i];
  }
  return lines[0] ? lines[0].replace(/<[^>]+>/g, '').slice(0, 70) : '(untitled)';
}

/** Licenses that permit a copy of the text. A resource with another license is a link only. */
export const OPEN = /^(CC0|CC BY(-SA|-NC|-NC-SA|-ND|-NC-ND)? ?\d|MIT|Apache|BSD|ISC|public domain|Open Government|Community Specification|PSF|GNU Free Documentation|Indonesian law)/i;

const dirJson = (rel) => { const d = path.join(ROOT, rel); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort().map((f) => [f, readJson(path.join(d, f))]) : []; };
/** All statistical series (research/series/*.json). A series id is unique. */
export function loadSeries() {
  const out = []; const seen = new Set();
  for (const [f, list] of dirJson('research/series')) for (const s of list) { if (seen.has(s.series_id)) { const m = 'duplicate series ' + s.series_id + ' in ' + f; if (process.env.TL_LAX) { console.warn('warning: ' + m); continue; } throw new Error(m); } seen.add(s.series_id); out.push(s); }
  return out;
}
/** The glossary (src/glossary/*.json): term -> definition. The first definition of a term wins. */
export function loadGlossary() {
  const out = {}; const low = new Set();
  for (const [, g] of dirJson('src/glossary')) for (const [k, v] of Object.entries(g)) { if (low.has(k.toLowerCase())) continue; low.add(k.toLowerCase()); out[k] = v; }
  return out;
}
/**
 * The word-for-word plan (research/verbatim/*.json): { sources, order, linkOnly }. Full text shows only for a resource
 * that is accessible, has an overall score of 90 or more and a license that permits a copy. The sections of the
 * learning order follow the chapters.
 */
export function loadVerbatim(resources) {
  const by = new Map(resources.map((r) => [r.id, r]));
  const cfg = { sources: [], order: [], linkOnly: {} };
  const chapters = fs.existsSync(path.join(ROOT, 'src/chapters')) ? fs.readdirSync(path.join(ROOT, 'src/chapters')).filter((f) => f.endsWith('.md')).sort().map((f) => f.replace(/^\d+-/, '').replace(/\.md$/, '')) : [];
  const ok = (rid) => { const r = by.get(rid); return r && r.access === 'open' && r.overall >= 90; };
  for (const [f, part] of dirJson('research/verbatim')) {
    for (const s of part.sources || []) {
      if (!by.has(s.resource_id)) throw new Error(f + ': source of an unknown resource ' + s.resource_id);
      if (!ok(s.resource_id)) continue;
      if (!OPEN.test(s.license || '')) throw new Error(f + ': license does not permit a copy: ' + s.resource_id + ' ' + s.license);
      cfg.sources.push(s);
    }
    for (const sec of part.order || []) { const blocks = sec.blocks.filter((b) => ok(b.split(':')[0])); if (blocks.length) cfg.order.push({ ...sec, blocks }); }
    for (const [rid, v] of Object.entries(part.linkOnly || {})) { if (!by.has(rid)) throw new Error(f + ': link-only note of an unknown resource ' + rid); cfg.linkOnly[rid] = v; }
  }
  const pos = (sec) => { const i = chapters.indexOf(sec.chapter); return i < 0 ? 999 : i; };
  cfg.order = cfg.order.map((s, i) => [s, i]).sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const withText = new Set(cfg.sources.map((s) => s.resource_id));
  for (const rid of Object.keys(cfg.linkOnly)) if (withText.has(rid) || !by.get(rid) || by.get(rid).overall < 90) delete cfg.linkOnly[rid];
  return cfg;
}

export const TYPES = 'paper article website docs book course video dataset standard law report tool'.split(' ');
export const REVIEWS = ['full', 'main parts', 'abstract only', 'search results only', 'public page only'];
const normQuote = (s) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();
/** The text of a saved copy in which a quote must occur. HTML loses its tags and the common entities. */
export function quoteText(file) {
  let text = fs.readFileSync(file, 'utf8');
  if (/\.x?html?$/.test(file)) text = text.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&nbsp;/g, ' ');
  return text;
}
/**
 * Check one resource record. Returns { errors, warnings, quotes } (quotes = number checked).
 * cache: the folder of the saved copies (cache/txt/...), or null to skip the quote check.
 */
export function validateRecord(r, cache) {
  const errors = [], warnings = [];
  const err = (m) => errors.push(r.id + ': ' + m);
  for (const k of ['id', 'title', 'type', 'url', 'area', 'review', 'review_note']) if (!r[k]) err('no ' + k);
  if (!TYPES.includes(r.type)) err('type ' + r.type);
  if (!REVIEWS.includes(r.review)) err('review ' + r.review);
  for (const k of ['credibility', 'relevancy', 'impact']) if (typeof r[k] !== 'number' || r[k] < 1 || r[k] > 100) err('bad ' + k);
  if (!ACCESS.includes(r.access)) err('access ' + r.access);
  if (r.access === 'paid' && r.free !== false) err('paid, so free must be false');
  if (r.access !== 'paid' && r.free === false) err('free is false, so access must be paid');
  if (r.access === 'paid' && r.review !== 'public page only' && r.review !== 'search results only') err('a paid resource is never read');
  if (r.access === 'open' && !['full', 'main parts', 'abstract only'].includes(r.review)) err('accessible, but review is "' + r.review + '". Read it, or set access to blocked or human with the reason');
  if (!Array.isArray(r.serves) || !r.serves.length) err('no serves');
  if (!r.evidence || !r.evidence.credibility || !r.evidence.relevancy || !r.evidence.impact) err('evidence is not complete');
  if (r.access === 'open' && (!Array.isArray(r.key_points) || r.key_points.length < 3)) warnings.push(r.id + ': fewer than 3 key points');
  let quotes = 0;
  if (cache) for (const q of r.quotes || []) {
    quotes++;
    const p = path.join(cache, q.file || ''), alt = path.join(ROOT, q.file || '');
    const file = fs.existsSync(p) && fs.statSync(p).isFile() ? p : fs.existsSync(alt) && fs.statSync(alt).isFile() ? alt : null;
    if (!file) { err('quote file not found: ' + q.file); continue; }
    if (!normQuote(quoteText(file)).includes(normQuote(q.text || ''))) err('quote is not in ' + q.file + ': "' + String(q.text).slice(0, 60) + '..."');
    if (String(q.text).split(/\s+/).length > 40) warnings.push(r.id + ': quote longer than 40 words');
  }
  return { errors, warnings, quotes };
}
/** Letters and digits only, for the proof that a conversion kept the words in their order. */
export const letters = (s) => (String(s).match(/[\p{L}\p{N}]+/gu) || []).join('');
