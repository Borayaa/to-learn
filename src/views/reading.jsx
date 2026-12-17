// The reading: the to-learn list on the left, the first screen (the hour) and the chapter pages.
import { useEffect, useMemo, useRef, useState } from 'react';
import { PARTS, RES, byId, fmt } from '../lib.jsx';
import { WIDGETS } from '../widgets/index.js';
import { setState, tickChapter, useProgress } from '../store.js';
import { Boundary, CHAPTERS, Card, chapterById, depthName, readWell, thinWord, accessName } from './common.jsx';
import { Chart } from './chart.jsx';

const ORDER = (window.TL_VERBATIM && window.TL_VERBATIM.order) || [];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Mark each citation: a label for screen readers, and a different look for a source nobody read well. */
export function markCites(html) {
  return html.replace(/<a class="cite" href="#r\/([a-z0-9-]+)" data-rid="\1">(\d+)<\/a>/g, (m, id, n) => {
    const r = byId.get(id);
    if (!r) return m;
    const thin = !readWell(r);
    return '<a class="cite' + (thin ? ' thin' : '') + '" href="#r/' + id + '" data-rid="' + id + '" aria-label="Source ' + n + ': ' + esc(r.title) + '">' + n + (thin ? '<span class="cite-w"> ' + thinWord(r) + '</span>' : '') + '</a>';
  });
}

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
/** A sort key for "Tuesday, 16:10": the day of the week, then the time. A "when" without a time goes last. */
export function timeKey(when) {
  const s = String(when || '').toLowerCase();
  const d = DAYS.findIndex((x) => s.includes(x));
  const t = s.match(/(\d{1,2})[:.](\d{2})/);
  const day = d < 0 ? 1 : d;
  return t ? day * 1440 + Number(t[1]) * 60 + Number(t[2]) : 99999;
}

/** The time of a moment; the day too when it is not the day of the moment before. */
export function hourLabel(when, before) {
  const day = (w) => (String(w || '').match(/^([A-Za-z]+),/) || [])[1] || '';
  const time = String(when || '').replace(/^[A-Za-z]+,\s*/, '') || 'later';
  return day(when) && day(when) !== day(before) ? day(when) + ' ' + time : time;
}

function Sidebar({ current, open, onClose }) {
  const { done } = useProgress();
  const groups = Object.entries(PARTS).map(([k, [colour, name]]) => [k, colour, name, CHAPTERS.filter((c) => c.part === k)]).filter((g) => g[3].length);
  const other = CHAPTERS.filter((c) => !PARTS[c.part]);
  if (other.length) groups.push(['other', '', 'More chapters', other]);
  const total = CHAPTERS.reduce((s, c) => s + c.minutes, 0);
  const left = CHAPTERS.filter((c) => !done[c.id]).reduce((s, c) => s + c.minutes, 0);
  return (
    <nav className={'side' + (open ? ' open' : '')} aria-label="The to-learn list" id="side" data-testid="side">
      <p className="side-sum">{CHAPTERS.length ? fmt(CHAPTERS.length - CHAPTERS.filter((c) => !done[c.id]).length) + ' of ' + CHAPTERS.length + ' chapters done. About ' + fmt(left) + ' of ' + fmt(total) + ' minutes left.' : 'The chapters are not written yet.'}</p>
      <a className={'side-home' + (!current ? ' on' : '')} href="#read" aria-current={!current ? 'page' : undefined} onClick={onClose}>The hour, from the start</a>
      {groups.map(([k, colour, name, list]) => (
        <section key={k} className={'side-part part-' + k}>
          <h2>{name}{colour && <span className="side-colour"> ({colour.toLowerCase()})</span>}</h2>
          <ol>
            {list.map((c) => (
              <li key={c.id} className={c.id === current ? 'on' : ''}>
                <input type="checkbox" checked={!!done[c.id]} onChange={(e) => tickChapter(c.id, e.target.checked)} aria-label={'Finished: ' + c.title} data-testid={'tick-' + c.id} />
                <a href={'#read/' + c.id} aria-current={c.id === current ? 'page' : undefined} onClick={onClose} data-testid={'side-' + c.id}>
                  <span>{c.short || c.title}</span><small>{c.minutes} min</small>
                </a>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </nav>
  );
}

function Home() {
  const { last, done } = useProgress();
  const moments = useMemo(() => CHAPTERS.filter((c) => c.when || c.moment).map((c, i) => ({ c, i, k: timeKey(c.when) })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.c), []);
  const [pick, setPick] = useState(null);
  const sel = pick && chapterById.get(pick);
  const lastCh = last && chapterById.get(last);
  const rows = RES.rows;
  return (
    <article className="home" data-testid="home">
      <h1 tabIndex={-1}>Run and build a tutoring marketplace, from zero</h1>
      <p className="promise">
        This reading follows one hour of private tutoring in Indonesia, from the first chat to the payment. At each moment of the hour
        it stops and explains what goes on underneath: the economics of the price, the statistics behind a claim, the sales chat, the
        schedule, the law, and the software that holds it together. You need no knowledge before you start. Each chapter has
        pictures that you can move, a worked example in rupiah, the evidence and how strong it is, and a few questions to practise.
      </p>
      <p className="invented">
        The people and the amounts are invented. Rina is a mathematics tutor. She teaches Dimas (15, grade 9) on Tuesday at 16:00.
        Sari, his mother, pays Rp 100.000 for the hour, and Rina gets Rp 65.000. These are round example numbers, not the prices of a real company.
      </p>
      {lastCh && !done[lastCh.id] && <p className="continue"><a href={'#read/' + lastCh.id}>Continue with {lastCh.title}</a></p>}
      <h2>The hour</h2>
      {moments.length ? (
        <>
          <p className="muted">Press a moment to see what occurs and which chapter explains it.</p>
          <ol className="hour" data-testid="hour">
            {moments.map((c, k) => (
              <li key={c.id} className={'part-' + c.part + (pick === c.id ? ' on' : '')}>
                <button type="button" aria-pressed={pick === c.id} aria-controls="moment" onClick={() => setPick(pick === c.id ? null : c.id)} data-testid={'moment-' + c.id}>
                  <span className="hour-t">{hourLabel(c.when, k ? moments[k - 1].when : '')}</span>
                  <span className="hour-n">{c.short || c.title}</span>
                </button>
              </li>
            ))}
          </ol>
          <div id="moment" className="moment" aria-live="polite">
            {sel ? (
              <>
                <p><b>{sel.when}.</b> {sel.moment}</p>
                <p><a href={'#read/' + sel.id} data-testid="moment-link">Read the chapter {sel.title}</a> ({sel.minutes} minutes).</p>
              </>
            ) : <p className="muted">No moment chosen.</p>}
          </div>
        </>
      ) : <p className="muted">The chapters are not written yet. The tabs with the resources already work.</p>}
      <h2>How the reading works</h2>
      <ul className="how">
        <li>The list on the left has one tick box for each chapter. Tick a chapter when you finish it. Your progress stays in this browser.</li>
        <li>A small number in the text is a source. Press it, or move to it with the keyboard, to see what the source is and how well we read it.</li>
        <li>An underlined word with a dotted line has a short definition. Press it to read it.</li>
        <li>The questions at the end of each chapter come back in <a href="#practice">Practice</a> after 1, 3, 7, 14, 30, 60 and 120 days.</li>
        <li>We reviewed and scored {fmt(rows.length)} resources: <a href="#resources">all of them are in tab 1</a>, with the free ones that nobody could open and the paid ones.</li>
      </ul>
    </article>
  );
}

function Widget({ name }) {
  const W = WIDGETS[name];
  if (!W) return <div className="placeholder" data-testid={'missing-' + name}>The interactive part "{name}" is not ready yet.</div>;
  return <Boundary what={'The interactive part "' + name + '"'}><W /></Boundary>;
}

function Html({ html }) {
  const marked = useMemo(() => markCites(html), [html]);
  return <div className="prose" dangerouslySetInnerHTML={{ __html: marked }} />;
}

function Chapter({ c }) {
  const { done } = useProgress();
  const i = CHAPTERS.indexOf(c);
  const prev = CHAPTERS[i - 1], next = CHAPTERS[i + 1];
  const sections = ORDER.map((s, k) => [s, k]).filter(([s]) => s.chapter === c.id);
  useEffect(() => { setState({ last: c.id }); }, [c.id]);
  let quizDone = false;
  return (
    <article className="chapter" data-testid={'chapter-' + c.id}>
      <header className={'ch-head part-' + c.part}>
        <h1 tabIndex={-1}>{c.title}</h1>
        {(c.when || c.moment) && <p className="ch-when"><b>{c.when}.</b> {c.moment}</p>}
        <p className="muted">About {c.minutes} minutes{c.refs.length ? ', ' + c.refs.length + ' sources' : ''}.</p>
      </header>
      {c.can.length > 0 && (
        <section className="can" aria-label="What you can do after this chapter">
          <h2>After this chapter you can</h2>
          <ul>{c.can.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}
      {c.parts.map((p, k) => {
        if (p.t === 'html') return <Html key={k} html={p.html} />;
        if (p.t === 'widget') return <Widget key={k} name={p.name} />;
        if (p.t === 'chart') return <Boundary key={k} what="This chart"><Chart ids={p.name} /></Boundary>;
        if (p.t === 'quiz' && !quizDone) {
          quizDone = true;
          return (
            <section key={k} className="quiz" aria-label="Questions">
              <h2>Questions</h2>
              <p className="muted">Think of the answer first. Then show it and say honestly if you knew it. The cards come back in Practice.</p>
              {c.quiz.map((q) => <Card key={q.id} card={q} />)}
            </section>
          );
        }
        return null;
      })}
      <label className="finish">
        <input type="checkbox" checked={!!done[c.id]} onChange={(e) => tickChapter(c.id, e.target.checked)} data-testid="finish" />
        <span>I finished this chapter</span>
      </label>
      {sections.length > 0 && (
        <p className="orig">Original texts for this chapter: {sections.map(([s, k], n) => <span key={k}>{n ? ', ' : ''}<a href={'#order/' + k}>{s.heading}</a></span>)}.</p>
      )}
      {c.refs.length > 0 && (
        <section className="refs" aria-label="Sources of this chapter">
          <h2>Sources</h2>
          <ol>
            {c.refs.map((id) => {
              const r = byId.get(id);
              if (!r) return <li key={id}>{id}</li>;
              return (
                <li key={id} className={readWell(r) ? '' : 'thin'}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>
                  {r.authors ? '. ' + r.authors : ''}{r.year ? ', ' + r.year : ''}. {depthName(r.review)}. {accessName(r.access)}. Overall {fmt(r.overall, 1)}.{' '}
                  <a href={'#r/' + id}>Row in tab 1</a>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      <nav className="prevnext" aria-label="Previous and next chapter">
        {prev ? <a href={'#read/' + prev.id} rel="prev" data-testid="prev">Previous: {prev.title}</a> : <span />}
        {next ? <a href={'#read/' + next.id} rel="next" data-testid="next">Next: {next.title}</a> : <a href="#practice">Go to practice</a>}
      </nav>
    </article>
  );
}

export function ReadingView({ sub }) {
  const c = sub ? chapterById.get(sub) : null;
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  useEffect(() => { setOpen(false); }, [sub]);
  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current && btn.current.focus(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [open]);
  return (
    <div className="reading">
      <button type="button" ref={btn} className="side-btn" aria-expanded={open} aria-controls="side" onClick={() => setOpen(!open)} data-testid="side-btn">
        {open ? 'Close the list' : 'The to-learn list'}
      </button>
      <Sidebar current={c ? c.id : ''} open={open} onClose={() => setOpen(false)} />
      <div className="reading-main">
        {sub && !c ? <article><h1 tabIndex={-1}>Chapter not found</h1><p>The chapter "{sub}" is not in this reading. <a href="#read">Go to the start</a>.</p></article> : c ? <Chapter key={c.id} c={c} /> : <Home />}
      </div>
    </div>
  );
}
