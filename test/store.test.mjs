// The progress store: practice steps and the merge of two copies.
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.addEventListener = globalThis.addEventListener || (() => {});
const store = await import('../src/store.js');
const { gradeCard, mergeProgress, getState, setState, STEPS, DAY, tickChapter } = store;

test('a correct answer moves a card one step up, with the interval of that step', () => {
  setState({ cards: {} });
  const now = 1_000_000;
  gradeCard('c1', true, now);
  assert.equal(getState().cards.c1.step, 1);
  assert.equal(getState().cards.c1.due, now + STEPS[1] * DAY);
  gradeCard('c1', true, now);
  assert.equal(getState().cards.c1.step, 2);
  assert.equal(getState().cards.c1.due, now + 3 * DAY);
});

test('the step stops at the last interval (120 days)', () => {
  setState({ cards: {} });
  for (let i = 0; i < 20; i++) gradeCard('c2', true, 5);
  assert.equal(getState().cards.c2.step, STEPS.length - 1);
  assert.equal(getState().cards.c2.due, 5 + 120 * DAY);
});

test('a wrong answer sends the card back to step 0, due in ten minutes', () => {
  setState({ cards: {} });
  gradeCard('c3', true, 0); gradeCard('c3', true, 0);
  gradeCard('c3', false, 100);
  assert.deepEqual(getState().cards.c3, { step: 0, due: 100 + 10 * 60000, at: 100 });
});

test('the progress is saved in localStorage', () => {
  tickChapter('learn', true);
  const saved = JSON.parse(mem.get('to-learn'));
  assert.ok(saved.done.learn > 0);
  tickChapter('learn', false);
  assert.equal(JSON.parse(mem.get('to-learn')).done.learn, undefined);
});

test('merge: the newer entry of each chapter and card wins, and nothing is lost', () => {
  const a = { done: { x: 10, y: 50 }, cards: { q1: { step: 1, due: 1, at: 100 }, q2: { step: 3, due: 2, at: 300 } } };
  const b = { done: { x: 20, z: 5 }, cards: { q1: { step: 4, due: 9, at: 200 }, q2: { step: 0, due: 1, at: 250 }, q3: { step: 1, due: 1, at: 1 } } };
  const m = mergeProgress(a, b);
  assert.deepEqual(m.done, { x: 20, y: 50, z: 5 });
  assert.equal(m.cards.q1.step, 4);
  assert.equal(m.cards.q2.step, 3);
  assert.ok(m.cards.q3);
  assert.deepEqual(mergeProgress(b, a), m, 'the order of the copies does not matter');
});

test('merge with an empty copy keeps the other', () => {
  const a = { done: { x: 1 }, cards: { q: { step: 2, due: 3, at: 4 } } };
  assert.deepEqual(mergeProgress(a, {}), a);
});
