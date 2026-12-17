import { useId, useLayoutEffect, useRef, useState } from 'react';

export const RES = window.TL_RESOURCES;
export const READING = window.TL_READING;
export const SERIES = new Map((window.TL_SERIES || []).map((s) => [s.series_id, s]));
export const byId = new Map(RES.rows.map((r) => [r.id, r]));
export const AREA = {
  learnhow: 'How to learn', economy: 'Economics', statistics: 'Statistics', data: 'Data sets', market: 'The tutoring market',
  business: 'Business and starting up', marketing: 'Marketing and ads', sales: 'Sales and service', operations: 'Operations and supply chain',
  management: 'Management and leadership', skills: 'Working skills', law: 'Law, tax and money', bidding: 'Matching and maps',
  learning: 'Learning apps, games and exams', web: 'Web', server: 'Server, data and payments', mobile: 'Mobile apps and games', accountable: 'Accountable code and AI agents',
};
export const PARTS = { merah: ['Red', 'Think clearly'], biru: ['Navy', 'Run the business'], abu: ['Grey', 'Build the system'], akhir: ['', 'Numbers and method'] };
export const DEPTH = {
  full: 'Read in full', 'main parts': 'Main parts read', 'abstract only': 'Only the abstract was read',
  'search results only': 'Not opened, only search results seen', 'public page only': 'Paid, only its public page seen',
};
/** How a reader can get to a resource. All four kinds are in the table, with scores. */
export const ACCESS = {
  open: ['Accessible', 'Free, and the text opened.'],
  paid: ['Paid', 'It costs money. Listed only, not used.'],
  blocked: ['Blocked', 'Free for people, but the site refuses automatic requests. The scores are provisional.'],
  human: ['Needs a person', 'A person must sign in, pass a check or ask first, or the site does not permit AI tools. The scores are provisional.'],
};
export const DEPTH_RANK = { full: 0, 'main parts': 1, 'abstract only': 2, 'search results only': 3, 'public page only': 4 };

export const fmt = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const rp = (n) => (n < 0 ? '−' : '') + 'Rp ' + Math.abs(Math.round(n)).toLocaleString('id-ID');
export const pct = (v, d = 0) => fmt(v * 100, d) + '%';
export const compact = (v) => { const a = Math.abs(v); return a >= 1e12 ? fmt(v / 1e12, 1) + 'T' : a >= 1e9 ? fmt(v / 1e9, 1) + 'B' : a >= 1e6 ? fmt(v / 1e6, 1) + 'M' : a >= 1e4 ? fmt(v / 1e3, 1) + 'K' : fmt(v, a < 10 && v % 1 ? 1 : 0); };
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const scale = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);
export function ticks(min, max, n = 5) {
  const span = max - min || 1;
  const p = Math.pow(10, Math.floor(Math.log10(span / n)));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => span / s <= n) || p * 10;
  const out = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) out.push(Math.round(v * 1e6) / 1e6 + 0);
  return out;
}
/** A repeatable random source, so that a simulation shows the same picture for the same inputs. */
export function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
export const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

const loading = new Map();
/** Load a data script one time. A script tag works from a server and from file://. */
export function loadScript(src) {
  if (!loading.has(src)) loading.set(src, new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src + '?v=' + (document.body.dataset.v || '');
    s.onload = () => ok(); s.onerror = () => { loading.delete(src); s.remove(); no(new Error('could not load ' + src)); };
    document.head.appendChild(s);
  }));
  return loading.get(src);
}

export function useWidth(first = 640) {
  const ref = useRef(null);
  const [w, setW] = useState(first);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const set = () => setW(Math.max(240, Math.round(el.getBoundingClientRect().width)));
    const ro = new ResizeObserver(set); ro.observe(el); set();
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export function Slider({ label, value, min, max, step = 1, onChange, show, id }) {
  return (
    <label className="slider">
      <span>{label}</span><output>{show ? show(value) : fmt(value, 2)}</output>
      <input type="range" data-testid={id} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={String(show ? show(value) : value)} />
    </label>
  );
}
export function Choice({ label, value, options, onChange, id }) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {label && <span>{label}</span>}
      <div>{options.map(([v, t]) => <button type="button" key={String(v)} aria-pressed={v === value} onClick={() => onChange(v)} data-testid={id && id + '-' + v}>{t}</button>)}</div>
    </div>
  );
}
export const Check = ({ label, value, onChange, id }) => <label className="check"><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} data-testid={id} /><span>{label}</span></label>;

/** The frame of each interactive part: a question, the controls, the picture and the result in words. */
export function Bench({ id, title, lead, controls, out, note, children }) {
  return (
    <section className="bench" data-testid={'widget-' + id} aria-label={title}>
      <h4>{title}</h4>
      {lead && <p className="bench-lead">{lead}</p>}
      <div className={'bench-grid' + (controls ? '' : ' one')}>
        {controls && <div className="controls">{controls}</div>}
        <div className="bench-pic">{children}</div>
      </div>
      {out && <div className="bench-out" data-testid={id + '-out'}>{out}</div>}
      {note && <p className="bench-note">{note}</p>}
    </section>
  );
}

/** Axes, grid and scales for a small chart. The picture has the real pixel width, so the text stays readable on a phone. */
export function Plot({ h = 300, xd, yd, xl, yl, xf = compact, yf = compact, label, m: m0, xt, yt, children, onMove, onLeave }) {
  const [ref, W] = useWidth();
  const id = 'p' + useId().replace(/[^a-z0-9]/gi, '');
  const m = { l: 46, r: 14, t: yl ? 26 : 12, b: xl ? 44 : 26, ...m0 };
  const x = scale(xd[0], xd[1], m.l, W - m.r), y = scale(yd[0], yd[1], h - m.b, m.t);
  const move = onMove && ((e) => { const b = e.currentTarget.getBoundingClientRect(); onMove(scale(m.l, W - m.r, xd[0], xd[1])(clamp(e.clientX - b.left, m.l, W - m.r)), scale(h - m.b, m.t, yd[0], yd[1])(e.clientY - b.top)); });
  return (
    <div className="plot" ref={ref}>
      <svg width={W} height={h} role="img" aria-label={label} onPointerMove={move} onPointerDown={move} onPointerLeave={onLeave}>
        <defs><clipPath id={id}><rect x={m.l} y={m.t - 1} width={Math.max(0, W - m.l - m.r)} height={h - m.t - m.b + 2} /></clipPath></defs>
        {yt !== null && (yt || ticks(yd[0], yd[1], h < 200 ? 3 : 5)).map((t) => <g key={'y' + t}><line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} className="grid" /><text x={m.l - 7} y={y(t) + 4} textAnchor="end" className="tick">{yf(t)}</text></g>)}
        {xt !== null && (xt || ticks(xd[0], xd[1], W < 420 ? 4 : 7)).map((t) => <text key={'x' + t} x={x(t)} y={h - m.b + 17} textAnchor="middle" className="tick">{xf(t)}</text>)}
        <line x1={m.l} x2={W - m.r} y1={y(Math.max(yd[0], Math.min(0, yd[1])))} y2={y(Math.max(yd[0], Math.min(0, yd[1])))} className="base" />
        {yl && <text x={2} y={12} className="axis">{yl}</text>}
        {xl && <text x={W - m.r} y={h - 8} textAnchor="end" className="axis">{xl}</text>}
        {children({ x, y, W, H: h, m, clip: 'url(#' + id + ')', left: m.l, right: W - m.r, top: m.t, bottom: h - m.b })}
      </svg>
    </div>
  );
}
export const path = (pts) => pts.map(([a, b], i) => (i ? 'L' : 'M') + a.toFixed(1) + ',' + b.toFixed(1)).join('');
export const Legend = ({ items }) => <ul className="legend">{items.map(([c, t, kind]) => <li key={t}><i className={kind || 'sq'} style={{ '--k': c }} />{t}</li>)}</ul>;

/** Ranked horizontal bars with the value at the end. rows: [label, value, colour?, note?] */
export function Bars({ rows, f = fmt, max, label }) {
  const top = max || Math.max(...rows.map((r) => Math.abs(r[1])), 1e-9);
  return (
    <div className="bars" role="table" aria-label={label}>
      {rows.map(([l, v, c, note], i) => (
        <div key={l + i} role="row"><span role="cell">{l}{note && <small>{note}</small>}</span><span role="cell"><i style={{ width: Math.max(0, (Math.abs(v) / top) * 100) + '%', background: c || 'var(--c1)' }} /><b>{f(v)}</b></span></div>
      ))}
    </div>
  );
}
