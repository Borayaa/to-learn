// The progress of the reader: ticked chapters and practice cards. It stays in this browser.
import { useSyncExternalStore } from 'react';

const KEY = 'to-learn';
const EMPTY = { done: {}, cards: {}, theme: '', last: '', sync: '' };
let state = EMPTY;
try { state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode: progress lasts until the page closes */ }
const subs = new Set();
export const getState = () => state;
export function setState(patch) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
  subs.forEach((f) => f());
}
export const useProgress = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getState);
addEventListener('storage', (e) => { if (e.key !== KEY || !e.newValue) return; try { state = { ...EMPTY, ...JSON.parse(e.newValue) }; subs.forEach((f) => f()); } catch { /* not ours */ } });

export const DAY = 86400000;
/** Days until the next review after each correct answer in a row. */
export const STEPS = [0, 1, 3, 7, 14, 30, 60, 120];
export function tickChapter(id, on) {
  const done = { ...state.done };
  if (on) done[id] = Date.now(); else delete done[id];
  setState({ done });
}
/** A correct answer moves a card one step up. A wrong answer sends it back to the first step. */
export function gradeCard(id, knew, now = Date.now()) {
  const old = state.cards[id] || { step: 0 };
  const step = knew ? Math.min(old.step + 1, STEPS.length - 1) : 0;
  setState({ cards: { ...state.cards, [id]: { step, due: now + (knew ? STEPS[step] * DAY : 10 * 60000), at: now } } });
}
/** Merge two copies of the progress: the newer entry of each chapter and card wins. */
export function mergeProgress(a, b) {
  const done = { ...a.done };
  for (const [k, v] of Object.entries(b.done || {})) if (!done[k] || v > done[k]) done[k] = v;
  const cards = { ...a.cards };
  for (const [k, v] of Object.entries(b.cards || {})) if (!cards[k] || (v.at || 0) > (cards[k].at || 0)) cards[k] = v;
  return { done, cards };
}
