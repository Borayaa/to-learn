// Tab 2 (word for word) and tab 3 (in learning order). The words of each source show unchanged.
import { useEffect, useMemo, useState } from 'react';
import { byId, fmt, loadScript } from '../lib.jsx';
import { toHtml } from '../render.js';
import { CHAPTERS, chapterById } from './common.jsx';

const V = window.TL_VERBATIM || { order: [], linkOnly: {}, have: [] };

/** Load the texts of some resources (one script each). Returns the loaded ones and an error, if any. */
export function useTexts(rids) {
  const key = [...new Set(rids)].sort().join(',');
  const [, bump] = useState(0);
  const [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    const need = key ? key.split(',').filter((r) => !(window.TL_V && window.TL_V[r])) : [];
    if (need.length) Promise.all(need.map((r) => loadScript('data/v/' + r + '.js'))).then(() => live && bump((n) => n + 1), (e) => live && setErr(e.message));
    return () => { live = false; };
  }, [key]);
  return [window.TL_V || {}, err];
}

/** Find a part by id in the loaded texts: its text and its source file. */
function partOf(tv, id) {
  const rid = id.split(':')[0];
  const e = tv[rid];
  if (!e) return null;
  const b = e.blocks.find((x) => x.id === id);
  return b ? { b, src: e.sources[b.s], rid } : null;
}

const anchor = (id) => 'part-' + id.replace(/[^a-zA-Z0-9_-]/g, '_');

export function Part({ b, src, exact, showSource }) {
  const html = useMemo(() => (exact ? '' : toHtml(b.text, src, b.id)), [b, src, exact]);
  return (
    <section className="vpart" id={anchor(b.id)} aria-label={b.title} data-testid="vpart">
      {showSource && <p className="vpart-src">From <a href={src.source_url} target="_blank" rel="noopener noreferrer">{src.title}</a>. {src.attribution} License: <a href={src.license_url} target="_blank" rel="noopener noreferrer">{src.license}</a>.</p>}
      {exact ? <pre className="exact" data-testid="exact">{b.text}</pre> : <div className="vtext" dangerouslySetInnerHTML={{ __html: html }} />}
    </section>
  );
}

function SourceHead({ s }) {
  return (
    <header className="vsrc">
      <h3>{s.title}</h3>
      <p>
        {s.attribution} License: <a href={s.license_url} target="_blank" rel="noopener noreferrer">{s.license}</a>.{' '}
        Source: <a href={s.source_url} target="_blank" rel="noopener noreferrer">{s.source_url.replace(/^https?:\/\//, '').slice(0, 80)}</a>.
        {s.pages_note ? ' ' + s.pages_note : ''}
        {s.format === 'html' || s.format === 'htm' ? ' The page was converted from HTML to Markdown for display: menus and buttons are left out, the words are the same.' : ''}
      </p>
    </header>
  );
}

function LinkOnly() {
  const list = Object.entries(V.linkOnly).map(([rid, why]) => [byId.get(rid), why]).filter(([r]) => r).sort((a, b) => b[0].overall - a[0].overall);
  if (!list.length) return null;
  return (
    <section className="linkonly" data-testid="linkonly">
      <h2>At 90 or more, but link only</h2>
      <p>These resources score 90 or more, but their license does not permit a copy. Read them at the source.</p>
      <ul>
        {list.map(([r, why]) => (
          <li key={r.id}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> (overall {fmt(r.overall, 1)}). {why} <a href={'#r/' + r.id}>Row in tab 1</a></li>
        ))}
      </ul>
    </section>
  );
}

export function VerbatimView({ sub }) {
  const have = V.have.map((h) => ({ ...h, r: byId.get(h.rid) })).filter((h) => h.r).sort((a, b) => b.r.overall - a.r.overall);
  const sel = have.find((h) => h.rid === sub);
  const [tv, err] = useTexts(sel ? [sel.rid] : []);
  const [exact, setExact] = useState(false);
  const e = sel && tv[sel.rid];
  return (
    <article className="verbatim" data-testid="verbatim">
      <h1 tabIndex={-1}>Word for word</h1>
      <p>
        These {have.length} resources score 90 or more, we read them, and their license permits a copy. Their texts show here as the authors
        wrote them: nothing is shortened or paraphrased. Each text keeps its own license and author.
      </p>
      <div className="vgrid">
        <nav className="vlist" aria-label="Resources with full text">
          <details open={!sel} className="vlist-d">
            <summary>{sel ? 'Choose another resource' : 'Resources with full text'} ({have.length})</summary>
            <ol>
              {have.map((h) => (
                <li key={h.rid} className={h.rid === sub ? 'on' : ''}>
                  <a href={'#verbatim/' + h.rid} aria-current={h.rid === sub ? 'page' : undefined} data-testid={'v-' + h.rid}>
                    <span>{h.r.title}</span><small>{h.parts} parts, {h.licenses.join(', ')}, overall {fmt(h.r.overall, 1)}</small>
                  </a>
                </li>
              ))}
            </ol>
          </details>
        </nav>
        <div className="vmain">
          {!sel && (sub ? <p className="failed">There is no full text of "{sub}".</p> : <p className="muted">Choose a resource in the list.</p>)}
          {!sel && <LinkOnly />}
          {sel && (
            <>
              <h2>{sel.r.title}</h2>
              <p className="muted">{[sel.r.authors, sel.r.year].filter(Boolean).join(', ')}. <a href={sel.r.url} target="_blank" rel="noopener noreferrer">The resource</a>. <a href={'#r/' + sel.rid}>Row in tab 1</a>.</p>
              <label className="check exact-t">
                <input type="checkbox" checked={exact} onChange={(ev) => setExact(ev.target.checked)} data-testid="exact-toggle" />
                <span>Exact source text (the characters of the saved file; for an HTML page, its text after conversion)</span>
              </label>
              {err && <p className="failed">{err}</p>}
              {!e && !err && <p className="muted">The text loads.</p>}
              {e && e.sources.map((s, k) => (
                <section key={k} className="vsource">
                  <SourceHead s={s} />
                  {e.blocks.filter((b) => b.s === k).map((b) => <Part key={b.id} b={b} src={s} exact={exact} />)}
                </section>
              ))}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export function OrderView({ sub }) {
  const n = Math.max(0, Math.min(V.order.length - 1, Number(sub) || 0));
  const sec = V.order[n];
  const [tv, err] = useTexts(sec ? sec.blocks.map((id) => id.split(':')[0]) : []);
  const [exact, setExact] = useState(false);
  const ch = sec && chapterById.get(sec.chapter);
  let last = '';
  return (
    <article className="order" data-testid="order">
      <h1 tabIndex={-1}>In learning order</h1>
      <p>
        The same texts as in tab 2, without a change of words, but in the order that is easiest to learn from. The sections follow the
        chapters of the reading. Each part names its source, author and license.
      </p>
      {!V.order.length ? <p className="muted">No word-for-word texts in this build.</p> : (
        <div className="vgrid">
          <nav className="vlist" aria-label="Sections">
            <details open={!sub} className="vlist-d">
              <summary>Sections ({V.order.length})</summary>
              <ol>
                {V.order.map((s, k) => (
                  <li key={k} className={k === n ? 'on' : ''}>
                    <a href={'#order/' + k} aria-current={k === n ? 'page' : undefined} data-testid={'o-' + k}><span>{s.heading}</span><small>{s.blocks.length} parts</small></a>
                  </li>
                ))}
              </ol>
            </details>
          </nav>
          <div className="vmain">
            <h2>{sec.heading}</h2>
            {sec.why && <p>{sec.why}</p>}
            {ch && <p>For the chapter <a href={'#read/' + ch.id}>{ch.title}</a>.</p>}
            <label className="check exact-t"><input type="checkbox" checked={exact} onChange={(ev) => setExact(ev.target.checked)} /><span>Exact source text</span></label>
            {err && <p className="failed">{err}</p>}
            {sec.blocks.map((id) => {
              const p = partOf(tv, id);
              if (!p) return <p key={id} className="muted">The part {id} loads.</p>;
              const head = p.src.file !== last; last = p.src.file;
              return <Part key={id} b={p.b} src={p.src} exact={exact} showSource={head} />;
            })}
            <nav className="prevnext" aria-label="Previous and next section">
              {n > 0 ? <a href={'#order/' + (n - 1)}>Previous: {V.order[n - 1].heading}</a> : <span />}
              {n < V.order.length - 1 ? <a href={'#order/' + (n + 1)}>Next: {V.order[n + 1].heading}</a> : <span />}
            </nav>
          </div>
        </div>
      )}
      {CHAPTERS.length === 0 && null}
    </article>
  );
}
