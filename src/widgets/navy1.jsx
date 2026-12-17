// Interactive parts of the navy group, part one: business, marketing, sales and operations (chapters 4 to 7).
// Each part is a simple model with invented example numbers. Each says so next to its formula.
import { useMemo, useState } from 'react';
import { Bench, Slider, Choice, Check, Plot, path, Legend, Bars, rng, fmt, rp, pct, clamp, useWidth } from '../lib.jsx';

const rpk = (v) => (Math.abs(v) < 0.5 ? 'Rp 0' : Math.abs(v) >= 1e6 ? (v < 0 ? '−' : '') + 'Rp ' + fmt(Math.abs(v) / 1e6, 1) + ' jt' : (v < 0 ? '−' : '') + 'Rp ' + fmt(Math.abs(v) / 1e3) + 'k');
const mins = (m) => (m < 1 ? fmt(m * 60) + ' seconds' : m < 90 ? fmt(m, m < 10 ? 1 : 0) + ' minutes' : fmt(m / 60, 1) + ' hours');

/* ------------------------------------------------------------------ unit */
/** Where the Rp 100.000 of one hour goes, and how many hours a month pay the fixed costs. */
function Unit() {
  const [price, setPrice] = useState(100000);
  const [fee, setFee] = useState(65000);
  const [other, setOther] = useState(5000);
  const [fixed, setFixed] = useState(15000000);
  const [hours, setHours] = useState(400);
  const margin = price - fee - other;
  const be = margin > 0 ? Math.ceil(fixed / margin) : null;
  const profit = hours * margin - fixed;
  const xmax = Math.max(200, Math.ceil(Math.max(hours * 1.25, (be || 0) * 1.4, 400) / 100) * 100);
  const ylo = Math.min(-fixed, xmax * margin - fixed), yhi = Math.max(fixed * 0.3, xmax * margin - fixed);
  const parts = [['Tutor fee', fee, 'unit-fee'], ['Other costs of the hour', other, 'unit-other'], ['Left for the firm', Math.max(0, margin), 'unit-margin']];
  const total = Math.max(price, fee + other);
  return (
    <Bench id="unit" title="Where does the Rp 100.000 of one hour go?"
      lead="Split the price of one hour. Then see how many hours a month the firm must sell before the fixed costs are paid."
      controls={<>
        <Slider id="unit-price" label="Price of one hour" value={price} min={50000} max={200000} step={5000} onChange={setPrice} show={rp} />
        <Slider id="unit-fee" label="Fee for the tutor" value={fee} min={30000} max={150000} step={5000} onChange={setFee} show={rp} />
        <Slider id="unit-other" label="Other costs of each hour" value={other} min={0} max={20000} step={1000} onChange={setOther} show={rp} />
        <Slider id="unit-fixed" label="Fixed costs each month" value={fixed} min={5000000} max={50000000} step={1000000} onChange={setFixed} show={rp} />
        <Slider id="unit-hours" label="Hours sold this month" value={hours} min={0} max={1500} step={10} onChange={setHours} show={(v) => fmt(v) + ' hours'} />
      </>}
      out={margin <= 0
        ? <>Each hour costs {rp(fee + other)} and brings only {rp(price)}. The firm loses {rp(-margin)} on each hour, so more hours make the loss bigger. No number of hours breaks even.</>
        : <>Each hour leaves {rp(margin)} after the tutor fee and the other costs of the hour ({pct(margin / price)} of the price). The fixed costs of {rp(fixed)} need {fmt(be)} hours a month. At {fmt(hours)} hours the month ends with {profit >= 0 ? 'a profit of ' + rp(profit) : 'a loss of ' + rp(-profit)}.</>}
      note={<>A simple model: margin = price − tutor fee − other costs of the hour; break-even hours = fixed costs ÷ margin, rounded up; profit = hours × margin − fixed costs. It assumes one price, costs that do not change with size, and that every hour sold is taught. All amounts are invented examples.</>}>
      <div className="unit-split" role="img" aria-label={'One hour: ' + parts.map((p) => p[0] + ' ' + rp(p[1])).join(', ')}>
        {parts.map(([t, v, c]) => v > 0 && <div key={t} className={'unit-part ' + c} style={{ flexGrow: v / total }} title={t}><b>{rpk(v)}</b>{v / total >= 0.15 && <span>{t}</span>}</div>)}
        {margin < 0 && <div className="unit-part unit-loss" style={{ flexGrow: -margin / total }}><b>{rpk(margin)}</b><span>Loss on each hour</span></div>}
      </div>
      <Legend items={parts.map(([t, , c]) => ['var(' + ({ 'unit-fee': '--c1', 'unit-other': '--c4', 'unit-margin': '--c3' })[c] + ')', t])} />
      <Plot h={230} m={{ l: 64 }} xf={(v) => fmt(v + 0)} xd={[0, xmax]} yd={[ylo, yhi]} xl="hours sold in a month" yl="profit of the month" yf={rpk} label="Profit of the month against hours sold">
        {({ x, y, clip, top, bottom }) => <g clipPath={clip}>
          <path d={path([[x(0), y(-fixed)], [x(xmax), y(xmax * margin - fixed)]])} className="unit-line" />
          {be && be <= xmax && <><line x1={x(be)} x2={x(be)} y1={top} y2={bottom} className="unit-be" /><text x={x(be) + (be > xmax * 0.6 ? -4 : 4)} y={top + 12} textAnchor={be > xmax * 0.6 ? 'end' : 'start'} className="unit-lab">break-even {fmt(be)} h</text></>}
          <circle cx={x(hours)} cy={y(profit)} r={6} className={profit >= 0 ? 'unit-dot' : 'unit-dot neg'} />
        </g>}
      </Plot>
    </Bench>
  );
}

/* ------------------------------------------------------------------ cash */
const PKG = { price: 800000, tutor: 520000, other: 40000 };
function cashModel({ start, growth, fam, tut, open, fixed }) {
  const n = Array.from({ length: 12 }, (_, t) => start + growth * t);
  const inflow = Array(15).fill(0), outflow = Array(15).fill(0), profit = Array(12).fill(0);
  const margin = PKG.price - PKG.tutor - PKG.other;
  n.forEach((k, t) => {
    // A package of 8 lessons: half of the lessons in month t, half in month t + 1.
    if (fam === 'before') inflow[t] += k * PKG.price;
    else if (fam === 'monthly') { inflow[t] += k * PKG.price / 2; inflow[t + 1] += k * PKG.price / 2; }
    else inflow[t + 2] += k * PKG.price;
    const lag = tut === 'after' ? 1 : 0;
    outflow[t + lag] += k * (PKG.tutor + PKG.other) / 2; outflow[t + 1 + lag] += k * (PKG.tutor + PKG.other) / 2;
    profit[t] += k * margin / 2; if (t + 1 < 12) profit[t + 1] += k * margin / 2;
  });
  let cash = open, book = open; const rows = [];
  for (let t = 0; t < 12; t++) { cash += inflow[t] - outflow[t] - fixed; book += profit[t] - fixed; rows.push({ m: t + 1, cash, book }); }
  return rows;
}
function Cash() {
  const [start, setStart] = useState(20);
  const [growth, setGrowth] = useState(5);
  const [fam, setFam] = useState('before');
  const [tut, setTut] = useState('after');
  const [open, setOpen] = useState(5000000);
  const fixed = 6000000;
  const rows = useMemo(() => cashModel({ start, growth, fam, tut, open, fixed }), [start, growth, fam, tut, open]);
  const low = rows.reduce((a, r) => (r.cash < a.cash ? r : a), rows[0]);
  const last = rows[11];
  const ys = rows.flatMap((r) => [r.cash, r.book]);
  const y0 = Math.min(0, ...ys), y1 = Math.max(...ys, 1);
  const gap = last.cash - last.book;
  return (
    <Bench id="cash" title="Profit says one thing, the bank says another"
      lead="A package has 8 lessons over two months: Rp 800.000 from the family, Rp 520.000 for the tutor, Rp 40.000 other costs. Choose when money moves."
      controls={<>
        <Slider id="cash-start" label="Packages sold in month 1" value={start} min={5} max={60} onChange={setStart} show={(v) => fmt(v)} />
        <Slider id="cash-growth" label="More packages each month" value={growth} min={0} max={20} onChange={setGrowth} show={(v) => '+' + fmt(v)} />
        <Choice id="cash-fam" label="Families pay" value={fam} onChange={setFam} options={[['before', 'before the lessons'], ['monthly', 'each month'], ['late', 'a month after']]} />
        <Choice id="cash-tut" label="Tutors are paid" value={tut} onChange={setTut} options={[['after', 'the month after'], ['same', 'in the same month']]} />
        <Slider id="cash-open" label="Cash at the start" value={open} min={0} max={50000000} step={1000000} onChange={setOpen} show={rp} />
      </>}
      out={<>After 12 months the books show {rp(last.book)} (cash at the start plus profit). The bank shows {rp(last.cash)}. {gap > 0
        ? <>The extra {rp(gap)} is not earned yet: it belongs to lessons not taught or to tutors not paid yet. </>
        : gap < 0 ? <>The missing {rp(-gap)} is money that families still owe. </> : null}
        {low.cash < 0 ? <>The bank account is empty in month {low.m}, at {rp(low.cash)}, even though the books show {rp(low.book)}.</> : <>The lowest cash is {rp(low.cash)} in month {low.m}.</>}</>}
      note={<>A simple model: profit counts each lesson in the month it is taught; cash counts money on the day it moves. Fixed costs are {rp(fixed)} a month. Cash(month) = cash(month before) + money in − money out − fixed costs. No tax, no refunds, no late payers. Invented numbers.</>}>
      <Plot h={260} m={{ l: 64 }} xd={[1, 12]} yd={[y0, y1 * 1.05]} xl="month" yf={rpk} xt={[1, 3, 6, 9, 12]} label="Cash in the bank and the books, month by month">
        {({ x, y, clip }) => <g clipPath={clip}>
          <line x1={x(1)} x2={x(12)} y1={y(0)} y2={y(0)} className="cash-zero" />
          <path d={path(rows.map((r) => [x(r.m), y(r.book)]))} className="cash-book" />
          <path d={path(rows.map((r) => [x(r.m), y(r.cash)]))} className="cash-bank" />
          {rows.map((r) => <circle key={r.m} cx={x(r.m)} cy={y(r.cash)} r={3.5} className={r.cash < 0 ? 'cash-pt neg' : 'cash-pt'} />)}
        </g>}
      </Plot>
      <Legend items={[['var(--c1)', 'Cash in the bank', 'line'], ['var(--c2)', 'Cash at the start + profit so far', 'dash']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ density */
function Density() {
  const [n, setN] = useState(60);
  const [k, setK] = useState(10);
  const [p, setP] = useState(0.05);
  const [req, setReq] = useState(40);
  const [ref, W] = useWidth();
  const per = n / k;
  const fill = (kk) => 1 - Math.pow(1 - p, n / kk);
  const f = fill(k), f1 = fill(1);
  const cols = W < 460 ? (k > 6 ? 4 : k > 2 ? 3 : k) : Math.min(k, 5);
  const rowsN = Math.ceil(k / cols), cell = Math.min(150, (W - 8) / cols), H = rowsN * cell;
  const towns = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: k }, (_, t) => {
      const m = Math.floor(n / k) + (t < n % k ? 1 : 0);
      return Array.from({ length: m }, () => { const a = r() * 2 * Math.PI, d = Math.sqrt(r()) * 0.4; return { x: 0.5 + d * Math.cos(a), y: 0.5 + d * Math.sin(a), fit: r() < p }; });
    });
  }, [n, k, p]);
  return (
    <Bench id="density" title="The same tutors in one town or in ten"
      lead="A request fits a tutor only when subject, level, free hours and travel time all fit. More tutors in one place give each family more chances."
      controls={<>
        <Slider id="density-tutors" label="Tutors in total" value={n} min={10} max={200} step={10} onChange={setN} show={(v) => fmt(v)} />
        <Slider id="density-towns" label="Towns they are spread over" value={k} min={1} max={10} onChange={setK} show={(v) => fmt(v)} />
        <Slider id="density-fit" label="Chance that one tutor fits a request" value={p} min={0.01} max={0.2} step={0.01} onChange={setP} show={(v) => pct(v)} />
        <Slider id="density-req" label="Requests each week" value={req} min={10} max={200} step={10} onChange={setReq} show={(v) => fmt(v)} />
      </>}
      out={<>{fmt(n)} tutors in {k} {k === 1 ? 'town' : 'towns'}: about {fmt(per, 1)} in each. A request finds at least one fitting tutor in {pct(f)} of cases, so about {fmt(req * f)} of {fmt(req)} requests a week can be served. With all tutors in one town it would be {pct(f1)}.</>}
      note={<>A simple model: chance to serve a request = 1 − (1 − p)<sup>n ÷ k</sup>, with p the chance that one tutor fits, n tutors and k towns. It assumes that requests do not compete for the same tutor and that each tutor serves one town. The dots are one random draw (filled dot = this tutor fits the request in the middle).</>}>
      <div ref={ref} className="density-map">
        <svg width={W} height={H} role="img" aria-label={k + ' towns, each with about ' + fmt(per, 1) + ' tutors'}>
          {towns.map((dots, t) => {
            const cx = (t % cols) * cell, cy = Math.floor(t / cols) * cell, s = cell - 8;
            const any = dots.some((d) => d.fit);
            return <g key={t} transform={'translate(' + (cx + 4) + ',' + (cy + 4) + ')'}>
              <circle cx={s / 2} cy={s / 2} r={s * 0.46} className={any ? 'density-town ok' : 'density-town'} />
              {dots.map((d, i) => <circle key={i} cx={d.x * s} cy={d.y * s} r={Math.max(2.2, s / 40)} className={d.fit ? 'density-tutor fit' : 'density-tutor'} />)}
              <path d={`M${s / 2},${s / 2 - 6}l2,4.5h4.5l-3.6,2.8,1.4,4.6-4.3-2.8-4.3,2.8,1.4-4.6-3.6-2.8h4.5z`} className="density-req" />
            </g>;
          })}
        </svg>
      </div>
      <Plot h={170} xd={[1, 10]} yd={[0, 1]} xl="number of towns" yl="requests served" yf={(v) => pct(v + 0)} xt={[1, 2, 4, 6, 8, 10]} label="Share of requests served against the number of towns">
        {({ x, y }) => <g>
          <path d={path(Array.from({ length: 91 }, (_, i) => { const kk = 1 + i / 10; return [x(kk), y(fill(kk))]; }))} className="density-curve" />
          <circle cx={x(k)} cy={y(f)} r={6} className="density-now" />
        </g>}
      </Plot>
    </Bench>
  );
}

/* ------------------------------------------------------------------ funnel */
function Funnel() {
  const [budget, setBudget] = useState(3000000);
  const [cpm, setCpm] = useState(20000);
  const [ctr, setCtr] = useState(0.01);
  const [chat, setChat] = useState(0.1);
  const [first, setFirst] = useState(0.3);
  const [pack, setPack] = useState(0.5);
  const views = (budget / cpm) * 1000, clicks = views * ctr, chats = clicks * chat, firsts = chats * first, packs = firsts * pack;
  const cost = packs > 0 ? budget / packs : Infinity;
  const steps = [['click', ctr], ['chat', chat], ['first lesson', first], ['package', pack]];
  const worst = steps.reduce((a, s) => (s[1] < a[1] ? s : a), steps[0]);
  return (
    <Bench id="funnel" title="From an ad to a new family"
      lead="Each step loses people. The cost of one new family is the money spent divided by the families who stay to the end."
      controls={<>
        <Slider id="funnel-budget" label="Ad money this month" value={budget} min={500000} max={10000000} step={500000} onChange={setBudget} show={rp} />
        <Slider id="funnel-cpm" label="Price of 1,000 views" value={cpm} min={5000} max={60000} step={1000} onChange={setCpm} show={rp} />
        <Slider id="funnel-ctr" label="Views that click" value={ctr} min={0.002} max={0.05} step={0.001} onChange={setCtr} show={(v) => pct(v, 1)} />
        <Slider id="funnel-chat" label="Clicks that start a chat" value={chat} min={0.01} max={0.4} step={0.01} onChange={setChat} show={(v) => pct(v)} />
        <Slider id="funnel-first" label="Chats that book a first lesson" value={first} min={0.05} max={0.8} step={0.05} onChange={setFirst} show={(v) => pct(v)} />
        <Slider id="funnel-pack" label="First lessons that buy a package" value={pack} min={0.1} max={0.9} step={0.05} onChange={setPack} show={(v) => pct(v)} />
      </>}
      out={<>{rp(budget)} buys {fmt(views)} views, {fmt(clicks)} clicks, {fmt(chats)} chats, {fmt(firsts)} first lessons and {fmt(packs, 1)} packages. One new family costs {Number.isFinite(cost) ? rp(cost) : 'more than any budget'}. The smallest step is "{worst[0]}" at {pct(worst[1], 1)}: half as many losses there would help most.</>}
      note={<>A simple model: views = money ÷ price of 1,000 views × 1,000; each next number = the one before × its rate; cost of one new family = money ÷ packages. It assumes that the rates stay the same when you spend more, which is rarely true, and that the ad caused each chat. Invented numbers.</>}>
      <Bars label="Numbers at each step, on a log scale" max={Math.log10(Math.max(views, 10)) + 1} f={(lv) => { const v = Math.pow(10, lv - 1); return fmt(v, v < 100 && v % 1 ? 1 : 0); }} rows={[
        ['Views', views, 'var(--c1)'], ['Clicks', clicks, 'var(--c1)'], ['Chats', chats, 'var(--c2)'], ['First lessons', firsts, 'var(--c3)'], ['Packages', packs, 'var(--c4)']].map(([t, v, c]) => [t, Math.log10(Math.max(v, 0.1)) + 1, c])} />
      <p className="funnel-hint">The bars use a log scale: each equal length of bar means ten times more people. Each row is {pct(ctr, 1)}, {pct(chat)}, {pct(first)} and {pct(pack)} of the row above.</p>
    </Bench>
  );
}

/* ------------------------------------------------------------------ lifetime */
function Lifetime() {
  const [r, setR] = useState(0.8);
  const [m, setM] = useState(240000);
  const [cac, setCac] = useState(300000);
  const [d, setD] = useState(0.01);
  const months = 24;
  const rows = Array.from({ length: months }, (_, t) => m * Math.pow(r, t) / Math.pow(1 + d, t));
  let cum = 0; const cums = rows.map((v) => (cum += v));
  const value = m * (1 + d) / (1 + d - r);
  const stay = 1 / (1 - r);
  const pay = cums.findIndex((c) => c >= cac);
  const ymax = Math.max(value, cac) * 1.1;
  return (
    <Bench id="lifetime" title="What is one family worth?"
      lead="Each month some families stop. The money that one family leaves over its whole stay sets the limit for what you can pay to win it."
      controls={<>
        <Slider id="lifetime-stay" label="Families that stay each month" value={r} min={0.5} max={0.95} step={0.01} onChange={setR} show={(v) => pct(v)} />
        <Slider id="lifetime-margin" label="Margin from one family each month" value={m} min={50000} max={600000} step={10000} onChange={setM} show={rp} />
        <Slider id="lifetime-cac" label="Cost to win one family" value={cac} min={50000} max={2000000} step={50000} onChange={setCac} show={rp} />
        <Slider id="lifetime-disc" label="Value lost each month of waiting" value={d} min={0} max={0.03} step={0.005} onChange={setD} show={(v) => pct(v, 1)} />
      </>}
      out={<>A family stays {fmt(stay, 1)} months on average and leaves {rp(value)} of margin over its stay. Winning it costs {rp(cac)}, {value > cac ? <>so each new family adds {rp(value - cac)}. The cost is paid back in month {pay + 1}.</> : <>so each new family loses {rp(cac - value)}. Do not buy more families at this price.</>}</>}
      note={<>A simple model: value = m × (1 + d) ÷ (1 + d − r), the sum of m × r<sup>t</sup> ÷ (1 + d)<sup>t</sup> over all months t = 0, 1, 2 and so on. Average stay = 1 ÷ (1 − r). It assumes that the share that stays is the same each month, which is rarely true: families often leave at the end of the school year. Invented numbers.</>}>
      <Plot h={250} m={{ l: 64 }} xd={[0.5, months + 0.5]} yd={[0, ymax]} xl="month" yf={rpk} xt={[1, 6, 12, 18, 24]} label="Margin of one family, month by month, and the sum so far">
        {({ x, y }) => {
          const bw = Math.max(2, (x(2) - x(1)) * 0.7);
          return <g>
            {rows.map((v, t) => <rect key={t} x={x(t + 1) - bw / 2} y={y(v)} width={bw} height={y(0) - y(v)} className="lifetime-bar" />)}
            <path d={path(cums.map((c, t) => [x(t + 1), y(c)]))} className="lifetime-cum" />
            <line x1={x(0.5)} x2={x(months + 0.5)} y1={y(cac)} y2={y(cac)} className="lifetime-cac" />
            <text x={x(months + 0.5) - 4} y={y(cac) - 6} textAnchor="end" className="lifetime-lab">cost to win one family</text>
          </g>;
        }}
      </Plot>
      <Legend items={[['var(--c1)', 'Margin in that month'], ['var(--c2)', 'Sum so far', 'line'], ['var(--red)', 'Cost to win one family', 'dash']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ negotiation */
function Negotiation() {
  const [top, setTop] = useState(85000);
  const [meet, setMeet] = useState(8);
  const [setup, setSetup] = useState(160000);
  const [fee, setFee] = useState(65000);
  const other = 5000;
  const low = fee + other + setup / meet;
  const deal = top >= low;
  const mid = (top + low) / 2;
  const [ref, W] = useWidth();
  const a = 50000, b = 140000, L = 16, R = W - 16;
  const X = (v) => L + ((clamp(v, a, b) - a) / (b - a)) * (R - L);
  const tk = [50000, 70000, 90000, 110000, 130000];
  return (
    <Bench id="negotiation" title="Is there a price that both sides accept?"
      lead="Sari pays at most her limit for one hour. The firm needs at least its own limit. A deal exists only where the two ranges overlap."
      controls={<>
        <Slider id="negotiation-top" label="Highest price Sari accepts (per hour)" value={top} min={60000} max={130000} step={1000} onChange={setTop} show={rp} />
        <Choice id="negotiation-meet" label="Meetings in the package" value={meet} onChange={setMeet} options={[[4, '4'], [8, '8'], [12, '12'], [16, '16']]} />
        <Slider id="negotiation-setup" label="Cost to start one package (match, first visit)" value={setup} min={0} max={400000} step={20000} onChange={setSetup} show={rp} />
        <Slider id="negotiation-fee" label="Fee for the tutor (per hour)" value={fee} min={40000} max={100000} step={5000} onChange={setFee} show={rp} />
      </>}
      out={deal
        ? <>The firm needs at least {rp(low)} per hour for {meet} meetings. Sari accepts up to {rp(top)}. Every price between them is a deal: the range is {rp(top - low)} wide, and the middle is {rp(mid)}.</>
        : <>The firm needs at least {rp(low)} per hour for {meet} meetings, but Sari accepts at most {rp(top)}. No price works. Change the offer, not only the price: {meet < 16 ? 'try a longer package, which spreads the start cost over more meetings.' : 'try a lower start cost or a different tutor.'}</>}
      note={<>A simple model: the firm's lowest price per hour = tutor fee + {rp(other)} other costs + start cost ÷ meetings. The deal range is from that price up to Sari's limit. In a real talk neither side knows the other limit. Invented numbers.</>}>
      <div ref={ref} className="negotiation-line">
        <svg width={W} height={130} role="img" aria-label={deal ? 'The ranges overlap from ' + rp(low) + ' to ' + rp(top) : 'The ranges do not overlap'}>
          <rect x={X(a)} y={22} width={Math.max(0, X(top) - X(a))} height={22} className="negotiation-fam" />
          <text x={X(a) + 4} y={16} className="negotiation-lab">Sari accepts</text>
          <rect x={X(low)} y={56} width={Math.max(0, X(b) - X(low))} height={22} className="negotiation-firm" />
          <text x={Math.min(X(low) + 4, R - 110)} y={92} className="negotiation-lab">The firm accepts</text>
          {deal && <rect x={X(low)} y={18} width={Math.max(2, X(top) - X(low))} height={64} className="negotiation-zone" />}
          {deal && <text x={(X(low) + X(top)) / 2} y={52} textAnchor="middle" className="negotiation-zlab">deal</text>}
          {tk.map((t) => <g key={t}><line x1={X(t)} x2={X(t)} y1={100} y2={106} className="negotiation-tick" /><text x={X(t)} y={122} textAnchor="middle" className="tick">{fmt(t / 1000)}k</text></g>)}
          <line x1={L} x2={R} y1={100} y2={100} className="negotiation-tick" />
        </svg>
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ reply */
// Published ratios of odds, against a first call within 5 minutes [sales-lead-response-2007].
const REPLY = { contact: [[5, 1], [10, 5], [30, 100]], qualify: [[5, 1], [10, 4], [30, 21]] };
function oddsFactor(kind, t) {
  const pts = REPLY[kind];
  if (t <= 5) return 1;
  for (let i = 1; i < pts.length; i++) {
    const [t0, f0] = pts[i - 1], [t1, f1] = pts[i];
    if (t <= t1) { const u = (Math.log(t) - Math.log(t0)) / (Math.log(t1) - Math.log(t0)); return Math.exp(Math.log(f0) + u * (Math.log(f1) - Math.log(f0))); }
  }
  return pts[pts.length - 1][1];
}
function Reply() {
  const [t, setT] = useState(12);
  const [p0, setP0] = useState(0.3);
  const [kind, setKind] = useState('qualify');
  const [half, setHalf] = useState(false);
  const [fams, setFams] = useState(100);
  const chance = (m) => { let f = oddsFactor(kind, m); if (half) f = Math.sqrt(f); const o = p0 / (1 - p0) / f; return o / (1 + o); };
  const pt = chance(t);
  const curve = Array.from({ length: 59 }, (_, i) => 1 + i * 0.5).map((m) => [m, chance(m)]);
  const word = kind === 'qualify' ? 'become a real buyer' : 'are reached';
  return (
    <Bench id="reply" title="How fast must the first answer be?"
      lead="A study of more than 15,000 web leads found that the odds fell steeply with each minute before the first call. Move the answer time and see what that would mean for 100 families."
      controls={<>
        <Slider id="reply-min" label="Minutes to the first answer" value={t} min={1} max={30} step={1} onChange={setT} show={(v) => fmt(v) + ' min'} />
        <Slider id="reply-p0" label="Chance with an answer within 5 minutes" value={p0} min={0.05} max={0.8} step={0.01} onChange={setP0} show={(v) => pct(v)} />
        <Choice id="reply-kind" label="Outcome" value={kind} onChange={setKind} options={[['qualify', 'becomes a buyer'], ['contact', 'is reached']]} />
        <Slider id="reply-fams" label="Families who write each month" value={fams} min={20} max={500} step={10} onChange={setFams} show={(v) => fmt(v)} />
        <Check id="reply-half" label="Assume half of the drop comes from other causes (not the delay)" value={half} onChange={setHalf} />
      </>}
      out={<>With an answer after {t} minutes the model gives {pct(pt, 1)} that a family will {word}, against {pct(p0)} within 5 minutes. Of {fmt(fams)} families that is {fmt(fams * pt)} against {fmt(fams * p0)}. {half ? 'Even with half of the drop removed, slow answers cost families.' : 'Remember: the study shows a link, not a proven cause.'}</>}
      note={<>A simple model: odds = p ÷ (1 − p); new odds = odds ÷ factor; chance = new odds ÷ (1 + new odds). The factors are from the study: 4 at 10 minutes and 21 at 30 minutes to qualify; 5 and 100 to reach the person. Between these points the line is our own interpolation (on a log scale). The study covered phone calls in 2007, not chat. "Half from other causes" takes the square root of each factor.</>}>
      <Plot h={240} xd={[0, 30]} yd={[0, Math.max(0.1, p0 * 1.1)]} xl="minutes to the first answer" yl={kind === 'qualify' ? 'chance to become a buyer' : 'chance to reach'} yf={(v) => pct(v + 0)} xt={[0, 5, 10, 15, 20, 25, 30]} label="Chance of the outcome against the minutes to the first answer">
        {({ x, y, top, bottom }) => <g>
          <path d={path([[x(0), y(p0)], ...curve.map(([m, c]) => [x(m), y(c)])])} className="reply-curve" />
          {REPLY[kind].map(([m]) => <circle key={m} cx={x(m)} cy={y(chance(m))} r={5} className="reply-pub" />)}
          <line x1={x(t)} x2={x(t)} y1={top} y2={bottom} className="reply-now" />
          <circle cx={x(t)} cy={y(pt)} r={6} className="reply-dot" />
        </g>}
      </Plot>
      <Legend items={[['var(--c2)', 'Points from the study', 'dot'], ['var(--c1)', 'Our interpolation', 'line']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ queue */
function erlang(lam, s, c) {
  // lam: arrivals per hour; s: minutes per chat; c: people who answer.
  const a = (lam * s) / 60;
  if (a >= c) return { a, rho: a / c, C: 1, wq: Infinity };
  let sum = 0, term = 1;
  for (let k = 0; k < c; k++) { if (k > 0) term *= a / k; sum += term; }
  const top = term * (a / c) * (c / (c - a)); // a^c / c! × c / (c − a)
  const C = top / (sum + top);
  return { a, rho: a / c, C, wq: (C * s) / (c - a) };
}
function Queue() {
  const [lam, setLam] = useState(18);
  const [s, setS] = useState(5);
  const [c, setC] = useState(2);
  const [goal, setGoal] = useState(2);
  const q = erlang(lam, s, c);
  const within = Number.isFinite(q.wq) ? 1 - q.C * Math.exp(-((c - q.a) * goal) / s) : 0;
  const curve = (cc) => Array.from({ length: 121 }, (_, i) => i * 0.5).map((l) => [l, erlang(l, s, cc).wq]).filter(([, w]) => Number.isFinite(w));
  const ymax = 30;
  return (
    <Bench id="queue" title="How long does a family wait for an answer?"
      lead="Chats arrive at random. When people who answer are busy most of the time, the wait grows faster and faster."
      controls={<>
        <Slider id="queue-rate" label="Chats in the hour" value={lam} min={1} max={60} onChange={setLam} show={(v) => fmt(v)} />
        <Slider id="queue-min" label="Minutes of work for each chat" value={s} min={1} max={20} step={0.5} onChange={setS} show={(v) => fmt(v, 1) + ' min'} />
        <Slider id="queue-staff" label="People who answer" value={c} min={1} max={8} onChange={setC} show={(v) => fmt(v)} />
        <Slider id="queue-goal" label="Goal: first answer within" value={goal} min={0.5} max={10} step={0.5} onChange={setGoal} show={(v) => fmt(v, 1) + ' min'} />
      </>}
      out={Number.isFinite(q.wq)
        ? <>The work is {fmt(q.a, 2)} hours of chat in each hour for {c} {c === 1 ? 'person' : 'people'}, so they are busy {pct(q.rho)} of the time. {pct(q.C)} of families must wait. The average wait is {mins(q.wq)}, and {pct(within)} get an answer within {fmt(goal, 1)} minutes.</>
        : <>The work is {fmt(q.a, 2)} hours of chat in each hour, but {c} {c === 1 ? 'person gives' : 'people give'} only {c} hours. The queue grows without end, and nobody can promise an answer within {fmt(goal, 1)} minutes. Add a person or cut the minutes for each chat.</>}
      note={<>A simple model (Erlang C): a = chats per hour × minutes ÷ 60; P(wait) = [a<sup>c</sup> ÷ c! × c ÷ (c − a)] ÷ [Σ<sub>k=0..c−1</sub> a<sup>k</sup> ÷ k! + a<sup>c</sup> ÷ c! × c ÷ (c − a)]; average wait = P(wait) × minutes ÷ (c − a); share within T = 1 − P(wait) × e<sup>−(c − a) × T ÷ minutes</sup>. It assumes random arrivals, random chat lengths, no family who gives up, and one chat at a time for each person.</>}>
      <Plot h={250} xd={[0, 60]} yd={[0, ymax]} xl="chats in the hour" yl="average wait (minutes)" xf={(v) => fmt(v + 0)} yf={(v) => fmt(v + 0)} label="Average wait against chats in the hour, for this team and for one more person">
        {({ x, y, clip }) => <g clipPath={clip}>
          <path d={path(curve(c).map(([l, w]) => [x(l), y(Math.min(w, ymax * 2))]))} className="queue-now" />
          <path d={path(curve(c + 1).map(([l, w]) => [x(l), y(Math.min(w, ymax * 2))]))} className="queue-more" />
          <line x1={x((60 * c) / s)} x2={x((60 * c) / s)} y1={y(0)} y2={y(ymax)} className="queue-cap" />
          {Number.isFinite(q.wq) && <circle cx={x(lam)} cy={y(Math.min(q.wq, ymax))} r={6} className="queue-dot" />}
        </g>}
      </Plot>
      <Legend items={[['var(--c1)', c + (c === 1 ? ' person' : ' people'), 'line'], ['var(--c3)', (c + 1) + ' people', 'dash'], ['var(--grey)', 'limit: the team is always busy', 'dash']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ bottleneck */
const STEPS = ['Answer the chat', 'Find a tutor', 'Tutor confirms', 'Plan the first lesson', 'Check the payment'];
function Bottleneck() {
  const [cap, setCap] = useState([40, 12, 20, 25, 30]);
  const [dem, setDem] = useState(18);
  const [days, setDays] = useState(5);
  const set = (i) => (v) => setCap((c) => c.map((x, j) => (j === i ? v : x)));
  const min = Math.min(...cap), b = cap.indexOf(min);
  const flow = Math.min(dem, min);
  const wait = Math.max(0, dem - min) * days;
  const [ref, W] = useWidth();
  const rowH = 44, H = STEPS.length * rowH + 30, lab = W < 480 ? 0 : 150, left = lab + 8, right = W - 50;
  const X = (v) => left + (v / 60) * (right - left);
  const spare = cap.map((c, i) => [STEPS[i], c - flow]).filter((_, i) => i !== b);
  return (
    <Bench id="bottleneck" title="Which step limits the whole flow?"
      lead="A new family passes five steps. Each step can handle a number of families a day. The slowest step sets the pace of all."
      controls={<>
        <Slider id="bottleneck-demand" label="New families each day" value={dem} min={1} max={60} onChange={setDem} show={(v) => fmt(v)} />
        {STEPS.map((t, i) => <Slider key={t} id={'bottleneck-step' + (i + 1)} label={(i + 1) + '. ' + t + ' (a day)'} value={cap[i]} min={1} max={60} onChange={set(i)} show={(v) => fmt(v)} />)}
        <Slider id="bottleneck-days" label="Days" value={days} min={1} max={20} onChange={setDays} show={(v) => fmt(v)} />
      </>}
      out={<>{dem > min
        ? <>Step {b + 1}, "{STEPS[b]}", is the bottleneck: only {fmt(min)} families a day pass. {fmt(dem - min)} a day wait in front of it, so after {days} {days === 1 ? 'day' : 'days'} {fmt(wait)} families wait. </>
        : <>All {fmt(dem)} families a day pass, {fmt(dem * days)} in {days} {days === 1 ? 'day' : 'days'}. The tightest step is {b + 1}, "{STEPS[b]}", with room for {fmt(min - dem)} more. </>}
        Spare room at the other steps: {spare.map(([t, v]) => t.toLowerCase() + ' ' + fmt(v)).join(', ')}. More room there does not help.</>}
      note={<>A simple model: flow = the smallest of demand and the capacity of each step; families waiting = (demand − smallest capacity) × days. It ignores days with more or fewer requests, which make queues longer, and steps that share the same people. Invented numbers.</>}>
      <div ref={ref} className="bottleneck-pic">
        <svg width={W} height={H} role="img" aria-label={'Capacity of each step; the smallest is step ' + (b + 1)}>
          {STEPS.map((t, i) => {
            const yy = 8 + i * rowH;
            return <g key={t}>
              {lab > 0 && <text x={lab} y={yy + 20} textAnchor="end" className="bottleneck-lab">{(i + 1) + '. ' + t}</text>}
              {lab === 0 && <text x={left} y={yy + 6} className="bottleneck-lab">{(i + 1) + '. ' + t}</text>}
              <rect x={left} y={yy + (lab ? 6 : 10)} width={X(cap[i]) - left} height={lab ? 22 : 18} className={i === b ? 'bottleneck-bar min' : 'bottleneck-bar'} />
              <rect x={left} y={yy + (lab ? 6 : 10) + (lab ? 14 : 11)} width={X(flow) - left} height={lab ? 8 : 7} className="bottleneck-flow" />
              <text x={X(cap[i]) + 6} y={yy + (lab ? 22 : 24)} className="bottleneck-num">{cap[i]}</text>
            </g>;
          })}
          <line x1={X(dem)} x2={X(dem)} y1={4} y2={H - 22} className="bottleneck-dem" />
          <text x={clamp(X(dem), left + 30, right - 30)} y={H - 6} textAnchor="middle" className="bottleneck-lab">demand {dem}</text>
        </svg>
      </div>
      <Legend items={[['var(--c1)', 'Capacity of the step'], ['var(--c2)', 'Capacity of the bottleneck'], ['var(--c3)', 'Families that pass'], ['var(--ink)', 'New families each day', 'dash']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ bullwhip */
function bullwhipRun({ alpha, lead, shape, share }) {
  const r = rng(11), T = 40;
  const dem = Array.from({ length: T }, (_, t) => {
    const base = shape === 'step' ? (t >= 6 ? 110 : 100) : shape === 'spike' ? (t === 6 ? 120 : 100) : 100;
    return base + (r() - 0.5) * 2;
  });
  const stage = (inc, sig) => {
    let f = sig[0], S = (lead + 1) * f;
    return inc.map((x, t) => { f = alpha * sig[t] + (1 - alpha) * f; const S2 = (lead + 1) * f; const o = Math.max(0, x + S2 - S); S = S2; return o; });
  };
  const o1 = stage(dem, dem);
  const o2 = stage(o1, share ? dem : o1);
  return { dem, o1, o2 };
}
function Bullwhip() {
  const [alpha, setAlpha] = useState(0.5);
  const [lead, setLead] = useState(2);
  const [shape, setShape] = useState('step');
  const [share, setShare] = useState(false);
  const run = useMemo(() => bullwhipRun({ alpha, lead, shape, share }), [alpha, lead, shape, share]);
  const span = (a) => Math.max(...a) - Math.min(...a);
  const s0 = span(run.dem), s1 = span(run.o1), s2 = span(run.o2);
  const ymax = Math.max(140, ...run.o2, ...run.o1) * 1.05;
  return (
    <Bench id="bullwhip" title="A small change in demand, a big swing upstream"
      lead="Families ask for lesson hours. The service team asks tutors to keep hours free. The tutor team recruits and trains tutors. Each team plans with its own forecast and a delay."
      controls={<>
        <Choice id="bullwhip-shape" label="Change in demand" value={shape} onChange={setShape} options={[['step', '+10% from week 7'], ['spike', 'one busy week'], ['flat', 'no change']]} />
        <Slider id="bullwhip-alpha" label="How fast each team reacts to new numbers" value={alpha} min={0.1} max={0.9} step={0.1} onChange={setAlpha} show={(v) => fmt(v, 1)} />
        <Slider id="bullwhip-lead" label="Weeks of delay before new hours are ready" value={lead} min={0} max={4} onChange={setLead} show={(v) => fmt(v)} />
        <Check id="bullwhip-share" label="The tutor team sees the real requests of families" value={share} onChange={setShare} />
      </>}
      out={<>Over 40 weeks the requests of families moved within {fmt(s0)} hours. The hours that the service team asked for moved within {fmt(s1)}, and the hours that the tutor team planned within {fmt(s2)}: {fmt(s2 / Math.max(1, s0), 1)} times the swing of real demand.{share ? ' Shared numbers make the last swing smaller.' : ''}</>}
      note={<>A simple model: forecast(t) = α × new number + (1 − α) × forecast(t − 1); target = (delay + 1) × forecast; order = number received + target(t) − target(t − 1), never below 0. Each team passes its order to the next. Real teams also over-react to shortages, so real swings are often larger. Invented numbers with small random noise.</>}>
      <Plot h={260} xd={[1, 40]} yd={[0, ymax]} xl="week" yl="hours a week" yf={(v) => fmt(v + 0)} label="Weekly hours: requests of families, hours asked by the service team, hours planned by the tutor team">
        {({ x, y, clip }) => <g clipPath={clip}>
          <path d={path(run.dem.map((v, t) => [x(t + 1), y(v)]))} className="bullwhip-d" />
          <path d={path(run.o1.map((v, t) => [x(t + 1), y(v)]))} className="bullwhip-1" />
          <path d={path(run.o2.map((v, t) => [x(t + 1), y(v)]))} className="bullwhip-2" />
        </g>}
      </Plot>
      <Legend items={[['var(--c1)', 'Requests of families', 'line'], ['var(--c2)', 'Hours the service team asks for', 'line'], ['var(--c3)', 'Hours the tutor team plans', 'line']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ buffer */
const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
function Phi(z) { // normal distribution function (Abramowitz and Stegun 7.1.26)
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
  return z >= 0 ? (1 + e) / 2 : (1 - e) / 2;
}
function invPhi(p) { let lo = -6, hi = 6; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Phi(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
function Buffer() {
  const [mu, setMu] = useState(10);
  const [sd, setSd] = useState(4);
  const [S, setS] = useState(14);
  const [hold, setHold] = useState(15000);
  const [lose, setLose] = useState(60000);
  const z = (S - mu) / sd;
  const short = 1 - Phi(z);
  const missing = sd * (phi(z) - z * (1 - Phi(z)));
  const cr = lose / (lose + hold);
  const best = mu + invPhi(cr) * sd;
  const lo = Math.max(0, mu - 4 * sd), hi = mu + 4 * sd;
  const pts = Array.from({ length: 121 }, (_, i) => lo + (i / 120) * (hi - lo));
  const ymax = phi(0) / sd * 1.15;
  return (
    <Bench id="buffer" title="How many standby hours are enough?"
      lead="Each week some tutors cancel and some families need a new tutor fast. Standby tutors cover these hours, but each standby hour costs money."
      controls={<>
        <Slider id="buffer-mean" label="Hours needed on average each week" value={mu} min={2} max={40} onChange={setMu} show={(v) => fmt(v)} />
        <Slider id="buffer-sd" label="Usual spread (standard deviation)" value={sd} min={1} max={12} onChange={setSd} show={(v) => fmt(v)} />
        <Slider id="buffer-stock" label="Standby hours kept each week" value={S} min={0} max={60} onChange={setS} show={(v) => fmt(v)} />
        <Slider id="buffer-hold" label="Cost of one standby hour" value={hold} min={5000} max={60000} step={5000} onChange={setHold} show={rp} />
        <Slider id="buffer-lose" label="Loss when a family gets no tutor (per hour)" value={lose} min={10000} max={200000} step={10000} onChange={setLose} show={rp} />
      </>}
      out={<>With {fmt(S)} standby hours, the need is larger in {pct(short, 1)} of weeks (z = {fmt(z, 2)}). On average {fmt(missing, 1)} hours a week find no tutor. The standby costs {rp(S * hold)} a week. The cost of each side is balanced at about {fmt(Math.max(0, best), 0)} hours, which covers {pct(cr)} of weeks.</>}
      note={<>A simple model: need ~ normal(mean, spread); z = (standby − mean) ÷ spread; chance to run short = 1 − Φ(z); hours short on average = spread × [φ(z) − z × (1 − Φ(z))]. Best standby covers the share lose ÷ (lose + cost) of weeks (the critical ratio). Real needs are counts and can have fat tails, so the normal curve is a first guess. Invented numbers.</>}>
      <Plot h={230} xd={[lo, hi]} yd={[0, ymax]} xl="hours needed in a week" xf={(v) => fmt(v + 0)} yt={null} label="Normal curve of the weekly need with the share above the standby hours">
        {({ x, y, clip }) => <g clipPath={clip}>
          <path d={path([[x(Math.max(S, lo)), y(0)], ...pts.filter((v) => v >= S).map((v) => [x(v), y(phi((v - mu) / sd) / sd)]), [x(hi), y(0)]]) + 'Z'} className="buffer-short" />
          <path d={path(pts.map((v) => [x(v), y(phi((v - mu) / sd) / sd)]))} className="buffer-curve" />
          <line x1={x(S)} x2={x(S)} y1={y(0)} y2={y(ymax)} className="buffer-s" />
          <line x1={x(best)} x2={x(best)} y1={y(0)} y2={y(ymax)} className="buffer-best" />
        </g>}
      </Plot>
      <Legend items={[['var(--c2)', 'Weeks with too few standby hours'], ['var(--c1)', 'Your standby hours', 'line'], ['var(--c3)', 'Balanced choice', 'dash']]} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ route */
const HOMES = { S: [1.2, 1.5], A: [7.5, 6.8], B: [2.6, 5.9], C: [8.6, 2.0], D: [5.0, 3.6], E: [4.2, 7.6] };
const NAMES = ['A', 'B', 'C', 'D', 'E'];
const dist = (p, q) => Math.hypot(HOMES[p][0] - HOMES[q][0], HOMES[p][1] - HOMES[q][1]) * 1.3;
const routeLen = (o, back) => { let s = 0, prev = 'S'; for (const h of o) { s += dist(prev, h); prev = h; } return s + (back && o.length ? dist(prev, 'S') : 0); };
function perms(a) { return a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])); }
function Route() {
  const [order, setOrder] = useState(['A', 'B', 'C', 'D', 'E']);
  const [back, setBack] = useState(true);
  const [show, setShow] = useState(false);
  const best = useMemo(() => perms(NAMES).reduce((a, p) => (routeLen(p, back) < routeLen(a, back) ? p : a)), [back]);
  const [ref, W] = useWidth();
  const H = Math.min(320, W * 0.75), sx = (W - 30) / 10, sy = (H - 30) / 8;
  const P = (h) => [15 + HOMES[h][0] * sx, H - 15 - HOMES[h][1] * sy];
  const done = order.length === 5;
  const mine = routeLen(order, back), opt = routeLen(best, back);
  const line = (o) => path([P('S'), ...o.map(P), ...(back && o.length === 5 ? [P('S')] : [])]);
  const add = (h) => setOrder((o) => (o.includes(h) ? o : [...o, h]));
  return (
    <Bench id="route" title="In which order should the tutor visit five homes?"
      lead="A tutor starts at home (S) and teaches in five homes on Saturday. Press the homes in the order of the visits. Then compare with the best order."
      controls={<>
        <div className="route-pick" role="group" aria-label="Homes in visit order">
          {NAMES.map((h) => <button key={h} type="button" data-testid={'route-home-' + h} disabled={order.includes(h)} onClick={() => add(h)}>{'Home ' + h}</button>)}
        </div>
        <div className="route-pick">
          <button type="button" data-testid="route-clear" onClick={() => setOrder([])}>Start again</button>
          <button type="button" data-testid="route-alpha" onClick={() => setOrder(['A', 'B', 'C', 'D', 'E'])}>A to E</button>
        </div>
        <Choice id="route-back" label="At the end" value={back} onChange={setBack} options={[[true, 'return home'], [false, 'stay at the last home']]} />
        <Check id="route-best" label="Show the best order" value={show} onChange={setShow} />
      </>}
      out={done
        ? <>Your order S, {order.join(', ')}{back ? ', S' : ''} is {fmt(mine, 1)} km, about {fmt(mine / 20 * 60)} minutes at 20 km an hour. The best order ({best.join(', ')}) is {fmt(opt, 1)} km. {mine - opt < 0.05 ? 'You found it.' : 'Your route is ' + pct((mine - opt) / opt) + ' longer, ' + fmt((mine - opt) / 20 * 60) + ' minutes more on the road.'}{show ? ' The wide green line on the map is the best route.' : ''}</>
        : <>Your order so far: S{order.length ? ', ' + order.join(', ') : ''} ({fmt(mine, 1)} km). Press {5 - order.length} more {5 - order.length === 1 ? 'home' : 'homes'}.{show ? ' The best order is ' + best.join(', ') + ', ' + fmt(opt, 1) + ' km.' : ''}</>}
      note={<>A simple model: road km = straight-line km × 1.3. The best order is found by trying all 120 orders of five homes. With 10 homes there are 3,628,800 orders, so real tools use clever search and real road times. The map is invented.</>}>
      <div ref={ref} className="route-map">
        <svg width={W} height={H} role="img" aria-label={'Map with the tutor home and five homes. Your order: ' + order.join(', ')}>
          {show && <path d={line(best)} className="route-best" />}
          <path d={line(order)} className="route-mine" />
          {['S', ...NAMES].map((h) => { const [cx, cy] = P(h); const k = order.indexOf(h); return <g key={h}>
            <circle cx={cx} cy={cy} r={h === 'S' ? 11 : 13} className={h === 'S' ? 'route-start' : k >= 0 ? 'route-home on' : 'route-home'} />
            <text x={cx} y={cy + 4} textAnchor="middle" className={h === 'S' || k >= 0 ? 'route-name on' : 'route-name'}>{h}</text>
            {k >= 0 && <text x={cx + 15} y={cy - 10} className="route-step">{k + 1}</text>}
          </g>; })}
        </svg>
      </div>
      <Legend items={[['var(--c1)', 'Your route', 'line'], ...(show ? [['var(--c3)', 'Best route', 'line']] : [])]} />
    </Bench>
  );
}

export default { unit: Unit, cash: Cash, density: Density, funnel: Funnel, lifetime: Lifetime, negotiation: Negotiation, reply: Reply, queue: Queue, bottleneck: Bottleneck, bullwhip: Bullwhip, buffer: Buffer, route: Route };
