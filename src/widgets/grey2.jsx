// Interactive parts of the grey part, second group: the web, the server, the app and accountable code.
// Each part keeps its state inside, is deterministic and writes its result in words in the Bench "out".
import { useEffect, useMemo, useRef, useState } from 'react';
import { Bench, Slider, Choice, Check, fmt, rp, useWidth, RES } from '../lib.jsx';

/* ------------------------------------------------------------------ helpers */

/** SHA-256 in plain JavaScript (synchronous, so that it works from file:// too). Returns 64 hex characters. */
const SHA_K = []; const SHA_H = [];
(() => {
  const primes = []; for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
  const frac = (x) => ((x - Math.floor(x)) * 4294967296) >>> 0;
  primes.forEach((p, i) => { SHA_K.push(frac(Math.cbrt(p))); if (i < 8) SHA_H.push(frac(Math.sqrt(p))); });
})();
export function sha256(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (bitLen >>> (i * 8)) & 255);
  const h = SHA_H.slice(); const w = new Array(64);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < bytes.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
const short = (hex) => hex.slice(0, 16) + '…';

/** A duration in words: "0.4 seconds", "3 hours", "2,000 years". */
function span(sec) {
  if (sec < 0.001) return 'less than a millisecond';
  if (sec < 1) return fmt(sec * 1000, 0) + ' milliseconds';
  const u = [[31557600, 'year'], [86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']].find(([s]) => sec >= s);
  const v = sec / u[0];
  if (u[1] === 'year' && v >= 1e6) return 'about ' + fmt(v / 1e6, 0) + ' million years';
  const n = v >= 10 ? fmt(v, 0) : fmt(v, 1);
  return n + ' ' + u[1] + (n === '1' ? '' : 's');
}

/* ------------------------------------------------------------------ 14: journey */

const NETS = {
  wifi: { name: 'home Wi-Fi', rtt: 30, mbit: 50 },
  g4: { name: 'a 4G phone signal', rtt: 70, mbit: 10 },
  g3: { name: 'a weak 3G signal', rtt: 400, mbit: 0.4 },
};
const JSTEPS = {
  dns: ['DNS', 'The browser asks DNS for the number (the IP address) behind the name. A cached answer costs nothing.'],
  connect: ['Connect', 'The browser opens a TCP connection and agrees on encryption (TLS). Each agreement is a trip there and back.'],
  redirect: ['Redirect', 'Status 301 says: the page lives at another address. The browser must ask again.'],
  request: ['Request', 'The browser sends "GET /tutors". The answer needs one trip there and back, plus the time the server works.'],
  server: ['Server work', 'The server reads the request, asks the database and builds the answer.'],
  download: ['Download', 'The page travels in small packets. A larger page or a slower signal needs more time.'],
  build: ['Build and draw', 'The browser builds the DOM tree from HTML, applies CSS, runs JavaScript and paints the pixels.'],
};

function Journey() {
  const [net, setNet] = useState('g4');
  const [dnsCached, setDnsCached] = useState(false);
  const [open, setOpen] = useState(false);
  const [server, setServer] = useState(120);
  const [kb, setKb] = useState(400);
  const [status, setStatus] = useState(200);
  const [pick, setPick] = useState('download');
  const [ref, W] = useWidth();
  const n = NETS[net];
  const steps = [];
  if (!dnsCached) steps.push(['dns', n.rtt]);
  if (!open) steps.push(['connect', 2 * n.rtt]);
  if (status === 301) { steps.push(['redirect', n.rtt + 20]); }
  steps.push(['request', n.rtt]);
  steps.push(['server', server]);
  const body = status === 200 ? kb : 4;
  steps.push(['download', (body * 8) / n.mbit]);
  steps.push(['build', status === 200 ? 60 + kb * 0.1 : 20]);
  const total = steps.reduce((s, [, t]) => s + t, 0);
  const shownStep = steps.some(([k]) => k === pick) ? pick : 'download';
  const biggest = steps.reduce((a, b) => (b[1] > a[1] ? b : a));
  const h = 30 + steps.length * 30;
  const left = W < 420 ? 92 : 120;
  const x = (t) => left + (t / total) * (W - left - 12);
  let t0 = 0;
  const said = { 200: 'The page appears', 301: 'The page appears after a second request', 404: 'The browser shows "not found": the caller asked for a wrong address (a 4xx code)', 500: 'The browser shows an error page: the server failed (a 5xx code)' }[status];
  return (
    <Bench id="journey" title="What happens between an address and a page?"
      lead="Rina types the address of the tutoring site on her phone. Change the signal, the cache and the answer of the server, and see where the time goes."
      controls={<>
        <Choice label="Signal" value={net} onChange={setNet} id="journey-net" options={[['wifi', 'Wi-Fi'], ['g4', '4G'], ['g3', 'Weak 3G']]} />
        <Check label="DNS answer already cached" value={dnsCached} onChange={setDnsCached} id="journey-dns" />
        <Check label="Connection already open" value={open} onChange={setOpen} id="journey-open" />
        <Slider label="Server work" value={server} min={10} max={1500} step={10} onChange={setServer} show={(v) => v + ' ms'} id="journey-server" />
        <Slider label="Size of the page" value={kb} min={20} max={3000} step={20} onChange={setKb} show={(v) => fmt(v) + ' KB'} id="journey-kb" />
        <Choice label="Status code of the answer" value={status} onChange={setStatus} id="journey-status" options={[[200, '200'], [301, '301'], [404, '404'], [500, '500']]} />
      </>}
      out={<>{said} after about <b>{fmt(total)} ms</b> on {n.name}. The largest part is <b>{biggest[0] === 'dns' ? 'DNS' : JSTEPS[biggest[0]][0].toLowerCase()}</b> ({fmt(biggest[1])} ms). {JSTEPS[shownStep][0]}: {JSTEPS[shownStep][1]}</>}
      note={<>A simple model: total = DNS (1 round trip, 0 if cached) + connect (2 round trips, 0 if open) + request (1 round trip) + server time + size × 8 / bandwidth + build time. Round trip and bandwidth are invented examples: Wi-Fi 30 ms and 50 Mbit/s, 4G 70 ms and 10 Mbit/s, weak 3G 400 ms and 0.4 Mbit/s. Real pages load many files at the same time, so a real waterfall is wider than this line.</>}>
      <div ref={ref} className="journey-pic">
        <svg width={W} height={h} role="img" aria-label={'Timeline of the steps, ' + fmt(total) + ' milliseconds in total'}>
          {steps.map(([k, t], i) => {
            const a = x(t0); t0 += t;
            const wd = Math.max(2, x(t0) - a);
            return (
              <g key={k} className={'journey-step' + (shownStep === k ? ' on' : '')} onClick={() => setPick(k)}>
                <text x={4} y={26 + i * 30} className="journey-label">{JSTEPS[k][0]}</text>
                <rect x={a} y={12 + i * 30} width={wd} height={20} rx={3} className={'journey-bar k' + (i % 4)} />
                {a + wd + 56 < W
                  ? <text x={a + wd + 4} y={26 + i * 30} className="journey-ms">{fmt(t)} ms</text>
                  : a - left > 56
                    ? <text x={a - 4} y={26 + i * 30} textAnchor="end" className="journey-ms">{fmt(t)} ms</text>
                    : <text x={a + 6} y={26 + i * 30} className="journey-in">{fmt(t)} ms</text>}
              </g>
            );
          })}
        </svg>
        <div className="journey-pick" role="group" aria-label="Explain a step">
          {steps.map(([k]) => <button type="button" key={k} aria-pressed={shownStep === k} onClick={() => setPick(k)} data-testid={'journey-step-' + k}>{JSTEPS[k][0]}</button>)}
        </div>
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 14: code */

const TASKS = [
  {
    id: 'html', title: 'Change the heading', goal: 'HTML: change the heading so that it says "Mathematics with Rina".',
    html: '<h1>Find a tutor</h1>\n<p>Tuesday, 16:00</p>\n<button id="book">Book</button>', css: 'body { font-family: sans-serif; }', js: '',
    check: 'document.querySelector("h1") && document.querySelector("h1").textContent.trim() === "Mathematics with Rina"',
    solution: { html: '<h1>Mathematics with Rina</h1>\n<p>Tuesday, 16:00</p>\n<button id="book">Book</button>' },
  },
  {
    id: 'css', title: 'Colour the button', goal: 'CSS: give the button a navy background (#1d3f80) and white text.',
    html: '<h1>Mathematics with Rina</h1>\n<button id="book">Book</button>', css: 'body { font-family: sans-serif; }\nbutton {\n  padding: 8px 16px;\n}', js: '',
    check: '(function(){var s=getComputedStyle(document.getElementById("book"));return s.backgroundColor==="rgb(29, 63, 128)"&&s.color==="rgb(255, 255, 255)";})()',
    solution: { css: 'body { font-family: sans-serif; }\nbutton {\n  padding: 8px 16px;\n  background: #1d3f80;\n  color: white;\n}' },
  },
  {
    id: 'fee', title: 'Compute the fee', goal: 'JavaScript: Sari pays 100000. Rina gets 65 percent. Print Rina\'s fee with console.log.',
    html: '<p>Open the console below.</p>', css: '', js: 'const price = 100000;\nconst share = 0.65;\n// print the fee of the tutor here\n',
    check: 'window.__logs.some(function(l){return l.replace(/[^0-9]/g,"")==="65000";})',
    solution: { js: 'const price = 100000;\nconst share = 0.65;\nconsole.log(price * share);\n' },
  },
  {
    id: 'click', title: 'Count the meetings', goal: 'JavaScript: each press of the button marks one meeting done. Show "Meetings left: 7" after one press (start at 8).',
    html: '<p id="left">Meetings left: 8</p>\n<button id="done">One meeting done</button>', css: 'body { font-family: sans-serif; }',
    js: 'let left = 8;\nconst button = document.getElementById("done");\nconst text = document.getElementById("left");\nbutton.addEventListener("click", () => {\n  // change the variable and the text here\n});\n',
    check: '(function(){document.getElementById("done").click();return document.getElementById("left").textContent.trim()==="Meetings left: 7";})()',
    solution: { js: 'let left = 8;\nconst button = document.getElementById("done");\nconst text = document.getElementById("left");\nbutton.addEventListener("click", () => {\n  left = left - 1;\n  text.textContent = "Meetings left: " + left;\n});\n' },
  },
  {
    id: 'bug', title: 'Find the bug', goal: 'JavaScript: the total of two packages must be 1600000. The code prints a long text. Fix it.',
    html: '<p>Open the console below.</p>', css: '', js: 'const first = "800000";  // read from a form field\nconst second = 800000;\nconsole.log(first + second);\n',
    check: 'window.__logs.some(function(l){return l.trim()==="1600000";})',
    solution: { js: 'const first = Number("800000");  // a form field gives text\nconst second = 800000;\nconsole.log(first + second);\n' },
  },
];
const CHECK_TAIL = (expr) => '<script>window.__logs=window.__logs||[];setTimeout(function(){var ok=false;try{ok=!!(' + expr + ');}catch(e){}console.log("__check " + (ok ? "pass" : "fail"));},60);<\/script>';
const LOG_HEAD = '<script>window.__logs=[];(function(){var l=console.log;console.log=function(){var t=[].map.call(arguments,function(a){return typeof a==="string"?a:JSON.stringify(a);}).join(" ");if(t.indexOf("__check")!==0)window.__logs.push(t);return l.apply(console,arguments);};})();<\/script>';

function Code() {
  const [task, setTask] = useState('html');
  const T = TASKS.find((t) => t.id === task);
  const [src, setSrc] = useState({ html: T.html, css: T.css, js: T.js });
  const [tab, setTab] = useState(T.js ? 'js' : T.css && task === 'css' ? 'css' : 'html');
  const [run, setRun] = useState(0);
  const [logs, setLogs] = useState([]);
  const [result, setResult] = useState('waiting');
  const [done, setDone] = useState({});
  const frame = useRef(null);
  const doc = '<!doctype html><meta charset="utf-8">' + LOG_HEAD + '<style>' + src.css + '</style>\n' + src.html + '\n<script>' + src.js.replace(/<\/script/gi, '<\\/script') + '<\/script>' + CHECK_TAIL(T.check);

  const choose = (id) => {
    const t = TASKS.find((x) => x.id === id);
    setTask(id); setSrc({ html: t.html, css: t.css, js: t.js }); setTab(id === 'css' ? 'css' : t.js ? 'js' : 'html'); setRun((r) => r + 1);
  };
  // Run again a short time after the last key press.
  useEffect(() => { const k = setTimeout(() => setRun((r) => r + 1), 600); return () => clearTimeout(k); }, [src]);
  useEffect(() => {
    setLogs([]); setResult('waiting');
    const onMsg = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow || !e.data || typeof e.data !== 'object') return;
      if (e.data.tl === 'ready') { frame.current.contentWindow.postMessage(doc, '*'); return; }
      const text = String(e.data.text || '');
      if (e.data.tl === 'log' && text.indexOf('__check ') === 0) { const ok = text.endsWith('pass'); setResult(ok ? 'pass' : 'fail'); if (ok) setDone((d) => ({ ...d, [task]: true })); return; }
      if (e.data.tl === 'log' || e.data.tl === 'error') setLogs((l) => [...l.slice(-30), [e.data.tl, text]]);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
    // The document is read at the moment of the run only.
  }, [run]); // eslint-disable-line react-hooks/exhaustive-deps

  const solved = Object.keys(done).length;
  const word = result === 'pass' ? 'The check passes.' : result === 'fail' ? 'Not yet: the check does not pass.' : 'The preview runs.';
  return (
    <Bench id="code" title="Write a little HTML, CSS and JavaScript"
      lead="Choose a task, change the code and look at the preview. The preview runs in a closed box: it cannot read this page or the network."
      out={<>Task {TASKS.indexOf(T) + 1} of {TASKS.length}, "{T.title}": <b>{word}</b> {logs.length ? 'The console has ' + logs.length + ' line' + (logs.length === 1 ? '' : 's') + '. ' : ''}You solved {solved} of {TASKS.length} tasks. You are editing the {tab === 'js' ? 'JavaScript' : tab.toUpperCase()}.</>}
      note="The check of each task is a small script that looks at the result after 60 ms. It is a simple test, not a full grader: more than one answer can be right.">
      <div className="code-wrap">
        <div className="code-tasks" role="group" aria-label="Tasks">
          {TASKS.map((t, i) => <button type="button" key={t.id} aria-pressed={task === t.id} onClick={() => choose(t.id)} data-testid={'code-task-' + t.id}>{i + 1}. {t.title}{done[t.id] ? ' (done)' : ''}</button>)}
        </div>
        <p className="code-goal">{T.goal}</p>
        <div className="code-cols">
          <div className="code-edit">
            <Choice value={tab} onChange={setTab} id="code-tab" options={[['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript']]} />
            <textarea aria-label={'Code: ' + tab} spellCheck="false" value={src[tab]} rows={9} onChange={(e) => setSrc({ ...src, [tab]: e.target.value })} data-testid="code-input" />
            <div className="code-buttons">
              <button type="button" onClick={() => setRun((r) => r + 1)} data-testid="code-run">Run again</button>
              <button type="button" onClick={() => setSrc({ ...src, ...T.solution })} data-testid="code-solution">Show a solution</button>
              <button type="button" onClick={() => choose(task)} data-testid="code-reset">Start again</button>
            </div>
          </div>
          <div className="code-view">
            <iframe key={run} ref={frame} title="Preview of the code" src="try.html" sandbox="allow-scripts" className="code-frame" />
            <div className={'code-result ' + result} data-testid="code-result">{word}</div>
            <ol className="code-log" aria-label="Console" aria-live="polite">
              {logs.length ? logs.map(([k, t], i) => <li key={i} className={k}>{t}</li>) : <li className="none">The console is empty.</li>}
            </ol>
          </div>
        </div>
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 14: box */

function Box() {
  const [width, setWidth] = useState(260);
  const [pad, setPad] = useState(24);
  const [border, setBorder] = useState(4);
  const [margin, setMargin] = useState(16);
  const [sizing, setSizing] = useState('content-box');
  const [ref, W] = useWidth();
  const visible = sizing === 'content-box' ? width + 2 * pad + 2 * border : width;
  const content = Math.max(0, sizing === 'content-box' ? width : width - 2 * pad - 2 * border);
  const total = visible + 2 * margin;
  const column = 328; // a phone 360 px wide minus 16 px on each side
  const k = Math.min(1, (W - 8) / Math.max(total, column + 20));
  const H = 150;
  const s = (v) => v * k;
  const x0 = 4, y0 = 16;
  const parts = [
    ['box-margin', x0, y0, total, H],
    ['box-border', x0 + margin, y0 + margin, visible, H - 2 * margin],
    ['box-pad', x0 + margin + border, y0 + margin + border, visible - 2 * border, H - 2 * margin - 2 * border],
    ['box-content', x0 + margin + border + pad, y0 + margin + border + pad, content, Math.max(0, H - 2 * margin - 2 * border - 2 * pad)],
  ];
  const over = total > column;
  return (
    <Bench id="box" title="How wide is a box in CSS?"
      lead="Each element is a box with four layers: content, padding, border and margin. Set the CSS and see the real size."
      controls={<>
        <Slider label="width" value={width} min={100} max={340} onChange={setWidth} show={(v) => v + 'px'} id="box-width" />
        <Slider label="padding" value={pad} min={0} max={48} onChange={setPad} show={(v) => v + 'px'} id="box-pad" />
        <Slider label="border" value={border} min={0} max={20} onChange={setBorder} show={(v) => v + 'px'} id="box-border" />
        <Slider label="margin" value={margin} min={0} max={48} onChange={setMargin} show={(v) => v + 'px'} id="box-margin" />
        <Choice label="box-sizing" value={sizing} onChange={setSizing} id="box-sizing" options={[['content-box', 'content-box'], ['border-box', 'border-box']]} />
      </>}
      out={<>The visible box is <b>{visible}px</b> wide (content {content}px). With the margins it takes <b>{total}px</b>. {over ? 'It is wider than a phone column of ' + column + 'px, so the page scrolls sideways.' : 'It fits a phone column of ' + column + 'px.'}</>}
      note="A simple model: with content-box, visible width = width + 2 × padding + 2 × border; with border-box, visible width = width and the content gets what is left. The margin is outside the box. The phone column is an example: 360px minus 16px on each side.">
      <div ref={ref} className="box-pic">
        <svg width={W} height={H + 34} role="img" aria-label={'A box ' + visible + ' pixels wide inside margins, ' + total + ' pixels in total'}>
          <line x1={x0 + s(column)} x2={x0 + s(column)} y1={4} y2={H + 30} className="box-limit" />
          <text x={x0 + s(column) - 4} y={H + 30} textAnchor="end" className="box-small">phone column</text>
          {parts.map(([c, x, y, w, hh]) => <rect key={c} className={c} x={x0 + s(x - x0)} y={y} width={Math.max(0, s(w))} height={Math.max(0, hh)} />)}
          <text x={x0 + s(margin + border + pad) + 6} y={y0 + H / 2 - 4} className="box-small">content {content}px</text>
          <text x={x0 + 4} y={12} className="box-small">margin {margin}px</text>
        </svg>
        <ul className="box-key">
          <li><i className="box-margin" />margin</li><li><i className="box-border" />border</li><li><i className="box-pad" />padding</li><li><i className="box-content" />content</li>
        </ul>
        <pre className="box-css">{'.card {\n  box-sizing: ' + sizing + ';\n  width: ' + width + 'px;\n  padding: ' + pad + 'px;\n  border: ' + border + 'px solid;\n  margin: ' + margin + 'px;\n}'}</pre>
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 14: state */

const STATE_MODES = {
  plain: ['A plain variable in Counter', 'function Counter() {\n  let left = 8;\n  return <button onClick={() => { left = left - 1; }}>\n    Meetings left: {left}\n  </button>;\n}'],
  state: ['State in Counter', 'function Counter() {\n  const [left, setLeft] = useState(8);\n  return <button onClick={() => setLeft(left - 1)}>\n    Meetings left: {left}\n  </button>;\n}'],
  lifted: ['State in PackageCard', 'function PackageCard() {\n  const [left, setLeft] = useState(8);\n  return <>\n    <Counter left={left} onDone={() => setLeft(left - 1)} />\n    <Reminder left={left} />\n  </>;\n}'],
};
const TREE = [['Page', 0, null], ['Header', 1, 'Page'], ['PackageCard', 1, 'Page'], ['Counter', 2, 'PackageCard'], ['Reminder', 2, 'PackageCard']];

function State() {
  const [mode, setMode] = useState('state');
  const [left, setLeft] = useState(8);      // what the component holds
  const [shown, setShown] = useState(8);    // what the screen shows
  const [renders, setRenders] = useState({ Page: 1, Header: 1, PackageCard: 1, Counter: 1, Reminder: 1 });
  const [last, setLast] = useState([]);
  const [clicks, setClicks] = useState(0);
  const draw = (names, value) => { setRenders((r) => { const n = { ...r }; names.forEach((k) => { n[k]++; }); return n; }); setLast(names); setShown(value); };
  const click = () => {
    setClicks((c) => c + 1);
    const v = left - 1; setLeft(v);
    if (mode === 'plain') setLast([]);
    else if (mode === 'state') draw(['Counter'], v);
    else draw(['PackageCard', 'Counter', 'Reminder'], v);
  };
  const parent = () => {
    // The page draws again for another reason, for example a new chat message.
    const v = mode === 'plain' ? 8 : left;
    if (mode === 'plain') setLeft(8);
    draw(['Page', 'Header', 'PackageCard', 'Counter', 'Reminder'], v);
  };
  const reset = (m) => { setMode(m); setLeft(8); setShown(8); setClicks(0); setLast([]); setRenders({ Page: 1, Header: 1, PackageCard: 1, Counter: 1, Reminder: 1 }); };
  const reminder = mode === 'lifted' ? shown : 8;
  const [ref, W] = useWidth();
  const col = (W - 8) / 3;
  const pos = { Page: [col, 10], Header: [0, 74], PackageCard: [col * 1.5, 74], Counter: [col, 138], Reminder: [col * 2, 138] };
  const bw = Math.min(col - 8, 150);
  let out;
  if (mode === 'plain') out = <>You pressed {clicks} time{clicks === 1 ? '' : 's'}. The variable now holds {left}, but the screen still shows <b>{shown}</b>: a change of a plain variable does not make React draw again.</>;
  else if (mode === 'state') out = <>You pressed {clicks} time{clicks === 1 ? '' : 's'}. The screen shows <b>{shown}</b>. React drew Counter {renders.Counter} time{renders.Counter === 1 ? '' : 's'}. The Reminder still says 8, because it cannot see state inside Counter.</>;
  else out = <>You pressed {clicks} time{clicks === 1 ? '' : 's'}. Counter and Reminder both show <b>{shown}</b>, because the state lives in their common parent. React drew PackageCard {renders.PackageCard} time{renders.PackageCard === 1 ? '' : 's'}.</>;
  return (
    <Bench id="state" title="When does React draw a component again?"
      lead="Dimas has a package of 8 meetings. A button marks one meeting done. Choose where the number lives, press the button, and watch which components React draws again."
      controls={<>
        <Choice label="Where the number lives" value={mode} onChange={reset} id="state-mode" options={Object.entries(STATE_MODES).map(([k, [t]]) => [k, t])} />
        <div className="state-buttons">
          <button type="button" onClick={click} data-testid="state-click">One meeting done</button>
          <button type="button" onClick={parent} data-testid="state-parent">Page draws again for another reason</button>
          <button type="button" onClick={() => reset(mode)} data-testid="state-reset">Start again</button>
        </div>
        <pre className="state-code">{STATE_MODES[mode][1]}</pre>
      </>}
      out={out}
      note="A simple model of React: a set function stores the new value and asks React to draw that component and its children again; a plain variable starts from its first value at each drawing. Real React can skip children that did not change (memo); this picture draws all of them.">
      <div ref={ref} className="state-pic">
        <svg width={W} height={200} role="img" aria-label="Tree of components with the number of drawings">
          {TREE.filter((t) => t[2]).map(([n, , p]) => <line key={n} x1={pos[p][0] + bw / 2} y1={pos[p][1] + 44} x2={pos[n][0] + bw / 2} y2={pos[n][1]} className="state-edge" />)}
          {TREE.map(([n]) => (
            <g key={n} className={'state-node' + (last.includes(n) ? ' on' : '') + ((mode === 'state' && n === 'Counter') || (mode === 'lifted' && n === 'PackageCard') ? ' owner' : '')}>
              <rect x={pos[n][0]} y={pos[n][1]} width={bw} height={44} rx={6} />
              <text x={pos[n][0] + 8} y={pos[n][1] + 18} className="state-name">{n}</text>
              <text x={pos[n][0] + 8} y={pos[n][1] + 36} className="state-count">drawn {renders[n]}×</text>
            </g>
          ))}
        </svg>
        <div className="state-screen" aria-label="What the screen shows">
          <span className="state-btn">Meetings left: {shown}</span>
          <span className="state-rem">Reminder: {reminder} meetings left</span>
        </div>
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 15: stack */

const SNODES = {
  browser: ['Family\'s browser', 'HTML, CSS, JavaScript', 'Sari opens the site on her phone. The browser draws the page and sends requests to the server.', /\b(html|css|javascript|react|mdn|typescript)\b/i, 'web'],
  staff: ['Staff page', 'React in a browser', 'Customer service staff read requests and make matches in a page that only they can open.', /\b(react|tanstack|typescript|form|table)\b/i, 'web'],
  app: ['Tutor app', 'Kotlin, Compose, Room', 'Rina\'s Android app shows new students and keeps notes on the phone when the signal is gone.', /\b(kotlin|compose|android|coroutine|room|offline)\b/i, 'mobile'],
  worker: ['Worker', 'Hono, checks, rules', 'A small function on Cloudflare answers each request. Hono sends each path to its handler. The handler checks the input and the person.', /\b(worker|hono|http|valibot|owasp|jwt|session)\b/i, 'server'],
  d1: ['D1 database', 'SQLite tables', 'The single source of truth: families, tutors, packages, lessons and payments. It bills each row that a query reads.', /\b(d1|sqlite|sql|index)\b/i, 'server'],
  kv: ['KV', 'key and value, cached', 'A fast store for data that is read often and changed rarely. Another place can see an old value for up to 60 seconds.', /\b(kv|storage)\b/i, 'server'],
  files: ['Object storage', 'files', 'Photos and documents, for example a scan of a certificate.', /\b(storage|object)\b/i, 'server'],
  queue: ['Queue', 'slow work later', 'Work that may wait a few seconds, for example a push message. A message can arrive twice, so the consumer must accept copies.', /\b(queue|storage)\b/i, 'server'],
  pay: ['Payment gateway', 'cards, transfer, QRIS', 'A company that takes the money from the family and tells the server about it with a signed notification.', /\b(midtrans|payment|idempoten|qris)\b/i, 'server'],
  push: ['Push service', 'a message to a phone', 'A service that wakes the app of the tutor. A push is only a hint: the truth stays in the database.', /\b(push|messaging|fcm)\b/i, 'mobile'],
};
const FLOWS = {
  open: ['A parent opens the page', [['browser', 'Sari types the address. The browser asks for the page.'], ['worker', 'The Worker finds the handler for the path.'], ['d1', 'One query reads the tutors of her area through an index.'], ['worker', 'The Worker turns the rows into HTML or JSON.'], ['browser', 'The browser draws the list of tutors.']]],
  pay: ['A parent pays', [['browser', 'Sari presses "pay" for a package of meetings.'], ['worker', 'The Worker writes the order with a unique order id and the state "waiting".'], ['pay', 'The Worker asks the gateway for a payment page.'], ['browser', 'Sari pays on the page of the gateway.'], ['pay', 'The gateway sends a signed notification to the Worker.'], ['worker', 'The Worker checks the signature and handles each notification once.'], ['d1', 'The order moves to "paid". It never moves back.'], ['queue', 'A job "tell the tutor" goes into the queue.'], ['push', 'The push service wakes Rina\'s app.'], ['app', 'The app asks the Worker for the new student.']]],
  offline: ['A tutor writes a note without signal', [['app', 'Rina writes the lesson note. The app saves it on the phone and in an outbox.'], ['app', 'The signal returns. The app sends the outbox, each note with its own id.'], ['worker', 'The Worker checks the tutor and the note.'], ['d1', 'The note is stored once, even if it arrives twice.']]],
  file: ['Staff store a certificate', [['staff', 'A staff member uploads a scan of a certificate.'], ['worker', 'The Worker checks the role of the staff member.'], ['files', 'The file goes to object storage.'], ['d1', 'A row in D1 remembers where the file is.']]],
};

function Stack() {
  const [flow, setFlow] = useState('pay');
  const [node, setNode] = useState('worker');
  const steps = FLOWS[flow][1];
  const badges = {};
  steps.forEach(([n], i) => { (badges[n] = badges[n] || []).push(i + 1); });
  const N = SNODES[node];
  const best = useMemo(() => ((RES && RES.rows) || []).filter((r) => r.free && r.area === N[4] && N[3].test(r.title)).sort((a, b) => b.overall - a.overall).slice(0, 3), [node]); // eslint-disable-line react-hooks/exhaustive-deps
  const groups = [['Clients', ['browser', 'staff', 'app']], ['Server', ['worker']], ['Storage and services', ['d1', 'kv', 'files', 'queue', 'pay', 'push']]];
  return (
    <Bench id="stack" title="Which part does what?"
      lead="A tutoring marketplace has clients, one server program and several stores. Choose a story and follow its steps. Press a part to read what it does."
      controls={<Choice label="Story" value={flow} onChange={setFlow} id="stack-flow" options={Object.entries(FLOWS).map(([k, [t]]) => [k, t])} />}
      out={<><b>{N[0]}</b>: {N[2]} {badges[node] ? 'In the story "' + FLOWS[flow][0].toLowerCase() + '" it does step ' + badges[node].join(' and ') + '.' : 'It has no step in this story.'}</>}
      note="A map of one possible design, not the only one. The numbers on the parts are the steps of the story in order.">
      <div className="stack-map">
        {groups.map(([g, ids]) => (
          <div key={g} className="stack-col">
            <span className="stack-head">{g}</span>
            {ids.map((id) => (
              <button type="button" key={id} className={'stack-node' + (badges[id] ? ' in' : '')} aria-pressed={node === id} onClick={() => setNode(id)} data-testid={'stack-node-' + id}>
                <b>{SNODES[id][0]}</b><small>{SNODES[id][1]}</small>
                {badges[id] && <span className="stack-badges">{badges[id].map((b) => <i key={b}>{b}</i>)}</span>}
              </button>
            ))}
          </div>
        ))}
      </div>
      <ol className="stack-steps">{steps.map(([n, t], i) => <li key={i} className={n === node ? 'on' : ''}><b>{SNODES[n][0]}.</b> {t}</li>)}</ol>
      {best.length > 0 && <p className="stack-best">Free resources with the highest score for this part: {best.map((r, i) => <span key={r.id}>{i ? '; ' : ''}{r.title} ({r.overall})</span>)}.</p>}
    </Bench>
  );
}

/* ------------------------------------------------------------------ 15: rows */

const QUERIES = { area: ['tutors in one area', 'WHERE area = ?', 1 / 40], subject: ['tutors of one subject', 'WHERE subject = ?', 1 / 12], both: ['one subject in one area', 'WHERE area = ? AND subject = ?', 1 / 480] };
const INDEXES = { none: 'no index', area: 'index on (area)', area_subject: 'index on (area, subject)' };

function Rows() {
  const [exp, setExp] = useState(5);
  const [q, setQ] = useState('area');
  const [ix, setIx] = useState('none');
  const [perDay, setPerDay] = useState(20000);
  const N = Math.round(Math.pow(10, exp));
  const [, sql, sel] = QUERIES[q];
  const match = Math.max(1, Math.round(N * sel));
  let read, how;
  if (ix === 'none' || q === 'subject') { read = N; how = ix === 'none' ? 'SCAN tutors (reads every row)' : 'SCAN tutors: the index starts with area, so it cannot find a subject'; }
  else if (ix === 'area' && q === 'both') { read = Math.round(N / 40); how = 'SEARCH tutors USING INDEX (area), then checks the subject of each row'; }
  else { read = match; how = 'SEARCH tutors USING INDEX (' + (ix === 'area' ? 'area' : 'area, subject') + ')'; }
  const month = read * perDay * 30;
  const included = 25e9;
  const cost = Math.max(0, month - included) / 1e6 * 0.001;
  const cells = 400;
  const readCells = Math.max(1, Math.round((read / N) * cells));
  const matchCells = Math.max(1, Math.round((match / N) * cells));
  const steps = Math.ceil(Math.log2(N));
  return (
    <Bench id="rows" title="How many rows does one question read?"
      lead="A staff page asks the database for tutors many times a day. Change the size of the table, the question and the index."
      controls={<>
        <Slider label="Tutors in the table" value={exp} min={3} max={7} step={0.5} onChange={setExp} show={(v) => fmt(Math.round(Math.pow(10, v)))} id="rows-n" />
        <Choice label="Question" value={q} onChange={setQ} id="rows-q" options={Object.entries(QUERIES).map(([k, [t]]) => [k, t])} />
        <Choice label="Index" value={ix} onChange={setIx} id="rows-ix" options={Object.entries(INDEXES)} />
        <Slider label="Questions per day" value={perDay} min={100} max={200000} step={100} onChange={setPerDay} show={(v) => fmt(v)} id="rows-day" />
      </>}
      out={<>Each question reads <b>{fmt(read)}</b> rows to return {fmt(match)}. In 30 days that is <b>{fmt(month)}</b> rows read{month > included ? ', more than the 25 billion included in a month: about US$ ' + fmt(cost, 2) + ' extra' : ', inside the 25 billion included in a month'}.</>}
      note={<>A simple model: rows read = all rows without a usable index, or the matching rows with one; a month = rows read × questions per day × 30. The shares (1 area in 40, 1 subject in 12) are invented. The price is the published D1 price on the paid plan: 25 billion rows read included each month, then US$ 0.001 for each million. With an index, the database also walks about log2(N) = {steps} steps down a tree, which this model leaves out.</>}>
      <div className="rows-pic">
        <code className="rows-sql">SELECT name FROM tutors {sql}</code>
        <div className="rows-grid" role="img" aria-label={'Of ' + cells + ' squares, ' + readCells + ' are read and ' + matchCells + ' match'}>
          {Array.from({ length: cells }, (_, i) => <i key={i} className={i < matchCells ? 'm' : i < readCells ? 'r' : ''} />)}
        </div>
        <ul className="rows-key"><li><i className="m" />rows that match</li><li><i className="r" />rows read for nothing</li><li><i />rows not touched</li></ul>
        <p className="rows-plan">Plan: {how}. One square is {fmt(N / cells)} rows.</p>
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 15: payment */

const EVENTS = {
  normal: [['pending', true, 'n1'], ['settlement', true, 'n2']],
  twice: [['pending', true, 'n1'], ['settlement', true, 'n2'], ['settlement', true, 'n2']],
  late: [['settlement', true, 'n2'], ['pending', true, 'n1']],
  fake: [['pending', true, 'n1'], ['settlement', false, 'x9'], ['expire', true, 'n3']],
};
const PAY_STATE = { pending: 'waiting', settlement: 'paid', expire: 'expired' };

function Payment() {
  const [sc, setSc] = useState('twice');
  const [sig, setSig] = useState(false);
  const [once, setOnce] = useState(false);
  const [noBack, setNoBack] = useState(false);
  let state = 'waiting', books = 0, told = 0;
  const seen = new Set();
  const real = EVENTS[sc].some(([s, ok]) => s === 'settlement' && ok) ? 100000 : 0;
  const log = EVENTS[sc].map(([s, ok, id], i) => {
    let act;
    if (sig && !ok) act = 'Refused: the signature does not match. Nothing changes.';
    else if (once && seen.has(id)) act = 'Already handled. Answer "200 OK" again and do nothing.';
    else if (noBack && state === 'paid' && s !== 'settlement') act = 'Ignored: a paid order never moves back.';
    else {
      const before = state; state = PAY_STATE[s];
      if (s === 'settlement') { books += 100000; told++; act = 'Order is paid. Book Rp 100.000. Tell Rina.'; }
      else act = before === 'paid' ? 'The order moves back from paid to ' + state + '!' : 'Order is ' + state + '.';
    }
    seen.add(id);
    return { i, s, ok, act };
  });
  const right = books === real && (real ? state === 'paid' : state !== 'paid') && told === (real ? 1 : 0);
  return (
    <Bench id="payment" title="Can the payment messages fool your server?"
      lead="Sari pays Rp 100.000 for an hour. The gateway then sends notifications to your server. They can arrive twice, late, or come from somebody else. Turn on the three rules one by one."
      controls={<>
        <Choice label="What arrives" value={sc} onChange={setSc} id="payment-sc" options={[['normal', 'Normal'], ['twice', 'Twice'], ['late', 'Late'], ['fake', 'Fake']]} />
        <Check label="Check the signature first" value={sig} onChange={setSig} id="payment-sig" />
        <Check label="Handle each notification once" value={once} onChange={setOnce} id="payment-once" />
        <Check label="A paid order never moves back" value={noBack} onChange={setNoBack} id="payment-back" />
      </>}
      out={<>{right ? 'Correct.' : 'Wrong.'} The order ends as <b>{state}</b>. Your books show <b>{rp(books)}</b>; the gateway really received {rp(real)}. Rina got {told} message{told === 1 ? '' : 's'} about a new paid student. Rules on: {[sig && 'signature', once && 'once', noBack && 'no way back'].filter(Boolean).join(', ') || 'none'}.</>}
      note="A simple model of a notification handler. Real gateways document their own status names and signature formula. One published formula is SHA-512 of order id + status code + gross amount + a secret key; the server computes it again and compares. A safe handler also asks the gateway for the status when in doubt.">
      <table className="payment-log">
        <thead><tr><th>#</th><th>Notification</th><th>Signature</th><th>What the server does</th></tr></thead>
        <tbody>{log.map((e) => <tr key={e.i} className={e.act.indexOf('!') >= 0 || (!e.ok && !sig) ? 'bad' : ''}><td>{e.i + 1}</td><td>{e.s}</td><td>{e.ok ? 'correct' : 'wrong'}</td><td>{e.act}</td></tr>)}</tbody>
      </table>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 15: hash */

const CANDIDATES = { common: ['a common password from a leaked list', 1e5], letters8: ['8 random lower-case letters', Math.pow(26, 8)], words3: ['3 random words from a list of 2,000', Math.pow(2000, 3)], mixed12: ['12 random letters and digits', Math.pow(62, 12)] };
const SPEEDS = { fast: ['a fast hash (SHA-256)', 1e10], slow: ['a slow hash (Argon2id, 19 MiB)', 1e3] };

function Hash() {
  const [pw, setPw] = useState('dimas2011');
  const [salt, setSalt] = useState(false);
  const [kind, setKind] = useState('letters8');
  const [speed, setSpeed] = useState('fast');
  const users = [['Rina', '8f3a1c'], ['Sari', '2b9e47'], ['A staff member', 'd41c0e']];
  const rows = users.map(([u, s], i) => {
    const p = i === 2 ? 'Bandung#Kopi-77' : pw;
    return [u, salt ? s : '(none)', sha256((salt ? s : '') + p)];
  });
  const same = rows[0][2] === rows[1][2];
  const [what, N] = CANDIDATES[kind];
  const [how, rate] = SPEEDS[speed];
  const sec = N / rate;
  return (
    <Bench id="hash" title="What does the server keep instead of a password?"
      lead="Rina and Sari happen to choose the same password. The server never stores it. It stores a hash. Type a password, add a salt, and compare the rows."
      controls={<>
        <label className="hash-input"><span>Password of Rina and Sari</span><input type="text" value={pw} onChange={(e) => setPw(e.target.value)} data-testid="hash-pw" autoComplete="off" spellCheck="false" /></label>
        <Check label="Add a salt (a random value for each person)" value={salt} onChange={setSalt} id="hash-salt" />
        <Choice label="The thief guesses" value={kind} onChange={setKind} id="hash-kind" options={[['common', 'Common'], ['letters8', '8 letters'], ['words3', '3 words'], ['mixed12', '12 mixed']]} />
        <Choice label="The server used" value={speed} onChange={setSpeed} id="hash-speed" options={[['fast', 'Fast hash'], ['slow', 'Slow hash']]} />
      </>}
      out={<>Rina's stored hash starts with {rows[0][2].slice(0, 8)}. {same ? 'The rows of Rina and Sari are equal: a thief who cracks one cracks both.' : 'The rows of Rina and Sari differ, although the passwords are the same.'} To try all of {what} ({fmt(N)} candidates) against {how} takes <b>{span(sec)}</b>{kind === 'common' ? '; a common password falls quickly whatever the hash' : ''}.</>}
      note="The hash here is real SHA-256, shortened on the screen. A fast hash is wrong for passwords: real systems use a slow, salted hash such as Argon2id, scrypt or bcrypt. A simple model for the time: candidates / guesses per second. The guess rates are invented examples for one attacker with graphics cards: 10 billion per second for SHA-256, 1,000 per second for Argon2id with 19 MiB of memory.">
      <table className="hash-table">
        <thead><tr><th>Person</th><th>Salt</th><th>Stored hash</th></tr></thead>
        <tbody>{rows.map(([u, s, h], i) => <tr key={u} className={i < 2 && same ? 'same' : ''}><td>{u}</td><td><code>{s}</code></td><td><code>{short(h)}</code></td></tr>)}</tbody>
      </table>
      <p className="hash-small">A change of one character gives a completely different hash. Try it: add a full stop to the password.</p>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 16: threads */

function Threads() {
  const [ms, setMs] = useState(1200);
  const [count, setCount] = useState(3);
  const [mode, setMode] = useState('block');
  const [ref, W] = useWidth();
  const tap = 400; // Rina tries to scroll at 0.4 s
  const block = mode === 'block';
  const reqs = Array.from({ length: count }, (_, i) => (block ? [i * ms, (i + 1) * ms] : [0, ms * (1 + 0.1 * i)]));
  const ready = Math.max(...reqs.map((r) => r[1]));
  const frozen = block ? ready : 0;
  const scrollAt = block ? ready : tap;
  const frames = Math.round(frozen / (1000 / 60));
  const T = Math.max(ready, 1000) * 1.1;
  const left = W < 420 ? 70 : 96;
  const x = (t) => left + (t / T) * (W - left - 10);
  const lanes = ['Main thread', ...reqs.map((_, i) => 'Request ' + (i + 1))];
  return (
    <Bench id="threads" title="Why must the app not wait on the main thread?"
      lead="Rina opens the list of her students. The app asks the server for a few things, three at the start. At 0.4 s she tries to scroll. Compare a blocking wait with a coroutine."
      controls={<>
        <Choice label="How the app waits" value={mode} onChange={setMode} id="threads-mode" options={[['block', 'Blocking wait'], ['co', 'Coroutines']]} />
        <Slider label="Time of one request" value={ms} min={200} max={3000} step={100} onChange={setMs} show={(v) => fmt(v / 1000, 1) + ' s'} id="threads-ms" />
        <Slider label="Requests" value={count} min={1} max={4} onChange={setCount} show={(v) => String(v)} id="threads-count" />
      </>}
      out={block
        ? <>The screen is frozen for <b>{fmt(frozen / 1000, 1)} s</b> (about {fmt(frames)} frames missed). The scroll answers only at {fmt(scrollAt / 1000, 1)} s. The list appears at {fmt(ready / 1000, 1)} s.</>
        : <>The screen never freezes. The scroll answers at once (0.4 s). The requests run at the same time, so the list appears at <b>{fmt(ready / 1000, 1)} s</b>.</>}
      note="A simple model: blocking = the requests run one after another on the main thread, total = n × time; coroutines = each request suspends, so they overlap, total ≈ the slowest one (each later request here is 10 % slower). The screen draws about 60 frames each second, one every 16.7 ms.">
      <div ref={ref} className="threads-pic">
        <svg width={W} height={lanes.length * 34 + 30} role="img" aria-label={block ? 'The main thread is busy for the whole wait' : 'The main thread stays free while the requests wait'}>
          {lanes.map((l, i) => <text key={l} x={2} y={24 + i * 34} className="threads-label">{l}</text>)}
          {block
            ? <rect x={x(0)} y={10} width={x(frozen) - x(0)} height={20} rx={3} className="threads-frozen" />
            : [0, ready].map((t, i) => <rect key={i} x={x(t)} y={10} width={6} height={20} rx={2} className="threads-work" />)}
          <line x1={x(tap)} x2={x(tap)} y1={4} y2={lanes.length * 34 + 6} className="threads-tap" />
          <text x={x(tap) + 4} y={lanes.length * 34 + 20} className="threads-small">scroll at 0.4 s</text>
          <circle cx={x(scrollAt)} cy={20} r={6} className="threads-dot" />
          {reqs.map(([a, b], i) => <rect key={i} x={x(a)} y={44 + i * 34} width={Math.max(2, x(b) - x(a))} height={20} rx={3} className="threads-net" />)}
          <text x={x(ready)} y={lanes.length * 34 + 20} textAnchor="end" className="threads-small">list ready {fmt(ready / 1000, 1)} s</text>
        </svg>
        <pre className="threads-code">{block
          ? '// the main thread waits for each answer\nval a = api.students()   // blocks\nval b = api.lessons()    // blocks\nval c = api.messages()   // blocks'
          : 'scope.launch {\n  val a = async { api.students() }  // suspends\n  val b = async { api.lessons() }\n  val c = async { api.messages() }\n  show(a.await(), b.await(), c.await())\n}'}</pre>
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 16: offline */

const NOTES = ['Fractions, page 12', 'Linear equations', 'Homework checked', 'Test on Friday', 'Graphs of lines', 'Area of a circle'];
const startOffline = () => ({ t: 0, n: 0, local: [], outbox: [], server: [], lost: 0, log: ['Rina is on a bus. The phone has no signal.'], lostAnswer: false });

function Offline() {
  const [signal, setSignal] = useState(false);
  const [outboxOn, setOutboxOn] = useState(true);
  const [ids, setIds] = useState(true);
  const [loseOne, setLoseOne] = useState(true);
  const [s, setS] = useState(startOffline);
  const send = (st, sig) => {
    if (!sig) return st;
    const server = [...st.server]; const keep = []; const log = [...st.log]; let lostAnswer = st.lostAnswer;
    for (const it of st.outbox) {
      if (it.next > st.t) { keep.push(it); continue; }
      const dup = ids && server.some((x) => x.id === it.id);
      if (!dup) server.push({ id: it.id, text: it.text });
      if (loseOne && !lostAnswer) { lostAnswer = true; keep.push({ ...it, tries: it.tries + 1, next: st.t + 10 }); log.push('"' + it.text + '" reached the server, but the answer got lost. The app will try again.'); continue; }
      log.push(dup ? 'The server already has "' + it.text + '" (same id). It keeps one copy.' : 'Sent "' + it.text + '".');
    }
    return { ...st, server, outbox: keep, log: log.slice(-6), lostAnswer };
  };
  const write = () => setS((st) => {
    const text = NOTES[st.n % NOTES.length]; const id = 'note-' + (st.n + 1);
    if (!outboxOn) {
      if (!signal) return { ...st, n: st.n + 1, lost: st.lost + 1, log: [...st.log, 'No signal: "' + text + '" could not be saved. Rina must type it again later.'].slice(-6) };
      const server = [...st.server, { id, text }];
      return { ...st, n: st.n + 1, local: [...st.local, { id, text }], server, log: [...st.log, 'Sent "' + text + '" at once.'].slice(-6) };
    }
    const next = { ...st, n: st.n + 1, local: [...st.local, { id, text }], outbox: [...st.outbox, { id, text, tries: 0, next: st.t }], log: [...st.log, 'Saved "' + text + '" on the phone and put it in the outbox.'].slice(-6) };
    return send(next, signal);
  });
  const tick = () => setS((st) => {
    const t = st.t + 10;
    if (!signal) {
      const outbox = st.outbox.map((it) => (it.next <= t ? { ...it, tries: it.tries + 1, next: t + 10 * Math.pow(2, Math.min(it.tries, 4)) } : it));
      return { ...st, t, outbox, log: [...st.log, outbox.length ? 'Still no signal. The next try waits longer each time.' : '10 seconds pass.'].slice(-6) };
    }
    return send({ ...st, t }, true);
  });
  const toggle = (v) => { setSignal(v); setS((st) => (v ? send({ ...st, log: [...st.log, 'The signal is back.'].slice(-6), outbox: st.outbox.map((it) => ({ ...it, next: st.t })) }, true) : { ...st, log: [...st.log, 'The signal is gone.'].slice(-6) })); };
  const reset = () => { setSignal(false); setOutboxOn(true); setIds(true); setLoseOne(true); setS(startOffline()); };
  const dupTexts = s.server.length - new Set(s.server.map((x) => x.id)).size;
  return (
    <Bench id="offline" title="What happens to a note when the signal is gone?"
      lead="Rina writes lesson notes on her phone in a place without signal. Write notes, let time pass, and bring the signal back."
      controls={<>
        <Check label="Signal" value={signal} onChange={toggle} id="offline-signal" />
        <Check label="Use an outbox (save on the phone first)" value={outboxOn} onChange={setOutboxOn} id="offline-outbox" />
        <Check label="Each note carries its own id" value={ids} onChange={setIds} id="offline-ids" />
        <Check label="One answer of the server gets lost" value={loseOne} onChange={setLoseOne} id="offline-lose" />
        <div className="offline-buttons">
          <button type="button" onClick={write} data-testid="offline-write">Write a note</button>
          <button type="button" onClick={tick} data-testid="offline-tick">Wait 10 seconds</button>
          <button type="button" onClick={reset} data-testid="offline-reset">Start again</button>
        </div>
      </>}
      out={<>Rina wrote {s.n} note{s.n === 1 ? '' : 's'}. The phone shows {s.local.length}, the outbox holds <b>{s.outbox.length}</b>, the server has <b>{s.server.length}</b>{dupTexts > 0 ? ', of which ' + dupTexts + ' ' + (dupTexts === 1 ? 'is a copy' : 'are copies') : ''}. {s.lost ? s.lost + ' lost.' : 'Nothing is lost.'} Signal: {signal ? 'yes' : 'none'}; {s.t} seconds passed; outbox {outboxOn ? 'on' : 'off'}, ids {ids ? 'on' : 'off'}, lost answer {loseOne ? 'on' : 'off'}.</>}
      note="A simple model of an outbox: write on the phone first, keep a queue, send it when the signal returns, and wait 10 × 2^tries seconds after each failed try (exponential backoff). The server keeps a note only once for each id, so a second send of the same note changes nothing.">
      <div className="offline-pic">
        {[['Phone screen', s.local, 'local'], ['Outbox', s.outbox, 'outbox'], ['Server', s.server, 'server']].map(([t, list, k]) => (
          <div key={k} className={'offline-col ' + k}>
            <b>{t} ({list.length})</b>
            <ul>{list.length ? list.map((it, i) => <li key={i}>{it.text}{k === 'outbox' && it.tries ? <small> try {it.tries + 1} at {it.next} s</small> : null}</li>) : <li className="none">empty</li>}</ul>
          </div>
        ))}
        <p className={'offline-signal ' + (signal ? 'on' : 'off')}>{signal ? 'Signal: yes' : 'Signal: none'}. Time: {s.t} s</p>
        <ol className="offline-log" aria-live="polite">{s.log.map((l, i) => <li key={i}>{l}</li>)}</ol>
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 17: review */

const REVIEW_START = '// The fee of the tutor for one paid hour.\nexport function tutorFee(price) {\n  if (price <= 0) return 0;\n  return Math.round(price * 0.65);\n}';

function Review() {
  const [code, setCode] = useState(REVIEW_START);
  const [approved, setApproved] = useState(null);
  const [speed, setSpeed] = useState(300);
  const h = sha256(code);
  const lines = code.split('\n').length;
  const minutes = (lines / speed) * 60;
  const valid = approved && approved.hash === h;
  const status = !approved ? 'No person has approved this content.' : valid ? 'The approval is valid for exactly this content.' : 'The content changed after the approval. The approval is void.';
  return (
    <Bench id="review" title="What exactly did the reviewer approve?"
      lead="An agent wrote this function. Approve it as the reviewer. Then change one character, or let the agent make a small change, and look at the approval."
      controls={<>
        <div className="review-buttons">
          <button type="button" onClick={() => setApproved({ hash: h, lines })} data-testid="review-approve">Approve as reviewer</button>
          <button type="button" onClick={() => setCode((c) => c.replace('0.65', '0.56'))} data-testid="review-agent">Agent changes one number</button>
          <button type="button" onClick={() => { setCode(REVIEW_START); setApproved(null); }} data-testid="review-reset">Start again</button>
        </div>
        <Slider label="Reading speed of the reviewer" value={speed} min={100} max={800} step={50} onChange={setSpeed} show={(v) => v + ' lines/hour'} id="review-speed" />
      </>}
      out={<><b>{status}</b> The change has {lines} lines; at {speed} lines an hour a careful reading takes about {minutes < 10 ? fmt(minutes, 1) : fmt(minutes, 0)} minutes.</>}
      note="A simple model: the approval stores the SHA-256 hash of the content; it is valid only while the hash of the current content is the same. Reading time = lines / speed × 60. One vendor study advises fewer than 500 lines an hour; the default of 300 is an example.">
      <textarea className="review-code" aria-label="Code under review" spellCheck="false" rows={6} value={code} onChange={(e) => setCode(e.target.value)} data-testid="review-code" />
      <dl className="review-hashes">
        <dt>Hash of the content now</dt><dd><code>{short(h)}</code></dd>
        <dt>Hash that the reviewer approved</dt><dd><code>{approved ? short(approved.hash) : 'none'}</code></dd>
      </dl>
      <p className={'review-state ' + (valid ? 'good' : 'bad')} data-testid="review-state">{valid ? 'Valid' : approved ? 'Void' : 'Not approved'}</p>
    </Bench>
  );
}

/* ------------------------------------------------------------------ 17: package */

const PKGS = {
  tanggal: { name: 'tanggal-kit', what: 'dates in Indonesian', stars: 850, months: 2, score: 7.4, license: 'MIT', cvss: 0, install: false, name_ok: true, pinned: true },
  typo: { name: 'reactt-tables', what: 'tables for React', stars: 4200, months: 0, score: 2.1, license: 'MIT', cvss: 0, install: true, name_ok: false, pinned: true },
  old: { name: 'pay-bridge-mini', what: 'a client for a payment gateway', stars: 2600, months: 31, score: 4.3, license: 'Apache-2.0 AND BSD-4-Clause', cvss: 7.5, install: false, name_ok: true, pinned: false },
};
const ALLOW = ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'MPL-2.0'];
/** Tests an SPDX expression without brackets: "A OR B" passes if one side passes, "A AND B" only if both pass. */
const licenseOk = (expr) => expr.split(/\s+OR\s+/).some((alt) => alt.split(/\s+AND\s+/).every((id) => ALLOW.includes(id.trim())));

function Package() {
  const [p, setP] = useState('typo');
  const [maxMonths, setMaxMonths] = useState(12);
  const [minScore, setMinScore] = useState(5);
  const [useStars, setUseStars] = useState(false);
  const [noInstall, setNoInstall] = useState(true);
  const [pin, setPin] = useState(true);
  const k = PKGS[p];
  const checks = [
    [k.name_ok, k.name_ok ? 'The name is not one letter away from a popular package' : 'The name is one letter away from a popular package (typosquatting)'],
    [k.months <= maxMonths, 'Last release ' + (k.months ? k.months + ' month' + (k.months === 1 ? '' : 's') + ' ago' : 'this month') + ' (your limit: ' + maxMonths + ' months)'],
    [k.score >= minScore, 'Scorecard ' + fmt(k.score, 1) + ' of 10 (your limit: ' + minScore + ')'],
    [licenseOk(k.license), 'License "' + k.license + '" ' + (licenseOk(k.license) ? 'is allowed' : 'is not on the allowed list')],
    [k.cvss < 7, k.cvss ? 'An open advisory with severity ' + k.cvss + ' (high)' : 'No open advisory of high severity'],
  ];
  if (noInstall) checks.push([!k.install, k.install ? 'It runs a script during installation' : 'No script runs during installation']);
  if (pin) checks.push([k.pinned, k.pinned ? 'The exact version and its hash can be pinned in the lock file' : 'The project publishes no fixed releases to pin']);
  if (useStars) checks.push([k.stars >= 1000, fmt(k.stars) + ' stars (limit 1,000). Stars can be bought.']);
  const fails = checks.filter((c) => !c[0]);
  return (
    <Bench id="package" title="Would you add this open-source package?"
      lead="An agent proposes a package. You set the limits. The three packages are invented, but each shows a real kind of risk."
      controls={<>
        <Choice label="Package" value={p} onChange={setP} id="package-pick" options={Object.entries(PKGS).map(([id, v]) => [id, v.name])} />
        <Slider label="Oldest last release you accept" value={maxMonths} min={1} max={36} onChange={setMaxMonths} show={(v) => v + ' months'} id="package-months" />
        <Slider label="Lowest Scorecard score you accept" value={minScore} min={0} max={10} step={0.5} onChange={setMinScore} show={(v) => fmt(v, 1)} id="package-score" />
        <Check label="No script during installation" value={noInstall} onChange={setNoInstall} id="package-install" />
        <Check label="Pin the exact version and hash" value={pin} onChange={setPin} id="package-pin" />
        <Check label="Also ask for 1,000 stars" value={useStars} onChange={setUseStars} id="package-stars" />
      </>}
      out={<><b>{k.name}</b> ({k.what}): {fails.length ? 'refuse it. ' + fails.length + ' of ' + checks.length + ' checks fail: ' + fails.map((f) => f[1].toLowerCase()).join('; ') + '.' : 'all ' + checks.length + ' checks pass. A person still reads what the package does before the agent uses it.'}</>}
      note="A simple model of a gate: every check must pass. Allowed licenses here: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0. An expression with AND needs each part allowed; one with OR needs one part. High severity means a CVSS score of 7.0 or more. The limits are yours: there is no official number.">
      <ul className="package-list">{checks.map(([ok, t]) => <li key={t} className={ok ? 'good' : 'bad'}><span aria-hidden="true">{ok ? 'pass' : 'fail'}</span> {t}</li>)}</ul>
    </Bench>
  );
}

export default { journey: Journey, code: Code, box: Box, state: State, stack: Stack, rows: Rows, payment: Payment, hash: Hash, threads: Threads, offline: Offline, review: Review, package: Package };
