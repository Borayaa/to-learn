// Tab 1: every resource that we reviewed, of all four kinds of access, with its scores.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ACCESS, AREA, DEPTH, DEPTH_RANK, RES, fmt, loadScript } from '../lib.jsx';
import { Score, accessName, depthName, provisional } from './common.jsx';

/** The details (review note, evidence, key points) are large, so they load when the tab opens. */
export function useDetails() {
  const [d, set] = useState(() => window.TL_DETAILS || null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (d) return;
    loadScript('data/details.js').then(() => set(window.TL_DETAILS || {}), (e) => setErr(e.message));
  }, [d]);
  return [d, err];
}

const ROWS = RES.rows;
const TYPES = [...new Set(ROWS.map((r) => r.type))].sort();
const AREAS = [...new Set(ROWS.map((r) => r.area))].sort((a, b) => (AREA[a] || a).localeCompare(AREA[b] || b));
const SORTS = [['overall', 'Overall'], ['r', 'Relevancy'], ['c', 'Credibility'], ['i', 'Impact'], ['year', 'Year'], ['title', 'Title']];
const START = { access: '', area: '', type: '', depth: '', min: 0, q: '', sort: 'overall' };

export function filterRows(rows, f) {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const out = rows.filter((r) => (!f.access || r.access === f.access) && (!f.area || r.area === f.area) && (!f.type || r.type === f.type) &&
    (!f.depth || r.review === f.depth) && r.overall >= f.min &&
    words.every((w) => (r.title + ' ' + r.authors + ' ' + r.id + ' ' + (AREA[r.area] || '') + ' ' + (r.year || '')).toLowerCase().includes(w)));
  const k = f.sort;
  return out.sort((a, b) => (k === 'title' ? a.title.localeCompare(b.title) : (b[k] || 0) - (a[k] || 0)) || b.overall - a.overall || a.id.localeCompare(b.id));
}

export function Details({ r, d }) {
  if (!d) return <p className="muted">The details load.</p>;
  const x = d[r.id];
  if (!x) return <p className="muted">No details for this resource.</p>;
  return (
    <div className="details" data-testid={'details-' + r.id}>
      <p><a href={r.url} target="_blank" rel="noopener noreferrer">Open the resource</a> (a new tab). {depthName(r.review)}. {ACCESS[r.access] ? ACCESS[r.access][1] : ''}</p>
      {x.serves.length > 0 && <p><b>It serves:</b> {x.serves.join('; ')}.</p>}
      {x.note && <p><b>Review note:</b> {x.note}</p>}
      <dl className="evidence">
        <dt>Relevancy {r.r}</dt><dd>{x.evidence.relevancy || 'no note'}</dd>
        <dt>Credibility {r.c}</dt><dd>{x.evidence.credibility || 'no note'}</dd>
        <dt>Impact {r.i}</dt><dd>{x.evidence.impact || 'no note'}</dd>
      </dl>
      {x.license && <p><b>License:</b> {x.license}</p>}
      {x.price && <p><b>Price:</b> {x.price}</p>}
      {x.points.length > 0 && <><p><b>Key points</b></p><ul>{x.points.map((p, i) => <li key={i}>{p}</li>)}</ul></>}
    </div>
  );
}

export function ResourcesView({ rid }) {
  const [f, setF] = useState(START);
  const [openId, setOpen] = useState(rid || '');
  const [d] = useDetails();
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const rows = useMemo(() => filterRows(ROWS, f), [f]);
  const count = (a) => ROWS.filter((r) => r.access === a).length;
  const yourself = ROWS.filter((r) => r.access === 'blocked' || r.access === 'human').slice(0, 10);
  const focused = useRef(false);
  useEffect(() => {
    if (!rid) return;
    setF(START); setOpen(rid); focused.current = false;
  }, [rid]);
  useEffect(() => {
    if (!rid || focused.current) return;
    const el = document.getElementById('row-' + rid);
    if (el) { focused.current = true; el.scrollIntoView({ block: 'center' }); const b = el.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  });
  const known = !rid || ROWS.some((r) => r.id === rid);
  return (
    <article className="resources" data-testid="resources">
      <h1 tabIndex={-1}>All resources</h1>
      <p>
        We reviewed {fmt(ROWS.length)} resources: papers, books, courses, official documents, data sets and tools. Each one has three
        scores from 1 to 100. Relevancy says how much a person who runs and builds a small tutoring marketplace needs it. Credibility says how
        far you can trust it. Impact says how much it shaped its field in the world.
      </p>
      <p className="formula">Overall = 0.5 × relevancy + 0.3 × credibility + 0.2 × impact</p>
      <h2>Four kinds of access</h2>
      <p>Every resource is in the table below, also when we could not read it. Press a kind to show only that kind.</p>
      <ul className="kinds" data-testid="kinds">
        {Object.entries(ACCESS).map(([k, [name, what]]) => (
          <li key={k} className={'kind-' + k}>
            <button type="button" aria-pressed={f.access === k} onClick={() => set('access')(f.access === k ? '' : k)} data-testid={'kind-' + k}>
              <b>{name}</b> <span className="n">{count(k)}</span>
            </button>
            <span>{what}</span>
          </li>
        ))}
      </ul>
      <p className="muted">The scores of paid and blocked resources, and of those that need a person, are provisional: they rest on public information such as an abstract, a citation count or a catalogue page.</p>
      {!known && <p className="failed">The resource "{rid}" is not in the table.</p>}

      <section className="yourself" aria-label="Open these yourself" data-testid="yourself">
        <h2>Open these yourself</h2>
        <p>
          These free resources have high scores, but we could not read them: the site refused our automatic request, or a person must
          act first. You can open them in a browser. If you read one, hand over what you learned, and its scores can stop being provisional.
        </p>
        <ol>
          {yourself.map((r) => (
            <li key={r.id}>
              <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> ({accessName(r.access)}, overall {fmt(r.overall, 1)}, provisional).{' '}
              {d && d[r.id] && d[r.id].note ? <small className="why">{d[r.id].note}</small> : null}{' '}
              <a href={'#r/' + r.id}>Row in the table</a>
            </li>
          ))}
        </ol>
      </section>

      <section className="filters" aria-label="Filters">
        <label>Access<select value={f.access} onChange={(e) => set('access')(e.target.value)} data-testid="f-access"><option value="">All kinds</option>{Object.entries(ACCESS).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label>Area<select value={f.area} onChange={(e) => set('area')(e.target.value)} data-testid="f-area"><option value="">All areas</option>{AREAS.map((a) => <option key={a} value={a}>{AREA[a] || a}</option>)}</select></label>
        <label>Type<select value={f.type} onChange={(e) => set('type')(e.target.value)} data-testid="f-type"><option value="">All types</option>{TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
        <label>Review<select value={f.depth} onChange={(e) => set('depth')(e.target.value)} data-testid="f-depth"><option value="">Any depth</option>{Object.keys(DEPTH_RANK).map((k) => <option key={k} value={k}>{DEPTH[k]}</option>)}</select></label>
        <label className="f-min">Overall at least <output>{f.min}</output><input type="range" min="0" max="100" step="5" value={f.min} onChange={(e) => set('min')(Number(e.target.value))} data-testid="f-min" /></label>
        <label>Sort by<select value={f.sort} onChange={(e) => set('sort')(e.target.value)} data-testid="f-sort">{SORTS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="f-q">Search<input type="search" value={f.q} onChange={(e) => set('q')(e.target.value)} placeholder="Title, author or year" data-testid="f-q" /></label>
        <button type="button" onClick={() => setF(START)} data-testid="f-reset">Clear the filters</button>
      </section>
      <p aria-live="polite" className="shown" data-testid="shown">{rows.length} of {ROWS.length} resources shown.</p>

      <div className="tablebox">
        <table className="rtable" data-testid="rtable">
          <thead>
            <tr><th scope="col">Resource</th><th scope="col">Area and type</th><th scope="col">Access</th><th scope="col">Review</th><th scope="col" className="num">Relevancy</th><th scope="col" className="num">Credibility</th><th scope="col" className="num">Impact</th><th scope="col" className="num">Overall</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Fragment key={r.id}>
                <tr id={'row-' + r.id} className={'acc-' + r.access + (openId === r.id ? ' open' : '')} data-testid="row" data-access={r.access}>
                  <td className="t">
                    <button type="button" aria-expanded={openId === r.id} aria-controls={'det-' + r.id} onClick={() => setOpen(openId === r.id ? '' : r.id)}>{r.title}</button>
                    <small>{[r.authors, r.year].filter(Boolean).join(', ')}</small>
                  </td>
                  <td data-k="Area">{AREA[r.area] || r.area}<small>{r.type}</small></td>
                  <td data-k="Access"><span className={'acc acc-' + r.access}>{accessName(r.access)}</span></td>
                  <td data-k="Review">{depthName(r.review)}</td>
                  <td className="num" data-k="Relevancy">{r.r}</td>
                  <td className="num" data-k="Credibility">{r.c}</td>
                  <td className="num" data-k="Impact">{r.i}</td>
                  <td className="num" data-k="Overall"><Score r={r} /></td>
                </tr>
                {openId === r.id && <tr className="det" id={'det-' + r.id}><td colSpan={8}><Details r={r} d={d} /></td></tr>}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

    </article>
  );
}

export { provisional };
