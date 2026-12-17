// Draw a word-for-word text. The words do not change: "Exact source text" always shows the characters of the file.
import { marked } from 'marked';

const KEEP = new Set('p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd table thead tbody tfoot tr td th caption pre code em strong b i u s sup sub blockquote hr br a span div figure figcaption kbd samp var abbr details summary mark small del ins q cite dfn section aside'.split(' '));
const KILL = new Set('script style iframe object embed template noscript form input textarea select button video audio link meta base svg math'.split(' '));

const args = (s) => [...s.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1] ?? m[2] ?? '');
/** The macros of MDN become the words that MDN shows for them. */
function mdn(md) {
  return md
    .replace(/\{\{\s*([A-Za-z_-]+)\s*(?:\(([^{}]*)\))?\s*\}\}/g, (all, name, raw = '') => {
      const a = args(raw), n = name.toLowerCase();
      if (n === 'glossary') return a[1] || a[0] || '';
      if (n === 'htmlelement' || n === 'svgelement') return '`<' + (a[1] || a[0]).replace(/[<>]/g, '') + '>`';
      if (/^(cssxref|domxref|jsxref|httpheader|httpmethod|httpstatus|htmlattrxref|csp|rfc|httpversion|svgattr|webextapiref)$/.test(n)) return n === 'rfc' ? 'RFC ' + (a[0] || raw) : '`' + (a[1] || a[0] || raw.trim()) + '`';
      if (n === 'embedlivesample' || n === 'embedghlivesample' || n === 'embedyoutube') return '\n\n*[a live sample shows here on the MDN page]*\n\n';
      if (n === 'optional_inline') return '(optional)';
      if (n === 'deprecated_inline') return '(deprecated)';
      if (n === 'experimental_inline') return '(experimental)';
      return /^[a-z_-]+$/i.test(name) && /[A-Z]/.test(name) ? '' : all;
    })
    .replace(/^(\s*)- : /gm, '$1- ');
}
function mdx(md) {
  let fence = false;
  return md.split('\n').filter((l) => {
    if (/^\s*(`{3,}|~{3,})/.test(l)) fence = !fence;
    return fence || !/^import\s.+\sfrom\s+["'].+["'];?\s*$/.test(l);
  }).map((l) => l.replace(/\s*\{\/\*.*?\*\/\}\s*$/, '').replace(/\s*\{#[\w-]+\}\s*$/, '')).join('\n')
    .replace(/<(Illustration|Diagram)\b[^>]*?alt=["{']+([^"}']+)["}'][^>]*\/?>/g, (m, t, alt) => '\n\n*[image: ' + alt + ']*\n\n');
}
const admonition = (md) => md
  .replace(/^(\s*)> \[!(\w+)\][ \t]*(.*)$/gm, (m, sp, k, rest) => sp + '> **' + k[0] + k.slice(1).toLowerCase() + '**' + (rest ? ' ' + rest : '\n' + sp + '>'))
  .replace(/^:::\s*([a-z]+)(?:\[([^\]]*)\]|[ \t]+(.+))?\s*$/gm, (m, k, t1, t2) => '\n**' + (t1 || t2 || k[0].toUpperCase() + k.slice(1)) + '**\n')
  .replace(/^:::\s*$/gm, '');

/** reStructuredText (the Godot manual) to Markdown, for display only. */
export function rstToMd(src) {
  const inline = (s) => s
    .replace(/``([^`]+)``/g, (m, c) => '\u{1}' + c + '\u{1}')
    .replace(/:(?:ref|doc|download|term):`([^`<]+?)\s*<[^>]+>`/g, '$1')
    .replace(/:(?:ref|doc|download):`([^`]+)`/g, (m, t) => t.replace(/^(doc|class)_/, '').replace(/_/g, ' '))
    .replace(/:[a-z]+:`([^`]+)`/g, '\u{1}$1\u{1}')
    .replace(/`([^`<]+?)\s*<(https?:[^>]+)>`__?/g, '[$1]($2)')
    .replace(/`([^`]+)`__?/g, '$1')
    .replace(/\|([A-Za-z][\w -]*)\|/g, '$1')
    .replace(/\u{1}/gu, '`');
  const lines = src.split('\n');
  const out = [];
  const levels = [];
  const ind = (l) => l.match(/^\s*/)[0].length;
  const body = (i, base) => { let j = i; const got = []; while (j < lines.length && (!lines[j].trim() || ind(lines[j]) > base)) got.push(lines[j++]); while (got.length && !got[got.length - 1].trim()) { got.pop(); j--; } const n = Math.min(...got.filter((l) => l.trim()).map(ind), 99); return [got.map((l) => l.slice(n === 99 ? 0 : n)), j]; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], next = lines[i + 1] || '';
    if (l.trim() && /^([=\-~^"'.#*+])\1{3,}\s*$/.test(next) && !/^\s/.test(l) && !/^\.\. /.test(l)) {
      const ch = next[0]; if (!levels.includes(ch)) levels.push(ch);
      out.push('', '#'.repeat(Math.min(6, levels.indexOf(ch) + 1)) + ' ' + inline(l.trim()), ''); i++; continue;
    }
    const d = l.match(/^(\s*)\.\. ([\w-]+)::\s*(.*)$/);
    if (d) {
      const [, sp, kind, arg] = d; const [b, j] = body(i + 1, sp.length); i = j - 1;
      const opt = b.findIndex((x) => !/^:[\w-]+:/.test(x)); const rest = (opt < 0 ? [] : b.slice(opt));
      while (rest.length && !rest[0].trim()) rest.shift();
      if (/^(code-block|code|code-tab|parsed-literal)$/.test(kind)) out.push('', '```', ...rest, '```', '');
      else if (/^(image|figure|video)$/.test(kind)) out.push('', '*[' + kind + ': ' + ((b.find((x) => /^:alt:/.test(x)) || '').replace(/^:alt:\s*/, '') || arg.split('/').pop()) + ']*', '', ...rstToMd(rest.join('\n')).split('\n'), '');
      else if (kind === 'tabs' || kind === 'only' || kind === 'container' || kind === 'list-table' || kind === 'rst-class') out.push(...rstToMd(rest.join('\n')).split('\n'));
      else if (kind === 'toctree' || kind === 'index' || kind === 'meta') { /* navigation only */ }
      else out.push('', ...('**' + kind[0].toUpperCase() + kind.slice(1) + '** ' + arg + '\n\n' + rstToMd(rest.join('\n'))).split('\n').map((x) => '> ' + x), '');
      continue;
    }
    if (/^\s*\.\. (_[^:]+:|[^:]*$)/.test(l) || /^:[\w_]+:/.test(l)) continue;
    if (/::\s*$/.test(l) && l.trim() !== '::') { const [b, j] = body(i + 1, ind(l)); out.push(inline(l.replace(/::\s*$/, ':'))); if (b.some((x) => x.trim())) { out.push('', '```', ...b.filter((x, k) => k || x.trim()), '```', ''); i = j - 1; } continue; }
    out.push(inline(l.replace(/^(\s*)#\. /, '$11. ')));
  }
  return out.join('\n');
}

const cache = new Map();
export function toHtml(text, src, key) {
  if (key && cache.has(key)) return cache.get(key);
  let md = text;
  if (src.format === 'rst') md = rstToMd(md);
  else if (src.format === 'txt') md = '```\n' + md + '\n```';
  else if (src.format === 'md' || src.format === 'mdx') md = admonition(mdx(mdn(md)));
  // Event handler attributes go before the parse: the browser reports each one as a policy violation, even in a parsed copy.
  const raw = marked.parse(md, { async: false }).replace(/<[a-zA-Z][^>]*>/g, (tag) => tag.replace(/\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ''));
  const doc = new DOMParser().parseFromString(raw, 'text/html');
  const clean = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 8) { c.remove(); continue; }
      if (c.nodeType !== 1) continue;
      const t = c.tagName.toLowerCase();
      if (KILL.has(t)) { c.remove(); continue; }
      if (t === 'img') {
        const local = src.images && src.images[c.getAttribute('src')];
        const alt = c.getAttribute('alt') || '';
        const e = doc.createElement(local ? 'img' : 'span');
        if (local) { e.setAttribute('src', 'data/img/' + local); e.setAttribute('alt', alt); e.setAttribute('loading', 'lazy'); } else { e.className = 'imgalt'; e.textContent = '[image: ' + (alt || 'no description') + ']'; }
        c.replaceWith(e); continue;
      }
      clean(c);
      if (!KEEP.has(t)) { c.replaceWith(...c.childNodes); continue; }
      const href = c.getAttribute('href');
      for (const a of [...c.attributes]) if (!/^(title|colspan|rowspan|start|lang)$/.test(a.name)) c.removeAttribute(a.name);
      if (t === 'a' && href) {
        let u = src.source_url; try { u = new URL(href, src.source_url).href; } catch { /* keep the page */ }
        if (/^https?:/.test(u)) { c.setAttribute('href', u); c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener noreferrer'); }
      }
      if (t === 'table') { const w = doc.createElement('div'); w.className = 'scrollx'; c.replaceWith(w); w.appendChild(c); }
    }
  };
  clean(doc.body);
  const html = doc.body.innerHTML;
  if (key) cache.set(key, html);
  return html;
}
