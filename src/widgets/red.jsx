// Interactive parts of the red group (How to learn, Economics, Statistics).
// Each part keeps its state inside, is deterministic (rng with a seed) and writes its result in words.
import { useMemo, useRef, useState } from 'react';
import { Bench, Slider, Choice, Check, Plot, Legend, Bars, rng, gauss, mean, median, fmt, rp, pct, compact, clamp, path, SERIES } from '../lib.jsx';

const th = (v) => rp(v * 1000);
/** Large rupiah amounts in words: billion = 1,000 million, trillion = 1,000 billion. */
const big = (v) => (Math.abs(v) >= 1e12 ? 'Rp ' + fmt(v / 1e12, 2) + ' trillion' : Math.abs(v) >= 1e9 ? 'Rp ' + fmt(v / 1e9, 1) + ' billion' : rp(v));
const Btn = ({ onClick, id, children, pressed }) => <button type="button" className="red-btn" onClick={onClick} data-testid={id} aria-pressed={pressed}>{children}</button>;

/* ------------------------------------------------------------------ memory */
/** Chance to recall t days after the last review, with stability S (days until recall falls to 90 %). */
const recall = (t, S) => 1 / (1 + t / (9 * S));
function schedule(times, k) {
  const segs = [{ start: 0, S: 1 }];
  const reviews = [];
  for (const tt of times) {
    const cur = segs[segs.length - 1];
    const r = recall(tt - cur.start, cur.S);
    const S = cur.S * (1 + k * (1 - r));
    reviews.push({ t: tt, r });
    segs.push({ start: tt, S });
  }
  const at = (t) => { let s = segs[0]; for (const g of segs) if (g.start <= t) s = g; return recall(t - s.start, s.S); };
  return { segs, reviews, at };
}
function curve(sch, T, x, y) {
  const pts = [];
  const stops = [...sch.segs.map((s) => s.start), T].filter((v, i, a) => v <= T && a.indexOf(v) === i).sort((a, b) => a - b);
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i], b = stops[i + 1];
    for (let j = 0; j <= 40; j++) { const t = a + ((b - a) * j) / 40; const s = sch.segs.filter((g) => g.start <= t + (j === 40 ? -1e-9 : 0)).pop(); pts.push([x(t), y(recall(t - s.start, s.S))]); }
  }
  return path(pts);
}
function Memory() {
  const [plan, setPlan] = useState('steps');
  const [gap, setGap] = useState(4);
  const [test, setTest] = useState(30);
  const [k, setK] = useState(6);
  const massedT = [0.02, 0.04, 0.06, 0.08].filter((t) => t < test);
  const spacedT = (plan === 'steps' ? [1, 4, 11, 25] : [gap, 2 * gap, 3 * gap, 4 * gap]).filter((t) => t < test);
  const massed = schedule(massedT, k), spaced = schedule(spacedT, k);
  const rm = massed.at(test), rs = spaced.at(test);
  const late = (plan === 'steps' ? 4 : 4) - spacedT.length;
  return (
    <Bench id="memory" title="Four reviews in one evening, or four reviews spread out?"
      lead="Dimas learns a new formula on day 0. Then he reviews it four times. Compare four reviews on the same evening with four reviews on later days. The test day is the same."
      controls={<>
        <Choice label="Spread-out plan" value={plan} onChange={setPlan} id="memory-plan" options={[['steps', 'Gaps 1, 3, 7, 14 days'], ['equal', 'Equal gaps']]} />
        {plan === 'equal' && <Slider id="memory-gap" label="Days between reviews" value={gap} min={1} max={10} onChange={setGap} show={(v) => v + (v === 1 ? ' day' : ' days')} />}
        <Slider id="memory-test" label="Day of the test" value={test} min={5} max={90} onChange={setTest} show={(v) => 'day ' + v} />
        <Slider id="memory-k" label="Gain from a hard recall" value={k} min={1} max={10} onChange={setK} show={(v) => fmt(v + 0)} />
      </>}
      out={<>
        <p>On day {test}, the chance to recall is <b>{pct(rm)}</b> after four reviews in one evening and <b>{pct(rs)}</b> after the spread-out reviews.</p>
        <p>{spaced.reviews.length ? 'At each spread-out review, recall had fallen to ' + spaced.reviews.map((r) => pct(r.r)).join(', ') + '. The effort to recall makes the memory last longer.' : 'No spread-out review comes before the test.'}{late > 0 ? ' ' + late + ' review' + (late > 1 ? 's come' : ' comes') + ' after the test, so ' + (late > 1 ? 'they do' : 'it does') + ' not count.' : ''}</p>
      </>}
      note="A simple model: recall R = 1 / (1 + t / (9 S)), with t the days since the last review. At each review the stability S becomes S × (1 + k × (1 − R)). So a review helps most when recall has already fallen a little. The numbers are invented to show the shape. They are not measurements."
    >
      <Plot xf={(v) => fmt(v + 0)} h={260} xd={[0, test]} yd={[0, 1]} yf={(v) => pct(v + 0)} xl="days after the first study" yl="chance to recall" label="Chance to recall over time for two review plans">
        {({ x, y, clip, top, bottom }) => <>
          <path d={curve(massed, test, x, y)} className="memory-massed" clipPath={clip} />
          <path d={curve(spaced, test, x, y)} className="memory-spaced" clipPath={clip} />
          {spaced.reviews.map((r) => <circle key={r.t} cx={x(r.t)} cy={y(r.r)} r="4.5" className="memory-dot" />)}
          <line x1={x(test)} x2={x(test)} y1={top} y2={bottom} className="memory-test" />
        </>}
      </Plot>
      <Legend items={[['var(--c2)', 'Four reviews on the first evening', 'line'], ['var(--c1)', 'Four spread-out reviews (dots)', 'line']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ digits */
const MEANING = [['1708', '17 08, Independence Day'], ['1945', 'the year 1945'], ['1600', '16.00, the lesson'], ['100000', 'Rp 100.000, the price'], ['65000', 'Rp 65.000, the tutor fee']];
function Digits() {
  const [len, setLen] = useState(12);
  const [mode, setMode] = useState('random');
  const [seed, setSeed] = useState(1);
  const [hidden, setHidden] = useState(false);
  const [typed, setTyped] = useState('');
  const { text, groups } = useMemo(() => {
    if (mode === 'random') { const r = rng(seed * 7 + len); const s = Array.from({ length: len }, () => Math.floor(r() * 10)).join(''); return { text: s, groups: s.match(/.{1,4}/g).map((g) => [g, '']) }; }
    const out = []; let n = 0;
    for (const [g, why] of MEANING) { if (n >= len) break; const part = g.slice(0, len - n); out.push([part, part.length === g.length ? why : 'part of ' + why]); n += part.length; }
    return { text: out.map((g) => g[0]).join(''), groups: out };
  }, [mode, seed, len]);
  const pieces = mode === 'random' ? len : groups.length;
  const clean = typed.replace(/\D/g, '');
  const right = [...clean].filter((c, i) => c === text[i]).length;
  const reset = () => { setHidden(false); setTyped(''); };
  return (
    <Bench id="digits" title="How many digits can you hold?"
      lead="Read the digits. Press Hide. Then type what you remember. Try random digits first, then the same length in groups with a meaning."
      controls={<>
        <Choice label="Digits" value={mode} onChange={(v) => { setMode(v); reset(); }} id="digits-mode" options={[['random', 'Random'], ['meaning', 'Groups with a meaning']]} />
        <Slider id="digits-len" label="How many digits" value={len} min={6} max={20} onChange={(v) => { setLen(v); reset(); }} />
        <div className="red-row">
          <Btn id="digits-hide" onClick={() => setHidden(!hidden)} pressed={hidden}>{hidden ? 'Show again' : 'Hide'}</Btn>
          {mode === 'random' && <Btn id="digits-new" onClick={() => { setSeed(seed + 1); reset(); }}>New digits</Btn>}
        </div>
        <label className="digits-type"><span>Type the digits from memory</span>
          <input type="text" inputMode="numeric" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} data-testid="digits-input" aria-label="The digits from memory" />
        </label>
      </>}
      out={<>
        <p>{mode === 'random' ? <>These {len} digits are <b>{pieces} separate pieces</b> for working memory. Working memory holds about four new pieces.</> : <>The same {len} digits are only <b>{pieces} pieces</b>, because each group is something that you already know.</>}</p>
        {hidden && !clean.length && <p>The digits are hidden. Type them from memory.</p>}
        {clean.length > 0 && <p>You typed {clean.length} digits. <b>{right} of {len}</b> are correct and in the right place.{!hidden ? ' Press Hide before you type, or the test is too easy.' : ''}</p>}
      </>}
      note="Not a model, but a small test on yourself. The advice comes from cognitive load theory: a known pattern (a schema) counts as one piece in working memory."
    >
      <div className={'digits-board' + (hidden ? ' is-hidden' : '')} aria-live="polite" data-testid="digits-board">
        {hidden ? <p className="digits-cover">The digits are hidden.</p> : groups.map(([g, why], i) => (
          <span key={i} className="digits-group"><b>{mode === 'random' ? g.split('').join(' ') : g}</b>{why && <small>{why}</small>}</span>
        ))}
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ market */
/** Area between the price and the supply line Q = d + gP, from 0 to Q*. */
const sellerGain = (P, Q, d, g) => (d >= 0 ? P * Math.min(d, Q) + Math.max(0, Q - d) * P / 2 : Q * (P + d / g) / 2);
function Market() {
  const [p, setP] = useState(120);
  const [a, setA] = useState(300);
  const [d, setD] = useState(0);
  const [surplus, setSurplus] = useState(false);
  const b = 2, g = 1;
  const ps = (a - d) / (b + g), qs = a - b * ps;
  const qd = Math.max(0, a - b * p), qo = Math.max(0, d + g * p);
  const gap = qd - qo;
  const Q = 300, P = 180;
  return (
    <Bench id="market" title="Where do the wishes of families and tutors meet?"
      lead="Each family has a highest price that it will pay. Each tutor has a lowest fee that he or she accepts. Set a price and see who waits."
      controls={<>
        <Slider id="market-price" label="Price of one meeting" value={p} min={40} max={170} step={5} onChange={setP} show={th} />
        <Slider id="market-demand" label="Families who want lessons (exam months move this up)" value={a} min={200} max={400} step={10} onChange={setA} show={(v) => v + ' at price 0'} />
        <Slider id="market-supply" label="Tutors who offer lessons" value={d} min={-60} max={100} step={10} onChange={setD} show={(v) => (v > 0 ? '+' : '') + v + ' meetings'} />
        <Check id="market-surplus" label="Show the gains of both sides at the meeting point" value={surplus} onChange={setSurplus} />
      </>}
      out={<>
        <p>At {th(p)}, families want <b>{fmt(qd)}</b> meetings a week and tutors offer <b>{fmt(qo)}</b>. {Math.abs(gap) < 1 ? 'The two amounts are equal. Nobody waits.' : gap > 0 ? <>That is a <b>shortage</b>: {fmt(gap)} wanted meetings find no tutor.</> : <>That is a <b>surplus</b>: {fmt(-gap)} offered meetings find no family.</>}</p>
        <p>{ps > 0 && qs > 0 ? <>The lines meet at <b>{th(ps)}</b> and <b>{fmt(qs)}</b> meetings. This is the equilibrium.</> : 'The lines do not meet at a positive price and quantity.'}{surplus && ps > 0 && qs > 0 ? ' Families gain ' + rp((qs * (a / b - ps) / 2) * 1000) + ' a week above what they pay. Tutors gain ' + rp(sellerGain(ps, qs, d, g) * 1000) + ' above their lowest fees.' : ''}</p>
      </>}
      note="A simple model with invented numbers: demand Q = a − 2P and supply Q = d + P, with P in thousand rupiah and Q in meetings a week. Real lines are not straight, and nobody can see them directly."
    >
      <Plot xf={(v) => fmt(v + 0)} h={290} xd={[0, Q]} yd={[0, P]} yf={(v) => fmt(v + 0)} xl="meetings a week" yl="price, thousand Rp" label="Demand and supply lines with the chosen price">
        {({ x, y, clip }) => {
          const dem = [[0, a / b], [a, 0]];
          const sup = d >= 0 ? [[d, 0], [d + g * P, P]] : [[0, -d / g], [d + g * P, P]];
          const ok = ps > 0 && qs > 0;
          return <>
            {surplus && ok && <>
              <polygon points={[[0, a / b], [0, ps], [qs, ps]].map(([q, v]) => x(q) + ',' + y(v)).join(' ')} className="market-cs" clipPath={clip} />
              <polygon points={(d >= 0 ? [[0, ps], [0, 0], [d, 0], [qs, ps]] : [[0, ps], [0, -d / g], [qs, ps]]).map(([q, v]) => x(q) + ',' + y(v)).join(' ')} className="market-ps" clipPath={clip} />
            </>}
            <path d={path(dem.map(([q, v]) => [x(q), y(v)]))} className="market-d" clipPath={clip} />
            <path d={path(sup.map(([q, v]) => [x(q), y(v)]))} className="market-s" clipPath={clip} />
            <line x1={x(0)} x2={x(Q)} y1={y(p)} y2={y(p)} className="market-p" />
            {Math.abs(gap) >= 1 && <line x1={x(Math.min(qd, qo))} x2={x(Math.max(qd, qo))} y1={y(p)} y2={y(p)} className={gap > 0 ? 'market-short' : 'market-over'} />}
            {ok && <circle cx={x(qs)} cy={y(ps)} r="5.5" className="market-eq" />}
            <text x={x(Math.min(Q - 10, a - b * 22))} y={y(22) - 8} textAnchor="end" className="market-lbl">demand</text>
            <text x={x(Math.min(Q - 6, d + g * (P - 12)))} y={y(P - 12)} textAnchor="end" dx="-6" className="market-lbl">supply</text>
          </>;
        }}
      </Plot>
      <Legend items={[['var(--c1)', 'Demand: families', 'line'], ['var(--c2)', 'Supply: tutors', 'line'], ['var(--red)', 'The gap at your price', 'line']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ price */
function Price() {
  const [p, setP] = useState(100);
  const [e, setE] = useState(2);
  const [c, setC] = useState(65);
  const Q0 = 100, p0 = 100;
  const q = (v) => Q0 * Math.pow(v / p0, -e);
  const rev = (v) => v * q(v), mar = (v) => (v - c) * q(v);
  const lo = 50, hi = 220;
  const xs = Array.from({ length: 86 }, (_, i) => lo + (i * (hi - lo)) / 85);
  const top = Math.max(...xs.map(rev), ...xs.map(mar));
  const best = e > 1 ? (c * e) / (e - 1) : null;
  const up = q(p * 1.1) / q(p) - 1;
  return (
    <Bench id="price" title="Does a higher price bring more money?"
      lead="Elasticity says how strongly families react to a price. Move the price and the elasticity. Watch the income of the marketplace and the money left after the tutor fee."
      controls={<>
        <Slider id="price-p" label="Price of one hour" value={p} min={lo} max={hi} step={5} onChange={setP} show={th} />
        <Slider id="price-e" label="Elasticity e (reaction of families)" value={e} min={0.3} max={4} step={0.1} onChange={setE} show={(v) => fmt(v, 1)} />
        <Slider id="price-c" label="Tutor fee for one hour" value={c} min={30} max={120} step={5} onChange={setC} show={th} />
      </>}
      out={<>
        <p>At {th(p)}, families buy <b>{fmt(q(p))}</b> hours a week. Income: <b>{th(rev(p))}</b>. After the tutor fees, <b>{th(mar(p))}</b> stays.</p>
        <p>A price 10 % higher changes the hours by {fmt(up * 100, 1)} %. {e < 1 ? 'Demand is inelastic here, so a higher price brings more income.' : e > 1 ? 'Demand is elastic here, so a higher price brings less income.' : 'At e = 1 the income stays the same.'} {best ? <>The money left is largest at about <b>{th(best)}</b>.</> : 'With e at 1 or less, this model has no best price: it says "raise the price for ever". Real families stop long before that.'}</p>
      </>}
      note="A simple model: hours Q = 100 × (P / 100)^(−e). Income = P × Q. Money left = (P − fee) × Q. The best price for money left is fee × e / (e − 1) when e is above 1. The model keeps e the same at every price. Real elasticity changes along the line."
    >
      <Plot h={270} xd={[lo, hi]} yd={[Math.min(0, ...xs.map(mar)) * 1.05, top * 1.05]} xf={(v) => fmt(v + 0)} yf={(v) => compact(v * 1000 + 0)} xl="price of one hour, thousand Rp" yl="Rp a week" label="Income and money left at each price">
        {({ x, y, clip, top: t, bottom }) => <>
          <path d={path(xs.map((v) => [x(v), y(rev(v))]))} className="price-rev" clipPath={clip} />
          <path d={path(xs.map((v) => [x(v), y(mar(v))]))} className="price-mar" clipPath={clip} />
          {best && best <= hi && <line x1={x(best)} x2={x(best)} y1={t} y2={bottom} className="price-best" />}
          <line x1={x(p)} x2={x(p)} y1={t} y2={bottom} className="price-now" />
          <circle cx={x(p)} cy={y(rev(p))} r="5" className="price-dot-rev" />
          <circle cx={x(p)} cy={y(mar(p))} r="5" className="price-dot-mar" />
        </>}
      </Plot>
      <Legend items={[['var(--c1)', 'Income of the marketplace', 'line'], ['var(--c3)', 'Money left after tutor fees', 'line']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ inflation */
function Inflation() {
  const s = SERIES.get('idn-fp-cpi-totl');
  const pts = s ? s.points.map((q) => [Number(q.x), q.y]).filter((q) => Number.isFinite(q[0])) : [];
  const has = pts.length > 2;
  const y0 = has ? pts[0][0] : 2000, y1 = has ? pts[pts.length - 1][0] : 2025;
  const [amount, setAmount] = useState(100);
  const [year, setYear] = useState(2015);
  const [rate, setRate] = useState(3);
  const cpi = (yr) => { if (has) { const f = pts.find((q) => q[0] === yr); return f ? f[1] : null; } return 100 * Math.pow(1 + rate / 100, yr - y0); };
  const yr = clamp(year, y0, y1 - 1);
  const ratio = cpi(y1) / cpi(yr);
  const need = amount * ratio, keep = amount / ratio;
  const avg = (Math.pow(ratio, 1 / (y1 - yr)) - 1) * 100;
  const span = pts.length ? pts.filter((q) => q[0] >= yr) : Array.from({ length: y1 - yr + 1 }, (_, i) => [yr + i, cpi(yr + i)]);
  const line = span.map(([t, v]) => [t, amount * cpi(yr) / v]);
  const line2 = span.map(([t, v]) => [t, amount * v / cpi(yr)]);
  const ymax = Math.max(...line2.map((q) => q[1])) * 1.08;
  return (
    <Bench id="inflation" title="What is an old amount of rupiah worth now?"
      lead={has ? 'This part uses the consumer price index of Indonesia, ' + y0 + ' to ' + y1 + '. Choose an amount and a year.' : 'The real price series is missing from this copy of the reading. The part uses a fixed yearly inflation that you choose.'}
      controls={<>
        <Slider id="inflation-amount" label="Amount" value={amount} min={10} max={1000} step={10} onChange={setAmount} show={th} />
        <Slider id="inflation-year" label="Year of the amount" value={yr} min={y0} max={y1 - 1} onChange={setYear} show={(v) => String(v)} />
        {!has && <Slider id="inflation-rate" label="Inflation each year (assumed)" value={rate} min={0} max={10} step={0.5} onChange={setRate} show={(v) => fmt(v, 1) + ' %'} />}
      </>}
      out={<>
        <p>{th(amount)} in {yr} bought what <b>{th(need)}</b> buys in {y1}. Prices rose {fmt((ratio - 1) * 100, 0)} % in {y1 - yr} years, about {fmt(avg, 1)} % a year.</p>
        <p>A fee that stayed at {th(amount)} since {yr} buys in {y1} only what <b>{th(keep)}</b> bought in {yr}. That is a silent pay cut of {fmt((1 - 1 / ratio) * 100, 0)} %.</p>
      </>}
      note={(has ? 'Data: consumer price index of Indonesia (2010 = 100), World Bank indicators, series ' + s.series_id + '. ' : '') + 'A simple model: value in year B = amount × CPI(B) / CPI(A). The index is an average basket of all households. Prices of lessons can rise faster or slower than this average.'}
    >
      <Plot h={260} xd={[yr, y1]} yd={[0, ymax]} xf={(v) => String(Math.round(v))} xt={null} yf={(v) => compact(v * 1000 + 0)} xl="year" yl="rupiah" label="The same amount in real and in nominal terms over the years">
        {({ x, y, H, m }) => <>
          {[...new Set([yr, Math.round((yr + y1) / 2), y1])].map((t) => <text key={t} x={x(t)} y={H - m.b + 17} textAnchor="middle" className="tick">{t}</text>)}
          <path d={path(line2.map(([t, v]) => [x(t), y(v)]))} className="inflation-need" />
          <path d={path(line.map(([t, v]) => [x(t), y(v)]))} className="inflation-keep" />
          <line x1={x(yr)} x2={x(y1)} y1={y(amount)} y2={y(amount)} className="inflation-flat" />
        </>}
      </Plot>
      <Legend items={[['var(--c2)', 'Rupiah needed to buy the same basket', 'line'], ['var(--c1)', 'What the unchanged amount buys, in ' + yr + ' rupiah', 'line']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ marketsize */
function MarketSize() {
  const last = (id) => { const s = SERIES.get(id); return s && s.points.length ? s.points[s.points.length - 1] : null; };
  const a = last('idn-se-prm-enrl'), b = last('idn-se-sec-enrl');
  const students = a && b ? a.y + b.y : 56500000;
  const [share, setShare] = useState(15);
  const [home, setHome] = useState(30);
  const [meet, setMeet] = useState(8);
  const [price, setPrice] = useState(100);
  const n1 = students * share / 100, n2 = n1 * home / 100, m = n2 * meet, money = m * price * 1000;
  const lo = money * Math.pow(0.7, 4), hi = money * Math.pow(1.3, 4);
  return (
    <Bench id="marketsize" title="How large is the market for home tutoring?"
      lead={'Start with a count: ' + fmt(students) + ' pupils in primary and secondary school' + (a ? ' in ' + a.x : '') + '. Each slider after that is an assumption, not a fact.'}
      controls={<>
        <Slider id="marketsize-share" label="Pupils with a course or tutoring" value={share} min={5} max={30} onChange={setShare} show={(v) => v + ' %'} />
        <Slider id="marketsize-home" label="Of them, with a private tutor at home" value={home} min={5} max={80} step={5} onChange={setHome} show={(v) => v + ' %'} />
        <Slider id="marketsize-meet" label="Meetings a month for one pupil" value={meet} min={2} max={16} onChange={setMeet} />
        <Slider id="marketsize-price" label="Price of one meeting" value={price} min={40} max={250} step={10} onChange={setPrice} show={th} />
      </>}
      out={<>
        <p>{fmt(n2)} pupils with a tutor at home have {fmt(m)} meetings a month. Families pay about <b>{big(money)}</b> a month, or {big(money * 12)} a year.</p>
        <p>If each of the four assumptions is 30 % lower, the result is {big(lo)}. If each is 30 % higher, it is {big(hi)}. The high case is {fmt(hi / lo, 0)} times the low case. Give a range, not one number.</p>
      </>}
      note="A simple model: money a month = pupils × share with tutoring × share at home × meetings × price. Errors multiply, so four small doubts make one large doubt. A small marketplace serves only a tiny part of this total."
    >
      <Bars label="From all pupils to money a month" f={(v) => compact(v)} rows={[
        ['All pupils', students, 'var(--c1)'],
        ['With a course or tutoring', n1, 'var(--c1)'],
        ['With a tutor at home', n2, 'var(--c3)'],
        ['Meetings a month', m, 'var(--c4)'],
      ]} />
      <p className="marketsize-money">Money a month: <b>{big(money)}</b> <span>(range {big(lo)} to {big(hi)})</span></p>
    </Bench>
  );
}

/* ------------------------------------------------------------------ identification */
function Identification() {
  const [sd, setSd] = useState(45);
  const [ss, setSs] = useState(15);
  const [seed, setSeed] = useState(3);
  const [lines, setLines] = useState(true);
  const a = 300, b = 2, g = 1;
  const pts = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 36 }, () => {
      const ud = gauss(r) * sd, us = gauss(r) * ss;
      const p = (a + ud - us) / (b + g);
      return { p, q: a + ud - b * p, ud, us };
    }).filter((v) => v.p > 0 && v.q > 0);
  }, [sd, ss, seed]);
  const mp = mean(pts.map((v) => v.p)), mq = mean(pts.map((v) => v.q));
  const slope = pts.reduce((s, v) => s + (v.p - mp) * (v.q - mq), 0) / (pts.reduce((s, v) => s + (v.p - mp) ** 2, 0) || 1);
  const icpt = mq - slope * mp;
  const verdict = slope > -0.2 ? 'The fitted line does not go down. It looks more like a supply line than a demand line.' : Math.abs(slope + b) < 0.4 ? 'The fitted line is close to the true demand line, because here mostly supply moved.' : 'The fitted line goes down, but its slope is wrong.';
  return (
    <Bench id="identification" title="Is a line through old prices the demand line?"
      lead="Each dot is one month: the price and the number of meetings that month. In each month both lines moved a little. Only the dots are visible in real data."
      controls={<>
        <Slider id="identification-demand" label="How much demand moves each month" value={sd} min={0} max={80} step={5} onChange={setSd} />
        <Slider id="identification-supply" label="How much supply moves each month" value={ss} min={0} max={80} step={5} onChange={setSs} />
        <Check id="identification-lines" label="Show the true lines (hidden in real data)" value={lines} onChange={setLines} />
        <div className="red-row">
          <Btn id="identification-new" onClick={() => setSeed(seed + 1)}>Other months</Btn>
          <Btn id="identification-supply-only" onClick={() => { setSd(5); setSs(60); }}>Only supply moves</Btn>
        </div>
      </>}
      out={<>
        <p>The line through the dots has slope <b>{fmt(slope, 2)}</b> meetings for each Rp 1.000. The true demand slope is −2 and the true supply slope is +1.</p>
        <p>{lines ? 'The dashed lines are the true lines.' : 'The true lines are hidden, as in real data.'} {verdict} To find demand, you need something that moves only supply, for example a change in the travel cost of tutors. Economists call it an instrument.</p>
      </>}
      note="A simple model: demand Q = 300 − 2P + u, supply Q = P + v. The random shifts u and v have the spreads that you set. The fitted line is the ordinary least-squares line of Q on P."
    >
      <Plot xf={(v) => fmt(v + 0)} h={290} xd={[0, 300]} yd={[0, 160]} yf={(v) => fmt(v + 0)} xl="meetings that month" yl="price, thousand Rp" label="Monthly price and quantity with a fitted line">
        {({ x, y, clip }) => <>
          {lines && <path d={path([[0, a / b], [a, 0]].map(([q, v]) => [x(q), y(v)]))} className="identification-d" clipPath={clip} />}
          {lines && <path d={path([[0, 0], [160, 160]].map(([q, v]) => [x(q), y(v)]))} className="identification-s" clipPath={clip} />}
          {pts.map((v, i) => <circle key={i} cx={x(v.q)} cy={y(v.p)} r="4" className="identification-dot" />)}
          <path d={path([0, 160].map((v) => [x(icpt + slope * v), y(v)]))} className="identification-fit" clipPath={clip} />
        </>}
      </Plot>
      <Legend items={[['var(--ink)', 'Line through the dots', 'line'], ...(lines ? [['var(--c1)', 'True demand', 'line'], ['var(--c2)', 'True supply', 'line']] : [])]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ average */
function Average() {
  const [vals, setVals] = useState([60, 70, 75, 80, 90, 300]);
  const [sel, setSel] = useState(5);
  const drag = useRef(-1);
  const setAt = (k, v) => setVals((old) => old.map((o, i) => (i === k ? v : o)));
  const set = (v) => setAt(sel, v);
  const mu = mean(vals), md = median(vals);
  const below = vals.filter((v) => v < mu).length;
  const X = 420;
  return (
    <Bench id="average" title="Mean or median: which one tells the usual fee?"
      lead="Six tutors and their fees for one meeting. Choose a tutor and change the fee, or drag a dot. Watch the mean and the median."
      controls={<>
        <Choice label="Tutor" value={sel} onChange={setSel} id="average-pick" options={vals.map((_, i) => [i, String(i + 1)])} />
        <Slider id="average-fee" label={'Fee of tutor ' + (sel + 1)} value={vals[sel]} min={30} max={400} step={5} onChange={set} show={th} />
        <Btn id="average-reset" onClick={() => { setVals([60, 70, 75, 80, 90, 300]); setSel(5); }}>Start again</Btn>
      </>}
      out={<>
        <p>Mean: <b>{th(mu)}</b>. Median: <b>{th(md)}</b>. {below} of the 6 tutors ask less than the mean. Tutor {sel + 1} asks {th(vals[sel])}.</p>
        <p>{mu - md > 15 ? 'One high fee pulls the mean up. The median stays near the usual fee.' : md - mu > 15 ? 'One low fee pulls the mean down. The median stays near the usual fee.' : 'Without an extreme fee, the mean and the median are close.'}</p>
      </>}
      note="Mean = sum of the fees / number of tutors. Median = the middle fee after sorting; with an even count, the average of the two middle fees. The fees are invented."
    >
      <div className="average-wrap" onPointerUp={() => { drag.current = -1; }} onPointerCancel={() => { drag.current = -1; }}>
      <Plot xf={(v) => fmt(v + 0)} h={180} xd={[0, X]} yd={[0, 1]} yt={null} xl="fee, thousand Rp" label="Fees of six tutors with mean and median"
        onMove={(v) => { if (drag.current >= 0) setAt(drag.current, clamp(Math.round(v / 5) * 5, 30, 400)); }} onLeave={() => { drag.current = -1; }}>
        {({ x, y, top, bottom }) => <>
          <line x1={x(md)} x2={x(md)} y1={top} y2={bottom} className="average-median" />
          <line x1={x(mu)} x2={x(mu)} y1={top} y2={bottom} className="average-mean" />
          <text x={x(md)} y={top + 10} dx={md <= mu ? -5 : 5} textAnchor={md <= mu ? 'end' : 'start'} className="average-lbl">median</text>
          <text x={x(mu)} y={top + 10} dx={md <= mu ? 5 : -5} textAnchor={md <= mu ? 'start' : 'end'} className="average-lbl">mean</text>
          {vals.map((v, i) => {
            const same = vals.slice(0, i).filter((o) => Math.abs(x(o) - x(v)) < 17).length;
            return <g key={i} className={'average-pt' + (i === sel ? ' is-sel' : '')} onPointerDown={() => { setSel(i); drag.current = i; }}>
              <circle cx={x(v)} cy={y(0.12) - same * 19} r={i === sel ? 9 : 8} />
              <text x={x(v)} y={y(0.12) - same * 19 + 4} textAnchor="middle">{i + 1}</text>
            </g>;
          })}
        </>}
      </Plot>
      </div>
    </Bench>
  );
}
/* ------------------------------------------------------------------ sample */
const NS = [10, 20, 40, 100, 200, 400, 1000];
function Sample() {
  const [p, setP] = useState(30);
  const [ni, setNi] = useState(2);
  const [seed, setSeed] = useState(1);
  const n = NS[ni];
  const shares = useMemo(() => {
    const r = rng(seed * 31 + ni);
    return Array.from({ length: 200 }, () => { let h = 0; for (let i = 0; i < n; i++) if (r() < p / 100) h++; return h / n; });
  }, [p, n, seed, ni]);
  const pp = p / 100, se = Math.sqrt(pp * (1 - pp) / n), lo = pp - 1.96 * se, hi = pp + 1.96 * se;
  const inside = shares.filter((s) => s >= lo - 1e-9 && s <= hi + 1e-9).length;
  const far = Math.max(...shares.map((s) => Math.abs(s - pp)));
  const bins = new Map();
  const bw = n <= 20 ? 1 / n : 0.01;
  const dots = shares.map((s) => { const k = Math.round(s / bw); const c = bins.get(k) || 0; bins.set(k, c + 1); return [k * bw, c]; });
  const maxc = Math.max(...bins.values());
  return (
    <Bench id="sample" title="How far can one sample be from the truth?"
      lead="Suppose a true share of all families is satisfied. You ask a random sample of n families. Here 200 different samples are drawn. Each dot is the share in one sample."
      controls={<>
        <Slider id="sample-p" label="True share of satisfied families" value={p} min={5} max={95} onChange={setP} show={(v) => v + ' %'} />
        <Slider id="sample-n" label="Families in each sample, n" value={ni} min={0} max={NS.length - 1} onChange={setNi} show={(v) => String(NS[v])} />
        <Btn id="sample-new" onClick={() => setSeed(seed + 1)}>Draw 200 new samples</Btn>
      </>}
      out={<>
        <p>With n = {n}, 95 % of samples should fall between <b>{pct(Math.max(0, lo))}</b> and <b>{pct(Math.min(1, hi))}</b>. Here {inside} of 200 samples ({pct(inside / 200)}) are inside that range.</p>
        <p>The worst sample is {fmt(far * 100, 0)} points away from the true {p} %. {n < 100 ? 'One small sample can tell a very wrong story.' : 'Four times more families make the range about half as wide.'}</p>
      </>}
      note="A simple model: each family answers yes with the true chance, independently. 95 % range = p ± 1.96 × √(p (1 − p) / n). It does not protect against bias, for example when only happy families answer."
    >
      <Plot h={240} xd={[0, 1]} yd={[0, Math.max(10, maxc + 1)]} yt={null} xf={(v) => pct(v + 0)} xl="share in the sample" label="Shares of 200 samples with the 95 % range">
        {({ x, y, top, bottom }) => {
          const r = Math.max(1.6, Math.min(4.5, (y(0) - y(1)) / 2.2));
          return <>
            <rect x={x(Math.max(0, lo))} y={top} width={Math.max(0, x(Math.min(1, hi)) - x(Math.max(0, lo)))} height={bottom - top} className="sample-band" />
            <line x1={x(pp)} x2={x(pp)} y1={top} y2={bottom} className="sample-true" />
            {dots.map(([s, c], i) => <circle key={i} cx={x(s)} cy={y(c + 0.5)} r={r} className={s < lo - 1e-9 || s > hi + 1e-9 ? 'sample-out' : 'sample-dot'} />)}
          </>;
        }}
      </Plot>
      <Legend items={[['var(--c1)', 'A sample inside the 95 % range'], ['var(--red)', 'A sample outside it'], ['var(--ink)', 'True share', 'line']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ abtest */
function AbTest() {
  const [daily, setDaily] = useState(20);
  const [days, setDays] = useState(28);
  const [diff, setDiff] = useState(0);
  const [look, setLook] = useState('daily');
  const base = 0.2;
  const runs = useMemo(() => {
    const r = rng(days * 1000 + daily * 10 + diff);
    return Array.from({ length: 200 }, () => {
      let na = 0, nb = 0, ha = 0, hb = 0; const zs = [];
      for (let d = 0; d < days; d++) {
        for (let i = 0; i < daily; i++) { if (r() < base) ha++; if (r() < base + diff / 100) hb++; }
        na += daily; nb += daily;
        const pa = ha / na, pb = hb / nb, pc = (ha + hb) / (na + nb);
        const se = Math.sqrt(pc * (1 - pc) * (1 / na + 1 / nb)) || 1;
        zs.push((pb - pa) / se);
      }
      return zs;
    });
  }, [daily, days, diff]);
  const peek = runs.filter((z) => z.some((v) => Math.abs(v) > 1.96)).length;
  const end = runs.filter((z) => Math.abs(z[z.length - 1]) > 1.96).length;
  const shown = runs.slice(0, 24);
  const zmax = 4;
  return (
    <Bench id="abtest" title="Why should you not stop a test on the first good day?"
      lead="Two versions of a reply to families. Each day the same number of families sees each version. One in five families books a first lesson. Each line is one test; 24 of the 200 tests are drawn."
      controls={<>
        <Slider id="abtest-daily" label="Families a day for each version" value={daily} min={5} max={100} step={5} onChange={setDaily} />
        <Slider id="abtest-days" label="Days of the test" value={days} min={7} max={60} onChange={setDays} />
        <Slider id="abtest-diff" label="True gain of version B" value={diff} min={0} max={10} onChange={setDiff} show={(v) => '+' + v + ' points'} />
        <Choice label="When do you decide?" value={look} onChange={setLook} id="abtest-look" options={[['daily', 'Each day, stop at the first win'], ['end', 'Once, on the last day']]} />
      </>}
      out={<>
        <p>{diff === 0 ? 'The two versions are equal, so each winner is a false alarm. ' : 'Version B is really better by ' + diff + ' points. '}If you look each day and stop at the first crossing, <b>{peek} of 200 tests ({pct(peek / 200)})</b> declare a winner. If you look once at the end, <b>{end} ({pct(end / 200)})</b> do.</p>
        <p>Your rule ({look === 'daily' ? 'look each day' : 'look once at the end'}) gives {look === 'daily' ? peek : end} winners. {diff === 0 ? (look === 'daily' ? 'Daily looks turn the promised 5 % of false alarms into many more.' : 'One planned look keeps false alarms near 5 %.') : (end / 200 < 0.8 ? 'Even a real gain is often missed: the test is too small for it.' : 'The test is large enough to find this gain most of the time.')}</p>
      </>}
      note="A simple model: each family books with chance 20 % (A) or 20 % + gain (B). Each day the test computes z = (pB − pA) / √(p (1 − p) (1/nA + 1/nB)). A win is |z| > 1.96, the usual 5 % limit."
    >
      <Plot xf={(v) => fmt(v + 0)} h={260} xd={[1, days]} yd={[-zmax, zmax]} yf={(v) => fmt(v + 0)} xl="day" yl="z, the test number" label="Test number of 24 tests over the days">
        {({ x, y, clip, left, right }) => <>
          <rect x={left} y={y(1.96)} width={right - left} height={y(-1.96) - y(1.96)} className="abtest-band" />
          {shown.map((z, i) => {
            const k = z.findIndex((v) => Math.abs(v) > 1.96);
            const win = look === 'daily' ? k >= 0 : Math.abs(z[z.length - 1]) > 1.96;
            const cut = look === 'daily' && k >= 0 ? z.slice(0, k + 1) : z;
            return <g key={i}>
              <path d={path(cut.map((v, d) => [x(d + 1), y(clamp(v, -zmax, zmax))]))} className={win ? 'abtest-win' : 'abtest-line'} clipPath={clip} />
              {win && <circle cx={x(cut.length)} cy={y(clamp(cut[cut.length - 1], -zmax, zmax))} r="3.5" className="abtest-stop" />}
            </g>;
          })}
        </>}
      </Plot>
      <Legend items={[['var(--line)', 'Inside the 5 % limits: no decision'], ['var(--red)', 'A test that declares a winner', 'line']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ confounder */
const INCOME = ['Low income', 'Middle income', 'High income'];
function Confounder() {
  const [effect, setEffect] = useState(2);
  const [link, setLink] = useState(0.8);
  const [split, setSplit] = useState(false);
  const kids = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 900 }, (_, i) => {
      const g = i % 3;
      const tut = r() < 0.15 + link * 0.35 * g;
      return { g, tut, score: 55 + 8 * g + (tut ? effect : 0) + gauss(r) * 8 };
    });
  }, [effect, link]);
  const avg = (f) => mean(kids.filter(f).map((k) => k.score));
  const overall = avg((k) => k.tut) - avg((k) => !k.tut);
  const within = [0, 1, 2].map((g) => avg((k) => k.g === g && k.tut) - avg((k) => k.g === g && !k.tut));
  const share = [0, 1, 2].map((g) => kids.filter((k) => k.g === g && k.tut).length / 300);
  const groups = split ? [0, 1, 2].map((g) => [INCOME[g], avg((k) => k.g === g && !k.tut), avg((k) => k.g === g && k.tut)]) : [['All pupils', avg((k) => !k.tut), avg((k) => k.tut)]];
  return (
    <Bench id="confounder" title="Does tutoring raise scores as much as the data say?"
      lead="900 invented pupils. Richer families buy tutoring more often. Their children also score higher for other reasons: books, a quiet room, more help at home."
      controls={<>
        <Slider id="confounder-effect" label="True effect of tutoring" value={effect} min={-4} max={10} onChange={setEffect} show={(v) => (v > 0 ? '+' : '') + v + ' points'} />
        <Slider id="confounder-link" label="How strongly income decides who buys tutoring" value={link} min={0} max={1} step={0.1} onChange={setLink} show={(v) => fmt(v * 100) + ' %'} />
        <Check id="confounder-split" label="Split the pupils by family income" value={split} onChange={setSplit} />
      </>}
      out={<>
        <p>All pupils together: tutored pupils score <b>{fmt(overall, 1)} points</b> {overall >= 0 ? 'higher' : 'lower'}. Inside each income group: <b>{within.map((w) => fmt(w, 1)).join(', ')}</b> points. The true effect in this model is {effect} points.</p>
        <p>The picture shows {split ? 'the three income groups' : 'all pupils together'}. {Math.abs(overall - effect) > 1.5 ? 'Family income is a confounder: it raises both the chance of tutoring and the score. The split comparison is much closer to the truth.' : 'Here income hardly decides who buys tutoring, so the simple comparison is close to the truth.'} Tutoring: {share.map((s) => pct(s)).join(', ')} of low, middle and high income pupils.</p>
      </>}
      note="A simple model: score = 55 + 8 × income group + effect × tutored + noise. The chance of tutoring is 15 % + link × 35 % × income group. A real study must also find confounders that nobody measured; only a fair random draw removes them all."
    >
      <ConfBars groups={groups} />
      <Legend items={[['var(--c4)', 'Without tutoring'], ['var(--c1)', 'With tutoring']]} />
    </Bench>
  );
}
function ConfBars({ groups }) {
  return (
    <Plot h={240} xd={[0, groups.length]} yd={[0, 90]} xt={null} yf={(v) => fmt(v + 0)} yl="average score" label="Average scores with and without tutoring">
      {({ x, y, H, m }) => groups.map(([name, a, b], i) => {
        const w = (x(1) - x(0)) * 0.3;
        const c = x(i + 0.5);
        return <g key={name}>
          <rect x={c - w - 2} y={y(a)} width={w} height={y(0) - y(a)} className="confounder-no" />
          <rect x={c + 2} y={y(b)} width={w} height={y(0) - y(b)} className="confounder-yes" />
          <text x={c - w / 2 - 2} y={y(a) - 5} textAnchor="middle" className="confounder-val">{fmt(a, 1)}</text>
          <text x={c + w / 2 + 2} y={y(b) - 5} textAnchor="middle" className="confounder-val">{fmt(b, 1)}</text>
          <text x={c} y={H - m.b + 17} textAnchor="middle" className="tick">{name}</text>
        </g>;
      })}
    </Plot>
  );
}

export default {
  memory: Memory, digits: Digits, market: Market, price: Price, inflation: Inflation, marketsize: MarketSize,
  identification: Identification, average: Average, sample: Sample, abtest: AbTest, confounder: Confounder,
};
