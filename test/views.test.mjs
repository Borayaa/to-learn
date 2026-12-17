// Pure logic of the views: the order of the hour, chart x values, the table filter, citation marks.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rows = [
  { id: 'a-one', title: 'Alpha prices', authors: 'Ann', year: 2020, type: 'book', area: 'economy', access: 'open', review: 'full', c: 80, r: 90, i: 70, overall: 83 },
  { id: 'b-two', title: 'Beta sales', authors: 'Bob', year: 2024, type: 'paper', area: 'sales', access: 'blocked', review: 'search results only', c: 60, r: 70, i: 50, overall: 63 },
  { id: 'c-three', title: 'Gamma', authors: '', year: null, type: 'paper', area: 'sales', access: 'paid', review: 'public page only', c: 90, r: 60, i: 95, overall: 76 },
];
globalThis.window = { TL_RESOURCES: { rows, weights: {} }, TL_READING: { chapters: [], glossary: {} }, TL_SERIES: [], TL_VERBATIM: { order: [], linkOnly: {}, have: [] } };
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem: () => {} };
globalThis.addEventListener = globalThis.addEventListener || (() => {});
globalThis.location = { hash: '' };

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-views-'));
const out = path.join(dir, 'v.mjs');
await esbuild.build({
  stdin: { contents: "export { timeKey, hourLabel, markCites } from './src/views/reading.jsx'; export { xValue } from './src/views/chart.jsx'; export { filterRows } from './src/views/resources.jsx'; export { parseHash } from './src/views/common.jsx';", resolveDir: ROOT, loader: 'js' },
  bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', outfile: out, logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' },
});
const V = await import(pathToFileURL(out).href);

test('the hour: moments sort by day, then time', () => {
  const list = ['Tuesday, 16:50', 'Monday, 19:40', 'Tuesday, 15:35', 'Tuesday, 9:05', 'later'];
  assert.deepEqual(list.sort((a, b) => V.timeKey(a) - V.timeKey(b)), ['Monday, 19:40', 'Tuesday, 9:05', 'Tuesday, 15:35', 'Tuesday, 16:50', 'later']);
  assert.equal(V.hourLabel('Monday, 19:40', ''), 'Monday 19:40');
  assert.equal(V.hourLabel('Tuesday, 15:20', 'Monday, 20:10'), 'Tuesday 15:20');
  assert.equal(V.hourLabel('Tuesday, 15:30', 'Tuesday, 15:20'), '15:30');
});

test('chart x values: years, months, quarters and labels', () => {
  assert.equal(V.xValue('2024', 0), 2024);
  assert.equal(V.xValue('2024-07', 0), 2024.5);
  assert.equal(V.xValue('2024 Q3', 0), 2024.5);
  assert.equal(V.xValue('urban', 3), 3);
  assert.equal(V.xValue(7, 0), 7);
});

test('routes', () => {
  assert.deepEqual(V.parseHash('#r/web-x'), { view: 'resources', rid: 'web-x' });
  assert.deepEqual(V.parseHash('#read/learn'), { view: 'read', sub: 'learn' });
  assert.deepEqual(V.parseHash('#order/3'), { view: 'order', sub: '3' });
  assert.deepEqual(V.parseHash(''), { view: 'read', sub: '' });
  assert.deepEqual(V.parseHash('#nonsense'), { view: 'read', sub: '' });
});

const F = { access: '', area: '', type: '', depth: '', min: 0, q: '', sort: 'overall' };
test('table filter: each kind of access, area, type, minimum, text and sort', () => {
  assert.deepEqual(V.filterRows(rows, F).map((r) => r.id), ['a-one', 'c-three', 'b-two']);
  for (const k of ['open', 'blocked', 'paid']) assert.deepEqual(V.filterRows(rows, { ...F, access: k }).map((r) => r.access), [k]);
  assert.equal(V.filterRows(rows, { ...F, area: 'sales' }).length, 2);
  assert.equal(V.filterRows(rows, { ...F, type: 'book' }).length, 1);
  assert.equal(V.filterRows(rows, { ...F, min: 70 }).length, 2);
  assert.deepEqual(V.filterRows(rows, { ...F, q: 'bob 2024' }).map((r) => r.id), ['b-two']);
  assert.deepEqual(V.filterRows(rows, { ...F, sort: 'i' }).map((r) => r.id), ['c-three', 'a-one', 'b-two']);
  assert.deepEqual(V.filterRows(rows, { ...F, sort: 'title' }).map((r) => r.id), ['a-one', 'b-two', 'c-three']);
  assert.deepEqual(V.filterRows(rows, { ...F, sort: 'year' }).map((r) => r.id), ['b-two', 'a-one', 'c-three']);
  assert.equal(V.filterRows(rows, { ...F, depth: 'full' }).length, 1);
});

test('citations: a label for screen readers, and a mark for a source that nobody read', () => {
  const html = '<p>x<a class="cite" href="#r/a-one" data-rid="a-one">1</a> y<a class="cite" href="#r/b-two" data-rid="b-two">2</a></p>';
  const m = V.markCites(html);
  assert.match(m, /class="cite" href="#r\/a-one" data-rid="a-one" aria-label="Source 1: Alpha prices">1<\/a>/);
  assert.match(m, /class="cite thin"[^>]*>2<span class="cite-w"> unread<\/span><\/a>/);
});
