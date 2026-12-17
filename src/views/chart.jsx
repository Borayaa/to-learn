// A chart of real statistical series (":::chart a+b" in a chapter). Series with the same unit share one picture.
import { Bars, Legend, Plot, SERIES, byId, compact, fmt, path } from '../lib.jsx';

/** A point's x as a number: a year, a year and month (2024-03), or the position in the list. */
export function xValue(x, i) {
  const s = String(x).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/);
  if (m) return Number(m[1]) + (Number(m[2]) - 1) / 12;
  m = s.match(/^(\d{4})\s*[Qq]([1-4])$/);
  if (m) return Number(m[1]) + (Number(m[2]) - 1) / 4;
  const n = Number(s);
  return Number.isFinite(n) ? n : i;
}
const COLOURS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];

const isTime = (x) => /^\d{4}(-\d{1,2}(-\d{1,2})?|\s*[Qq][1-4])?$/.test(String(x).trim());
const isNum = (x) => String(x).trim() !== '' && Number.isFinite(Number(x));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Ticks for a time axis: whole years, or months when the span is short. */
export function timeTicks(x0, x1, fine) {
  const span = x1 - x0;
  if (!fine || span > 3) {
    const step = Math.max(1, Math.ceil(span / 7));
    const out = [];
    for (let v = Math.ceil(x0 - 1e-9); v <= x1 + 1e-9; v += step) out.push(v);
    return out.length ? out : [Math.round(x0)];
  }
  const months = Math.round(span * 12);
  const step = months <= 8 ? 1 : months <= 18 ? 3 : 6;
  const out = [];
  for (let m = Math.ceil(x0 * 12 - 1e-6); m <= x1 * 12 + 1e-6; m++) if (m % step === 0) out.push(m / 12);
  return out;
}
export const timeLabel = (v, fine) => { const y = Math.floor(v + 1e-9), m = Math.round((v - y) * 12); return fine ? MONTHS[m] + ' ' + y : String(y); };

function CategoryGroup({ list, first }) {
  const rows = list.flatMap((s, k) => s.points.map((p) => [String(p.x) + (list.length > 1 ? ' (' + s.title + ')' : ''), p.y, COLOURS[(first + k) % COLOURS.length]]));
  return (
    <figure className="chart">
      <p className="chart-unit">{list[0].unit}</p>
      <Bars rows={rows} f={(v) => fmt(v, 2)} label={'Chart: ' + list.map((s) => s.title).join('; ') + '. Unit: ' + list[0].unit} />
    </figure>
  );
}

function Group({ list, first }) {
  const all = list.flatMap((s) => s.points.map((p) => p.x));
  if (!all.every((x) => isTime(x) || isNum(x))) return <CategoryGroup list={list} first={first} />;
  const time = all.every(isTime) && all.some((x) => /^\d{4}/.test(String(x)));
  const fine = time && all.some((x) => /[-Qq]/.test(String(x)));
  const pts = list.map((s) => s.points.map((p, i) => [xValue(p.x, i), p.y, p.x]).sort((a, b) => a[0] - b[0]));
  const xs = pts.flat().map((p) => p[0]), ys = pts.flat().map((p) => p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs);
  if (x0 === x1) { x0 -= time && fine ? 1 / 12 : 1; x1 += time && fine ? 1 / 12 : 1; }
  let y0 = Math.min(0, ...ys), y1 = Math.max(0, ...ys);
  if (y0 === y1) y1 = y0 + 1;
  y1 += (y1 - y0) * 0.06;
  const unit = list[0].unit;
  const title = list.map((s) => s.title).join('; ');
  return (
    <figure className="chart">
      <Plot h={260} xd={[x0, x1]} yd={[y0, y1]} yl={unit} m={{ l: 52 }}
        xf={time ? (v) => timeLabel(v, fine) : compact} xt={time ? timeTicks(x0, x1, fine) : undefined}
        label={'Chart: ' + title + '. Unit: ' + unit}>
        {({ x, y, clip }) => list.map((s, k) => {
          const line = pts[k].map(([a, b]) => [x(a), y(b)]);
          const c = COLOURS[(first + k) % COLOURS.length];
          return (
            <g key={s.series_id} clipPath={clip}>
              {line.length > 1 && <path d={path(line)} className={'series' + (s.verified_raw === false ? ' unverified' : '')} stroke={c} />}
              {line.map(([a, b], i) => <circle key={i} cx={a} cy={b} r={line.length > 24 ? 1.6 : 3} fill={c}><title>{pts[k][i][2] + ': ' + fmt(pts[k][i][1], 2) + ' ' + s.unit}</title></circle>)}
            </g>
          );
        })}
      </Plot>
      {list.length > 1 && <Legend items={list.map((s, k) => [COLOURS[(first + k) % COLOURS.length], s.title + (s.verified_raw === false ? ' (not checked in the source)' : ''), s.verified_raw === false ? 'dash' : 'line'])} />}
    </figure>
  );
}

export function Chart({ ids }) {
  const list = ids.split('+').map((id) => SERIES.get(id)).filter(Boolean);
  if (!list.length) return <p className="placeholder">The data of this chart ({ids}) is not in this build.</p>;
  const groups = [];
  for (const s of list) { const g = groups.find((x) => x[0].unit === s.unit); if (g) g.push(s); else groups.push([s]); }
  let n = 0;
  return (
    <section className="chartbox" data-testid={'chart-' + ids} aria-label="Chart of real data">
      {groups.map((g) => { const at = n; n += g.length; return <Group key={g[0].series_id} list={g} first={at} />; })}
      <ul className="chart-src">
        {list.map((s) => {
          const r = byId.get(s.resource_id);
          return (
            <li key={s.series_id}>
              <b>{s.title}</b> ({s.unit}{s.place ? ', ' + s.place : ''}).{' '}
              {s.verified_raw === false && <span className="flag">Not checked against the source itself. </span>}
              Source: <a href={s.source_url} target="_blank" rel="noopener noreferrer">{r ? r.title : s.source_url}</a>
              {r && <> (<a href={'#r/' + r.id}>row in tab 1</a>)</>}.{' '}
              How obtained: {s.how_obtained || 'not stated'}.{s.note ? ' ' + s.note : ''}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
