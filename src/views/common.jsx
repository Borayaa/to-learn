// Small parts that more than one view uses: the error boundary, the route, the quiz card and score labels.
import { Component, useEffect, useState } from 'react';
import { ACCESS, DEPTH, READING, fmt } from '../lib.jsx';
import { STEPS, gradeCard, useProgress } from '../store.js';

/** The chapters of the reading. The build can have none while the writers work. */
export const CHAPTERS = (READING && READING.chapters) || [];
export const chapterById = new Map(CHAPTERS.map((c) => [c.id, c]));
export const GLOSSARY = (READING && READING.glossary) || {};

/** The route is the part of the address after "#". */
export function parseHash(h = location.hash) {
  const s = decodeURIComponent(h.replace(/^#\/?/, ''));
  const [view, ...rest] = s.split('/');
  const sub = rest.join('/');
  if (view === 'r') return { view: 'resources', rid: sub };
  if (['read', 'practice', 'resources', 'verbatim', 'order', 'paid'].includes(view)) return { view, sub };
  return { view: 'read', sub: '' };
}
export function useRoute() {
  const [route, set] = useState(() => parseHash());
  useEffect(() => {
    const on = () => set(parseHash());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}

/** One part that fails shows a short message. The rest of the page keeps working. */
export class Boundary extends Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="failed" role="alert" data-testid="part-error">
        <p><b>{this.props.what || 'This part'} could not open.</b> {String(this.state.err && this.state.err.message || this.state.err)}</p>
        <button type="button" onClick={() => this.setState({ err: null })}>Try again</button>
      </div>
    );
  }
}

export const provisional = (r) => r.access !== 'open';
export const readWell = (r) => r.review === 'full' || r.review === 'main parts';
export const accessName = (a) => (ACCESS[a] || [a])[0];
export const depthName = (d) => DEPTH[d] || d;
/** The short word next to a citation of a source that nobody read in full or in its main parts. */
export const thinWord = (r) => (r.review === 'abstract only' ? 'abstract' : r.access === 'paid' ? 'paid' : 'unread');

export function Score({ r, big }) {
  return (
    <span className={'score' + (big ? ' big' : '') + (provisional(r) ? ' prov' : '')}>
      <b>{fmt(r.overall, 1)}</b>
      {provisional(r) && <small>provisional</small>}
    </span>
  );
}

const days = (ms) => Math.max(0, Math.round(ms / 86400000));
export function when(card, now = Date.now()) {
  if (!card) return 'New card';
  const d = days(card.due - now);
  if (card.due <= now) return 'Due now';
  if (d < 1) return 'Again in a few minutes';
  return 'Next review in ' + d + (d === 1 ? ' day' : ' days');
}

/** A practice card: the question, then the answer on request, then the reader grades it. */
export function Card({ card, chapter, onGraded }) {
  const { cards } = useProgress();
  const [open, setOpen] = useState(false);
  const state = cards[card.id];
  const grade = (knew) => { gradeCard(card.id, knew); setOpen(false); if (onGraded) onGraded(card.id, knew); };
  return (
    <div className="card" data-testid={'card-' + card.id}>
      <p className="card-q">{card.q}</p>
      {open ? (
        <>
          <p className="card-a">{card.a}</p>
          <div className="card-do">
            <button type="button" className="good" onClick={() => grade(true)} data-testid="knew">I knew it</button>
            <button type="button" onClick={() => grade(false)} data-testid="notyet">Not yet</button>
          </div>
        </>
      ) : (
        <div className="card-do">
          <button type="button" onClick={() => setOpen(true)} data-testid="show-answer" aria-expanded="false">Show answer</button>
        </div>
      )}
      <p className="card-meta">
        {when(state)}
        {state ? ', step ' + state.step + ' of ' + (STEPS.length - 1) : ''}
        {chapter && <> in <a href={'#read/' + chapter.id}>{chapter.short || chapter.title}</a></>}
      </p>
    </div>
  );
}
