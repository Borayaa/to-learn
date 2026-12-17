// Interactive parts of the group navy2: management (hiring, luck), leadership (delegate) and law (consent, payslip).
// Each part keeps its own state, is deterministic (rng with a fixed seed) and writes its result in words.
import { useMemo, useState } from 'react';
import { Bench, Slider, Choice, Check, Plot, Legend, Bars, rng, gauss, mean, fmt, rp, pct, clamp, path } from '../lib.jsx';

/* ------------------------------------------------------------------ hiring */

// Expected value of the best of n draws from a standard normal distribution, by simulation (fixed seed).
function hireRounds(n, r, rounds, seed) {
  const R = rng(seed);
  const e = Math.sqrt(Math.max(0, 1 - r * r));
  const hired = [];
  for (let k = 0; k < rounds; k++) {
    let best = -Infinity, bestTrue = 0;
    for (let i = 0; i < n; i++) {
      const t = gauss(R);
      const s = r * t + e * gauss(R);
      if (s > best) { best = s; bestTrue = t; }
    }
    hired.push(bestTrue);
  }
  return hired;
}
function histogram(vals, lo, hi, bins) {
  const out = new Array(bins).fill(0);
  const w = (hi - lo) / bins;
  for (const v of vals) { const i = Math.floor((v - lo) / w); if (i >= 0 && i < bins) out[i]++; }
  return out.map((c, i) => [lo + (i + 0.5) * w, c / vals.length]);
}

function Hiring() {
  const [n, setN] = useState(8);
  const [ra, setRa] = useState(0.2);
  const [rb, setRb] = useState(0.45);
  const rounds = 3000;
  const a = useMemo(() => hireRounds(n, ra, rounds, 11), [n, ra]);
  const b = useMemo(() => hireRounds(n, rb, rounds, 11), [n, rb]);
  const ma = mean(a), mb = mean(b);
  const belowA = a.filter((v) => v < 0).length / rounds, belowB = b.filter((v) => v < 0).length / rounds;
  const ha = histogram(a, -3, 3, 24), hb = histogram(b, -3, 3, 24);
  const top = Math.max(...ha.map((p) => p[1]), ...hb.map((p) => p[1])) * 1.1;
  return (
    <Bench id="hiring" title="How good is the tutor that you hire?"
      lead="You meet several applicants and hire the one with the best score. Each method of selection measures true teaching skill with some error. Compare two methods."
      controls={<>
        <Slider id="hiring-n" label="Applicants for one place" value={n} min={2} max={20} onChange={setN} show={(v) => fmt(v)} />
        <Slider id="hiring-ra" label="Method A, a casual talk: validity r" value={ra} min={0} max={0.9} step={0.05} onChange={setRa} show={(v) => fmt(v, 2)} />
        <Slider id="hiring-rb" label="Method B, a structured interview and a short lesson: validity r" value={rb} min={0} max={0.9} step={0.05} onChange={setRb} show={(v) => fmt(v, 2)} />
      </>}
      out={<>With {n} applicants, method A hires a tutor who is on average <b>{fmt(ma, 2)}</b> standard deviations above the average applicant. Method B hires one at <b>{fmt(mb, 2)}</b>. Below the average applicant: {pct(belowA)} of the hires with A, {pct(belowB)} with B.</>}
      note={<>A simple model: score = r × skill + √(1 − r²) × error, with skill and error drawn from a normal distribution. You hire the highest score of n applicants. The expected skill of the hire is r × (the expected best of n draws). The model has no cost of the method, no applicants who say no, and no change of skill after the start. {rounds.toLocaleString('en-US')} simulated rounds with a fixed seed.</>}>
      <Plot h={240} xd={[-3, 3]} yd={[0, top]} xl="true skill of the hire, in standard deviations" yl="share of hires" yf={(v) => pct(Math.max(0, v))} xf={(v) => fmt(v)}
        label={'Distribution of the true skill of the hired tutor. Method A average ' + fmt(ma, 2) + ', method B average ' + fmt(mb, 2)}>
        {({ x, y, clip }) => (
          <g clipPath={clip}>
            <line x1={x(0)} x2={x(0)} y1={y(0)} y2={y(top)} className="hiring-zero" />
            <path d={path(ha.map(([u, v]) => [x(u), y(v)]))} className="hiring-line" stroke="var(--c2)" />
            <path d={path(hb.map(([u, v]) => [x(u), y(v)]))} className="hiring-line" stroke="var(--c1)" />
            <line x1={x(ma)} x2={x(ma)} y1={y(0)} y2={y(top * 0.92)} stroke="var(--c2)" className="hiring-mean" />
            <line x1={x(mb)} x2={x(mb)} y1={y(0)} y2={y(top * 0.92)} stroke="var(--c1)" className="hiring-mean" />
          </g>
        )}
      </Plot>
      <Legend items={[['var(--c2)', 'Method A: casual talk', 'line'], ['var(--c1)', 'Method B: structured interview and a short lesson', 'line']]} />
    </Bench>
  );
}

/* -------------------------------------------------------------------- luck */

function Luck() {
  const [luck, setLuck] = useState(60);
  const [group, setGroup] = useState(10);
  const [month, setMonth] = useState(1);
  const [effect, setEffect] = useState(0);
  const N = 100;
  const data = useMemo(() => {
    const R = rng(37 + month * 101);
    const L = luck / 100;
    const s = Math.sqrt(1 - L), l = Math.sqrt(L);
    return Array.from({ length: N }, () => { const skill = gauss(R); return { m1: s * skill + l * gauss(R), luck2: l * gauss(R), skill: s * skill }; });
  }, [luck, month]);
  const sorted = [...data].map((d, i) => ({ ...d, i })).sort((p, q) => p.m1 - q.m1);
  const k = Math.round((N * group) / 100);
  const worst = new Set(sorted.slice(0, k).map((d) => d.i));
  const best = new Set(sorted.slice(N - k).map((d) => d.i));
  // Results on a lesson score with mean 70 and standard deviation 10. Scolding adds "effect" points to the scolded tutors.
  const pts = data.map((d, i) => ({ a: 70 + 10 * d.m1, b: 70 + 10 * (d.skill + d.luck2) + (worst.has(i) ? effect : 0), w: worst.has(i), t: best.has(i) }));
  const chg = (set) => mean(pts.filter((p, i) => set.has(i)).map((p) => p.b - p.a));
  const cw = chg(worst), cb = chg(best);
  const lo = 35, hi = 105;
  return (
    <Bench id="luck" title="Did the scolding work?"
      lead="Each month every tutor gets a lesson score from family ratings. You scold the tutors at the bottom and praise the tutors at the top. Next month, look again."
      controls={<>
        <Slider id="luck-share" label="Share of luck in one month's score" value={luck} min={0} max={100} step={5} onChange={setLuck} show={(v) => v + '%'} />
        <Choice id="luck-group" label="Tutors scolded and praised" value={group} options={[[5, '5%'], [10, '10%'], [20, '20%']]} onChange={setGroup} />
        <Slider id="luck-effect" label="Real effect of scolding, in points" value={effect} min={-5} max={5} step={1} onChange={setEffect} show={(v) => (v > 0 ? '+' : '') + v} />
        <Choice id="luck-month" label="Pair of months" value={month} options={[[1, 'March and April'], [2, 'May and June'], [3, 'July and August']]} onChange={setMonth} />
      </>}
      out={<>The {k} scolded tutors changed by <b>{cw >= 0 ? '+' : ''}{fmt(cw, 1)}</b> points on average. The {k} praised tutors changed by <b>{cb >= 0 ? '+' : ''}{fmt(cb, 1)}</b> points. The real effect of scolding in this run is {effect > 0 ? '+' : ''}{effect} points, and praise has no effect at all. {Math.abs(cw - effect) > 1.5 ? 'Most of the change is luck that did not come back.' : 'With little luck, the scores stay where they were.'}</>}
      note={<>A simple model: score = 70 + 10 × (√(1 − L) × skill + √L × luck), with a new luck each month and skill that does not change. L is the share of luck. The expected next score of a group is 70 + (1 − L) × (its first score − 70) plus any real effect. 100 invented tutors, fixed seeds.</>}>
      <Plot h={290} xd={[lo, hi]} yd={[lo, hi]} xl="score in the first month" yl="score in the next month" xf={(v) => fmt(v)} yf={(v) => fmt(v)}
        label={'Scores of 100 tutors in two months. Scolded tutors changed by ' + fmt(cw, 1) + ' points, praised tutors by ' + fmt(cb, 1)}>
        {({ x, y, clip }) => (
          <g clipPath={clip}>
            <line x1={x(lo)} y1={y(lo)} x2={x(hi)} y2={y(hi)} className="luck-diag" />
            <line x1={x(lo)} y1={y(70 + (1 - luck / 100) * (lo - 70))} x2={x(hi)} y2={y(70 + (1 - luck / 100) * (hi - 70))} className="luck-fit" />
            {pts.map((p, i) => <circle key={i} cx={x(p.a)} cy={y(p.b)} r={p.w || p.t ? 4.2 : 2.6} className={'luck-dot' + (p.w ? ' luck-w' : p.t ? ' luck-t' : '')} />)}
          </g>
        )}
      </Plot>
      <Legend items={[['var(--c2)', 'scolded (bottom of month one)', 'sq'], ['var(--c1)', 'praised (top of month one)', 'sq'], ['var(--muted)', 'same score in both months', 'line'], ['var(--c3)', 'expected next score', 'line']]} />
    </Bench>
  );
}

/* ---------------------------------------------------------------- delegate */

const LEVELS = [
  ['Do exactly this, then stop', 'You give the steps. The other side does them and shows you the result.'],
  ['Look into it and recommend', 'The other side collects facts and proposes. You decide.'],
  ['Decide, but tell me before you act', 'The other side decides. You can stop it before anything changes.'],
  ['Act, then tell me what you did', 'The other side acts. You check the result soon after.'],
  ['Act alone, and report in our weekly talk', 'The other side owns the task. You look at the results each week.'],
];

function Delegate() {
  const [cost, setCost] = useState(1);
  const [undo, setUndo] = useState(0);
  const [done, setDone] = useState(1);
  const [seen, setSeen] = useState(1);
  const [agent, setAgent] = useState(false);
  const points = (2 - cost) + (2 - undo) + (2 - done) + (2 - seen);
  let level = 1 + Math.floor(points / 2);
  const caps = [];
  if (undo === 2 && level > 3) { level = 3; caps.push('a step that cannot be undone needs a look before it happens'); }
  if (agent && level > 4) { level = 4; caps.push('an AI agent cannot carry the blame, so a person checks each result'); }
  if (agent && undo === 2 && level > 2) { level = 2; caps.push('an AI agent never takes a step that cannot be undone without a person'); }
  level = clamp(level, 1, 5);
  const check = ['before and after each step', 'when the recommendation arrives', 'before each action', 'after each action, the same day', 'once a week'][level - 1];
  return (
    <Bench id="delegate" title="How much freedom for this task?"
      lead="Answer four questions about a task that you want to hand over, for example to reply to a family, to change a fee, or to let an AI agent change code."
      controls={<>
        <Choice id="delegate-cost" label="What does a mistake cost?" value={cost} options={[[0, 'little'], [1, 'some money or trust'], [2, 'a lot, or a child is at risk']]} onChange={setCost} />
        <Choice id="delegate-undo" label="Can you undo a mistake?" value={undo} options={[[0, 'easily'], [1, 'with work'], [2, 'no']]} onChange={setUndo} />
        <Choice id="delegate-done" label="Has this person or agent done this task well?" value={done} options={[[0, 'many times'], [1, 'a few times'], [2, 'never']]} onChange={setDone} />
        <Choice id="delegate-seen" label="How soon will a problem show?" value={seen} options={[[0, 'at once, a check catches it'], [1, 'in a few days'], [2, 'maybe never']]} onChange={setSeen} />
        <Check id="delegate-agent" label="The task goes to an AI agent" value={agent} onChange={setAgent} />
      </>}
      out={<>Your answers give {points} of 8 points for {agent ? 'an AI agent' : 'a person'}. Level <b>{level}</b> of 5: <b>{LEVELS[level - 1][0]}</b>. {LEVELS[level - 1][1]} Look at the work {check}.{caps.length ? ' Limit: ' + caps.join('; ') + '.' : ''} You stay accountable for the result at every level.</>}
      note={<>A simple model of our own, not a published scale: points = (2 − cost) + (2 − undo) + (2 − experience) + (2 − delay), from 0 to 8; level = 1 + points ÷ 2, rounded down. Limits: no undo means level 3 at most; an AI agent gets level 4 at most, and level 2 at most when the step cannot be undone. Change the limits when your own records show a better rule.</>}>
      <ol className="delegate-ladder" aria-label={'Level ' + level + ' of 5'}>
        {LEVELS.map(([t], i) => (
          <li key={t} className={i + 1 === level ? 'delegate-on' : i + 1 < level ? 'delegate-below' : ''} style={{ '--step': i }}>
            <span className="delegate-n">{i + 1}</span><span>{t}</span>
          </li>
        ))}
      </ol>
    </Bench>
  );
}

/* ----------------------------------------------------------------- consent */

const DATA_ITEMS = [
  ['name', 'Name and school grade', false],
  ['phone', 'Phone number of the parent', false],
  ['area', 'Home area, typed in (for the match)', false],
  ['scores', 'Test scores and progress notes', true],
  ['photo', 'Photo or voice of the child', false],
  ['gps', 'Live location of the phone', false],
];

function Consent() {
  const [age, setAge] = useState(15);
  const [items, setItems] = useState({ name: true, phone: true, area: true, scores: true, photo: false, gps: false });
  const [ads, setAds] = useState(false);
  const child = age < 18;
  const chosen = DATA_ITEMS.filter(([k]) => items[k]);
  const scoring = items.scores;
  const matching = items.area;
  const dpia = (child && chosen.length > 0) || scoring || matching;
  const care = [];
  if (items.gps) care.push('drop the live location: the typed home area is enough for a match');
  if (items.photo) care.push('keep photos and voice out of public pages, and ask again for each new use');
  if (ads) care.push('ask for a separate consent for advertising, and never choose an ad audience from learning data');
  if (scoring) care.push('show the parent what the scores are for and who sees them');
  if (!chosen.length) care.push('with no personal data, most duties do not start');
  const who = child ? 'the parent or guardian, before the first use' : 'the student, with a clear and explicit yes';
  const W = 100;
  return (
    <Bench id="consent" title="Who must say yes, and what care follows?"
      lead="Set the age of the student and the data that your app keeps. The result follows the personal data law of 2022. Information, not legal advice."
      controls={<>
        <Slider id="consent-age" label="Age of the student" value={age} min={6} max={24} onChange={setAge} show={(v) => v + ' years'} />
        <div className="consent-items" role="group" aria-label="Data that the app keeps">
          {DATA_ITEMS.map(([k, t]) => <Check key={k} id={'consent-' + k} label={t} value={items[k]} onChange={(v) => setItems({ ...items, [k]: v })} />)}
        </div>
        <Check id="consent-ads" label="Also use the data for advertising" value={ads} onChange={setAds} />
      </>}
      out={<>At {age}, consent comes from <b>{who}</b>. The app keeps {chosen.length} of {DATA_ITEMS.length} kinds of data. {child ? 'The data of a child counts as specific personal data, the more protected kind.' : 'An adult gives consent for each stated purpose.'} Impact assessment: <b>{dpia ? 'needed' : 'probably not needed'}</b>{dpia ? ' (' + [child && chosen.length ? 'data of a child' : '', scoring ? 'scores and evaluation' : '', matching ? 'matching of data' : ''].filter(Boolean).join(', ') + ')' : ''}. {care.length ? 'Care: ' + care.join('; ') + '.' : 'Care: keep only what the lesson needs.'}</>}
      note={<>A simple model of three articles of the law on personal data (UU 27/2022): consent of a parent or guardian for the data of a child (Article 25); data of a child is specific data (Article 4); an impact assessment for high-risk processing, which includes specific data, evaluation or scoring, and the matching of data (Article 34). Age 18 is the line for a child in Indonesian child protection law. Other rules, for example on apps for children, add more duties. The care items are our own advice.</>}>
      <svg className="consent-line" viewBox={'0 0 ' + W + ' 22'} role="img" aria-label={'Age ' + age + '. ' + (child ? 'A child: the parent consents.' : 'An adult: the student consents.')}>
        <rect x="0" y="8" width={(18 / 25) * W} height="6" className="consent-child" />
        <rect x={(18 / 25) * W} y="8" width={(7 / 25) * W} height="6" className="consent-adult" />
        <line x1={(age / 25) * W} x2={(age / 25) * W} y1="3" y2="19" className="consent-mark" />
        <text x={(18 / 25) * W} y="21.5" textAnchor="middle" className="consent-t">18</text>
        <text x="1" y="6" className="consent-t">child</text>
        <text x={W - 1} y="6" textAnchor="end" className="consent-t">adult</text>
      </svg>
      <ul className="consent-grid">
        <li className={child ? 'consent-yes' : ''}><b>Parent consents</b><span>{child ? 'yes' : 'no'}</span></li>
        <li className={child && chosen.length ? 'consent-yes' : ''}><b>Specific data</b><span>{child && chosen.length ? 'yes' : 'no'}</span></li>
        <li className={dpia ? 'consent-yes' : ''}><b>Impact assessment</b><span>{dpia ? 'yes' : 'no'}</span></li>
        <li className={ads ? 'consent-yes' : ''}><b>Second consent for ads</b><span>{ads ? 'yes' : 'no'}</span></li>
      </ul>
    </Bench>
  );
}

/* ----------------------------------------------------------------- payslip */

// Income tax of an Indonesian resident person on a year's taxable income (UU 7/2021, Article 17 of the income tax law).
const BRACKETS = [[60e6, 0.05], [250e6, 0.15], [500e6, 0.25], [5e9, 0.3], [Infinity, 0.35]];
function incomeTax(taxable) {
  let tax = 0, lo = 0;
  for (const [hi, rate] of BRACKETS) { if (taxable > lo) tax += (Math.min(taxable, hi) - lo) * rate; lo = hi; }
  return tax;
}
const PTKP = 54e6; // yearly allowance for a single person without dependants

function Payslip() {
  const [form, setForm] = useState('partner');
  const [hours, setHours] = useState(40);
  const [cost, setCost] = useState(20000);
  const [permit, setPermit] = useState(true);
  const [rate, setRate] = useState(0.5);
  const price = 100000, fee = 65000;
  const year = fee * hours * 12;
  let tax = 0, how = '';
  if (form === 'employee') {
    tax = incomeTax(Math.max(0, year - PTKP));
    how = 'The company withholds income tax on her wage. Tax = rates of Article 17 on (yearly wage − Rp 54.000.000).';
  } else {
    tax = Math.max(0, year - 500e6) * (rate / 100);
    how = 'As a small business person she pays no income tax on the first Rp 500.000.000 of turnover in a year. Above that, a final rate on turnover applies (you set it).';
  }
  const perHour = (year - tax) / (hours * 12);
  const vat = permit ? 0 : price * 0.11;
  const keep = price - fee - cost;
  const corpTax = Math.max(0, keep) * 0.22;
  const rows = [
    ['Family pays', price + vat, 'var(--c4)', vat ? 'with VAT of ' + rp(vat) : 'no VAT'],
    ['Rina receives', fee, 'var(--c1)'],
    ['Rina keeps after income tax', perHour, 'var(--c3)', 'average over the year'],
    ['Company: margin after costs', keep, 'var(--c2)'],
    ['Company: profit tax at 22%', corpTax, 'var(--grey)', 'if the margin is profit'],
  ];
  return (
    <Bench id="payslip" title="Where does the tax fall on one hour?"
      lead="Sari pays Rp 100.000 for the hour and Rina gets Rp 65.000. Change how Rina works with the company, and see who pays which tax. Information, not legal advice."
      controls={<>
        <Choice id="payslip-form" label="Rina works as" value={form} options={[['employee', 'an employee'], ['partner', 'an independent partner']]} onChange={setForm} />
        <Slider id="payslip-hours" label="Hours that Rina teaches in a month" value={hours} min={10} max={200} step={5} onChange={setHours} show={(v) => v + ' hours'} />
        <Slider id="payslip-cost" label="Other costs of the company for each hour" value={cost} min={0} max={35000} step={1000} onChange={setCost} show={rp} />
        {form === 'partner' && <Slider id="payslip-rate" label="Final rate on turnover above Rp 500 million" value={rate} min={0} max={2} step={0.1} onChange={setRate} show={(v) => fmt(v, 1) + '%'} />}
        <Check id="payslip-permit" label="The company holds a permit for nonformal education" value={permit} onChange={setPermit} />
      </>}
      out={<>As {form === 'employee' ? 'an employee' : 'an independent partner'} with {hours} hours a month, Rina earns {rp(year)} in a year and pays <b>{rp(tax)}</b> income tax, so she keeps <b>{rp(perHour)}</b> of each hour.{form === 'partner' ? ' The final rate above Rp 500.000.000 is set at ' + fmt(rate, 1) + '%' + (year > 500e6 ? '.' : ', but her turnover stays below that line.') : ''} {permit ? 'With the permit, the lesson is exempt from VAT, so Sari pays Rp 100.000.' : 'Without the permit, a company that is registered for VAT adds ' + rp(vat) + ', so Sari pays ' + rp(price + vat) + '.'} The company keeps {rp(keep)} of the hour before its own profit tax.</>}
      note={<>A simple model. Employee: income tax at the rates of the income tax law (5%, 15%, 25%, 30%, 35%) on the yearly wage minus the allowance of Rp 54.000.000 for a single person; no social insurance, no other deductions. Partner: no tax on the first Rp 500.000.000 of yearly turnover; the final rate above it comes from a government regulation that this reading could not open, so check it. VAT: 11% effective, only when the company is registered for VAT. Company: 22% on profit. Real rules have more steps.</>}>
      <Bars rows={rows} f={rp} max={price * 1.12} label="One hour of tutoring in rupiah" />
    </Bench>
  );
}

export default { hiring: Hiring, luck: Luck, delegate: Delegate, consent: Consent, payslip: Payslip };
