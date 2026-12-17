// Practice: the quiz cards of all chapters, shown again after growing intervals.
import { useMemo, useState } from 'react';
import { STEPS, useProgress } from '../store.js';
import { CHAPTERS, Card, chapterById } from './common.jsx';

export const ALL_CARDS = CHAPTERS.flatMap((c) => c.quiz.map((q) => ({ ...q, chapter: c.id })));

/** The cards to show now. A card that was seen is due at its time. A new card shows when its chapter is ticked, or always with "all". */
export function dueCards(cards, done, all, now = Date.now()) {
  return ALL_CARDS.filter((q) => {
    const s = cards[q.id];
    if (s) return s.due <= now;
    return all || !!done[q.chapter];
  });
}

export function PracticeView() {
  const { cards, done } = useProgress();
  const [all, setAll] = useState(false);
  const [now] = useState(() => Date.now());
  // The list stays the same while the reader grades, so a graded card does not jump away under the pointer.
  const due = useMemo(() => dueCards(cards, done, all, now), [all, now]); // eslint-disable-line react-hooks/exhaustive-deps
  const seen = ALL_CARDS.filter((q) => cards[q.id]);
  const byStep = STEPS.map((_, k) => seen.filter((q) => cards[q.id].step === k).length);
  const fresh = ALL_CARDS.length - seen.length;
  const dueNow = dueCards(cards, done, all, Date.now()).length;
  return (
    <article className="practice" data-testid="practice">
      <h1 tabIndex={-1}>Practice</h1>
      <p>
        A memory gets stronger when you pull it out again, just before you would forget it. So each card comes back after a longer
        pause each time you knew the answer: after 1, 3, 7, 14, 30, 60 and then 120 days. When you did not know it, the card starts again
        and comes back in ten minutes. The chapter <a href="#read/learn">How to learn</a> explains the evidence for this.
      </p>
      <div className="steps" role="table" aria-label="Cards by step">
        <div role="row"><span role="columnheader">Step</span><span role="columnheader">Pause after a correct answer</span><span role="columnheader">Cards</span></div>
        <div role="row"><span role="cell">new</span><span role="cell">never seen</span><span role="cell">{fresh}</span></div>
        {STEPS.map((d, k) => (
          <div role="row" key={k}><span role="cell">{k}</span><span role="cell">{k === 0 ? '10 minutes (not known)' : d + (d === 1 ? ' day' : ' days')}</span><span role="cell">{byStep[k]}</span></div>
        ))}
      </div>
      <fieldset className="which">
        <legend>Which cards</legend>
        <label><input type="radio" name="which" checked={!all} onChange={() => setAll(false)} data-testid="due-only" /> Due cards and new cards of the chapters that you ticked</label>
        <label><input type="radio" name="which" checked={all} onChange={() => setAll(true)} data-testid="due-all" /> Due cards and all new cards</label>
      </fieldset>
      <p aria-live="polite" data-testid="due-count">{dueNow ? dueNow + (dueNow === 1 ? ' card is' : ' cards are') + ' due now.' : 'No card is due now.'} {ALL_CARDS.length} cards in all.</p>
      {due.length === 0 && (
        <p className="muted">
          {ALL_CARDS.length ? 'Nothing to practise at this moment. Tick a chapter that you finished, or choose "all new cards".' : 'The chapters and their questions are not written yet.'}
        </p>
      )}
      <div className="cards">
        {due.map((q) => <Card key={q.id} card={q} chapter={chapterById.get(q.chapter)} />)}
      </div>
    </article>
  );
}
