// The app: top bar, the six views, the theme, and the small panel of citations and terms.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ACCESS, RES, byId, fmt } from './lib.jsx';
import { setState, useProgress } from './store.js';
import { Boundary, GLOSSARY, depthName, provisional, readWell, useRoute } from './views/common.jsx';
import { ReadingView } from './views/reading.jsx';
import { PracticeView, dueCards } from './views/practice.jsx';
import { ResourcesView } from './views/resources.jsx';
import { OrderView, VerbatimView } from './views/verbatim.jsx';
import { PaidView } from './views/paid.jsx';

const VIEWS = [
  ['read', 'Reading', '#read'],
  ['practice', 'Practice', '#practice'],
  ['resources', '1 All resources', '#resources'],
  ['verbatim', '2 Word for word', '#verbatim'],
  ['order', '3 In learning order', '#order'],
  ['paid', '4 Paid', '#paid'],
];
const TITLES = { read: 'Reading', practice: 'Practice', resources: 'All resources', verbatim: 'Word for word', order: 'In learning order', paid: 'Paid' };

function Theme() {
  const { theme } = useProgress();
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme; else delete root.dataset.theme;
  }, [theme]);
  return (
    <label className="theme">
      <span>Colours</span>
      <select value={theme || ''} onChange={(e) => setState({ theme: e.target.value })} data-testid="theme">
        <option value="">As the system</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}

/** The panel of a citation or a term. It opens on press, hover and keyboard focus; Escape closes it. */
function Peek() {
  const [p, setP] = useState(null); // { kind, key, el, pinned }
  const box = useRef(null);
  const timer = useRef(0);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const state = useRef(null);
  state.current = p;

  useEffect(() => {
    const target = (e) => e.target && e.target.closest && e.target.closest('a.cite[data-rid], button.term[data-term]');
    const make = (el, pinned) => ({ kind: el.classList.contains('cite') ? 'cite' : 'term', key: el.dataset.rid || el.dataset.term, el, pinned });
    const close = (refocus) => { const cur = state.current; setP(null); if (refocus && cur && cur.el && document.contains(cur.el)) cur.el.focus(); };
    const later = () => { clearTimeout(timer.current); timer.current = setTimeout(() => { const cur = state.current; if (cur && !cur.pinned) setP(null); }, 250); };
    const click = (e) => {
      const el = target(e);
      if (el) {
        e.preventDefault();
        const cur = state.current;
        if (cur && cur.el === el && cur.pinned) close(false);
        else { setP(make(el, true)); if (e.detail === 0) requestAnimationFrame(() => box.current && box.current.focus()); }
        return;
      }
      if (state.current && box.current && !box.current.contains(e.target)) close(false);
    };
    const over = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const el = target(e);
      if (el) { clearTimeout(timer.current); const cur = state.current; if (!cur || (!cur.pinned && cur.el !== el)) setP(make(el, false)); return; }
      if (box.current && box.current.contains(e.target)) clearTimeout(timer.current);
    };
    const out = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const to = e.relatedTarget;
      if (to && (target({ target: to }) || (box.current && box.current.contains(to)))) return;
      if (target(e) || (box.current && box.current.contains(e.target))) later();
    };
    const focusin = (e) => {
      const el = target(e);
      if (el) { clearTimeout(timer.current); const cur = state.current; if (!cur || cur.el !== el) setP(make(el, false)); return; }
      const cur = state.current;
      if (cur && !cur.pinned && !(box.current && box.current.contains(e.target))) setP(null);
    };
    const key = (e) => { if (e.key === 'Escape' && state.current) { e.preventDefault(); close(true); } };
    const move = () => { const cur = state.current; if (cur && !document.contains(cur.el)) setP(null); else if (cur) setP({ ...cur }); };
    document.addEventListener('click', click);
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('focusin', focusin);
    document.addEventListener('keydown', key);
    addEventListener('hashchange', () => setP(null));
    addEventListener('resize', move);
    addEventListener('scroll', move, { passive: true });
    return () => {
      document.removeEventListener('click', click); document.removeEventListener('pointerover', over); document.removeEventListener('pointerout', out);
      document.removeEventListener('focusin', focusin); document.removeEventListener('keydown', key);
      removeEventListener('resize', move); removeEventListener('scroll', move);
    };
  }, []);

  useLayoutEffect(() => {
    if (!p || !box.current) return;
    const a = p.el.getBoundingClientRect(), b = box.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = innerHeight;
    let left = Math.min(Math.max(8, a.left + a.width / 2 - b.width / 2), vw - b.width - 8);
    let top = a.bottom + 8;
    if (top + b.height > vh - 8 && a.top - b.height - 8 > 8) top = a.top - b.height - 8;
    left = Math.max(8, left);
    if (left !== pos.left || top !== pos.top) setPos({ left, top });
  });

  if (!p) return null;
  let body;
  if (p.kind === 'cite') {
    const r = byId.get(p.key);
    body = !r ? <p>Unknown source {p.key}.</p> : (
      <>
        <p className="peek-t">{r.title}</p>
        <p>{[r.authors, r.year].filter(Boolean).join(', ') || 'No author named'}.</p>
        <p className={readWell(r) ? '' : 'thin-note'}>{depthName(r.review)}. {(ACCESS[r.access] || [r.access])[0]}.</p>
        <p>Overall <b>{fmt(r.overall, 1)}</b>{provisional(r) ? ' (provisional)' : ''}: relevancy {r.r}, credibility {r.c}, impact {r.i}.</p>
        <p className="peek-links"><a href={r.url} target="_blank" rel="noopener noreferrer">Open the source</a> <a href={'#r/' + r.id}>Row in tab 1</a></p>
      </>
    );
  } else {
    body = <><p className="peek-t">{p.key}</p><p>{GLOSSARY[p.key] || 'No definition yet.'}</p></>;
  }
  return (
    <div ref={box} className={'peek peek-' + p.kind} role="dialog" aria-label={p.kind === 'cite' ? 'Source' : 'Definition'} tabIndex={-1}
      data-testid={'peek-' + p.kind} style={{ left: pos.left + 'px', top: pos.top + 'px' }}>
      {body}
      <button type="button" className="peek-x" onClick={() => { const el = p.el; setP(null); el.focus(); }}>Close</button>
    </div>
  );
}

function App() {
  const route = useRoute();
  const { cards, done } = useProgress();
  const due = dueCards(cards, done, false).length;
  const first = useRef(true);
  useEffect(() => {
    const ch = route.view === 'read' && route.sub;
    document.title = (ch ? ch + ': ' : route.view !== 'read' ? TITLES[route.view] + ': ' : '') + 'To learn';
    if (first.current) { first.current = false; return; }
    if (route.view === 'resources' && route.rid) return;
    scrollTo(0, 0);
    const h = document.querySelector('main h1');
    if (h) h.focus({ preventScroll: true });
  }, [route.view, route.sub, route.rid]);
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); const m = document.querySelector('main h1'); if (m) m.focus(); }}>Skip to the text</a>
      <header className="top">
        <a className="brand" href="#read">To learn</a>
        <nav className="views" aria-label="Views">
          {VIEWS.map(([id, label, href]) => (
            <a key={id} href={href} aria-current={route.view === id ? 'page' : undefined} data-testid={'nav-' + id}>
              {label}{id === 'practice' && due > 0 && <span className="due" aria-label={due + ' cards due'}>{due}</span>}
            </a>
          ))}
        </nav>
        <Theme />
      </header>
      <main id="main" className={'view-' + route.view}>
        <Boundary what="This view" key={route.view}>
          {route.view === 'read' && <ReadingView sub={route.sub} />}
          {route.view === 'practice' && <PracticeView />}
          {route.view === 'resources' && <ResourcesView rid={route.rid} />}
          {route.view === 'verbatim' && <VerbatimView sub={route.sub} />}
          {route.view === 'order' && <OrderView sub={route.sub} />}
          {route.view === 'paid' && <PaidView />}
        </Boundary>
      </main>
      <footer className="foot">
        <p>
          {fmt(RES.rows.length)} resources reviewed, built {RES.built}. The people and amounts in the examples are invented. Third-party texts keep
          their own licenses (see NOTICE.md). <a href="https://github.com/Borayaa/to-learn" target="_blank" rel="noopener noreferrer">Source code</a>.
        </p>
      </footer>
      <Peek />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);

// The typefaces load after the first paint, so the text shows at once in a system font.
requestAnimationFrame(() => setTimeout(() => {
  const href = document.body.dataset.fonts;
  if (!href || /%FONTS%/.test(href)) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = href;
  document.head.appendChild(l);
}, 0));
