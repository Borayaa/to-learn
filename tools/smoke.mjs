#!/usr/bin/env node
// Open the built page in a real browser and use every part of it. Usage: node tools/smoke.mjs   (exit 1 on any failure)
// It serves the built folder with the headers of src/_headers (so the security policy is tested) and also opens it by file://.
// Environment: TL_OUT = the built folder (default public/), TL_SHOTS = the folder for screenshots (default shots/),
// TL_QUICK=1 skips the screenshots.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { ROOT } from './lib.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const PUB = process.env.TL_OUT ? path.resolve(process.env.TL_OUT) : path.join(ROOT, 'public');
const SHOTS = process.env.TL_SHOTS ? path.resolve(process.env.TL_SHOTS) : path.join(ROOT, 'shots');
const failures = [];
const notes = [];
const fail = (m) => { failures.push(m); console.log('FAIL: ' + m); };
const t0 = Date.now();

// The headers file of Cloudflare: a path pattern, then indented "Name: value" lines; "! Name" removes a header.
export function parseHeaders(text) {
  const rules = [];
  let cur = null;
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) { cur = { pattern: line.trim(), set: [], drop: [] }; rules.push(cur); continue; }
    const t = line.trim();
    if (t.startsWith('!')) cur.drop.push(t.slice(1).trim().toLowerCase());
    else { const i = t.indexOf(':'); cur.set.push([t.slice(0, i).trim(), t.slice(i + 1).trim()]); }
  }
  return rules;
}
export function headersFor(rules, url) {
  const out = {};
  for (const r of rules) {
    const re = new RegExp('^' + r.pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    if (!re.test(url)) continue;
    for (const d of r.drop) delete out[d];
    for (const [k, v] of r.set) out[k.toLowerCase()] = out[k.toLowerCase()] && k.toLowerCase() !== 'content-security-policy' ? out[k.toLowerCase()] + ', ' + v : v;
  }
  return out;
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

function serve() {
  const rules = parseHeaders(fs.readFileSync(path.join(PUB, '_headers'), 'utf8'));
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    let p = decodeURIComponent(u.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(PUB, path.normalize(p));
    if (!file.startsWith(PUB) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', ...headersFor(rules, p) });
    res.end(fs.readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

/** Watch a page: console errors, page errors, failed loads and requests to another host. */
function watch(page, label, base) {
  const local = (u) => u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('about:') || (base.startsWith('file:') && u.startsWith('file:'));
  page.on('console', (m) => { if (m.type() === 'error') fail(label + ' ' + page.url().replace(/^.*?#/, '#') + ': console error: ' + m.text().slice(0, 160)); });
  page.on('pageerror', (e) => fail(label + ': page error: ' + String(e.message || e).slice(0, 300)));
  page.on('request', (r) => { if (!local(r.url())) fail(label + ': request to another host: ' + r.url().slice(0, 120)); });
  page.on('requestfailed', (r) => { if (local(r.url())) fail(label + ': load failed: ' + r.url().slice(-80) + ' ' + (r.failure() && r.failure().errorText)); });
  page.on('dialog', (d) => d.dismiss());
}

const go = async (page, hash, testid) => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForSelector('[data-testid="' + testid + '"]', { timeout: 10000 });
};
const readOut = (page, name) => page.evaluate((n) => { const el = document.querySelector('[data-testid="' + n + '-out"]'); return el ? el.textContent : null; }, name);

/** Drive one interactive part: each range to min, mid and max, each button, each check box. The words of "out" must change. */
async function driveWidget(page, name, where) {
  const sel = '[data-testid="widget-' + name + '"]';
  const start = await readOut(page, name);
  if (start === null) { fail(where + ': widget ' + name + ' has no "' + name + '-out"'); return; }
  let changed = 0, actions = 0;
  const outs = new Set([start]);
  const kinds = await page.evaluate((s) => {
    const root = document.querySelector(s);
    return {
      ranges: root.querySelectorAll('input[type=range]').length,
      buttons: root.querySelectorAll('button').length,
      checks: root.querySelectorAll('input[type=checkbox]').length,
      selects: root.querySelectorAll('select').length,
      numbers: root.querySelectorAll('input[type=number]').length,
    };
  }, sel);
  const after = async (what) => {
    actions++;
    const err = await page.$(sel + ' [data-testid="part-error"]') || await page.$('[data-testid="part-error"]');
    if (err) { fail(where + ': widget ' + name + ' crashed after ' + what + ': ' + (await err.textContent()).slice(0, 200)); return false; }
    const now = await readOut(page, name);
    if (now === null) { fail(where + ': widget ' + name + ' lost its out after ' + what); return false; }
    if (!outs.has(now)) changed++;
    outs.add(now);
    return true;
  };
  for (let i = 0; i < kinds.ranges; i++) {
    for (const k of ['min', 'mid', 'max']) {
      await page.evaluate(([s, i, k]) => {
        const el = document.querySelector(s).querySelectorAll('input[type=range]')[i];
        if (!el) return;
        const lo = Number(el.min || 0), hi = Number(el.max || 100), st = el.step && el.step !== 'any' ? Number(el.step) : 1;
        let v = k === 'min' ? lo : k === 'max' ? hi : lo + Math.round((hi - lo) / 2 / st) * st;
        v = Math.min(hi, Math.max(lo, v));
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, [sel, i, k]);
      if (!(await after('range ' + i + ' ' + k))) return;
    }
  }
  for (let i = 0; i < kinds.buttons; i++) {
    const b = (await page.$$(sel + ' button'))[i];
    if (!b) break;
    if (!(await b.isVisible()) || (await b.isDisabled())) continue;
    await b.click({ timeout: 3000 }).catch((e) => fail(where + ': widget ' + name + ': button ' + i + ' cannot be pressed: ' + e.message.split('\n')[0]));
    if (!(await after('button ' + i))) return;
  }
  for (let i = 0; i < kinds.checks; i++) {
    const c = (await page.$$(sel + ' input[type=checkbox]'))[i];
    if (!c) break;
    await c.click({ timeout: 3000 }).catch(() => c.evaluate((e) => e.click()));
    if (!(await after('check box ' + i))) return;
  }
  for (let i = 0; i < kinds.selects; i++) {
    await page.evaluate(([s, i]) => {
      const el = document.querySelector(s).querySelectorAll('select')[i];
      if (!el || el.options.length < 2) return;
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, el.options[el.options.length - 1].value);
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, [sel, i]);
    if (!(await after('select ' + i))) return;
  }
  if (!actions) notes.push(where + ': widget ' + name + ' has no control');
  else if (!changed) fail(where + ': widget ' + name + ': no control changed the words of "' + name + '-out" (' + actions + ' actions)');
  return { name, actions, changed };
}

/** Start Chromium. When the browser of this Playwright version is not installed, use another installed Chromium build. */
async function launch() {
  try { return await chromium.launch(); } catch (e) {
    const dir = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache/ms-playwright');
    const found = fs.existsSync(dir) ? fs.readdirSync(dir).filter((d) => /^chromium(_headless_shell)?-\d+$/.test(d)).sort().reverse()
      .map((d) => [path.join(dir, d, 'chrome-headless-shell-linux64/chrome-headless-shell'), path.join(dir, d, 'chrome-linux64/chrome')]).flat().find((f) => fs.existsSync(f)) : null;
    if (!found) throw e;
    notes.push('the Chromium of this Playwright version is not installed; used ' + found);
    return chromium.launch({ executablePath: found });
  }
}

async function run() {
  if (!fs.existsSync(path.join(PUB, 'index.html'))) { fail('no build in ' + PUB + '. Run node tools/build.mjs first'); return; }
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await launch();
  try {
    // 1. From the web, with the security headers.
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    watch(page, 'web', base);
    await page.goto(base + '#read', { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="home"]', { timeout: 15000 });
    const csp = await page.evaluate(() => fetch(location.href).then((r) => r.headers.get('content-security-policy')));
    if (!csp || !/script-src 'self'/.test(csp)) fail('the server did not send the security policy of src/_headers');
    const chapters = await page.evaluate(() => (window.TL_READING.chapters || []).map((c) => ({ id: c.id, widgets: c.parts.filter((p) => p.t === 'widget').map((p) => p.name) })));

    // The first screen: a moment of the hour.
    const moment = await page.$('[data-testid^="moment-"]');
    if (moment) { await moment.click(); await page.waitForSelector('[data-testid="moment-link"]'); }
    else if (chapters.length) fail('the first screen shows no moment of the hour');

    // Each chapter and each interactive part.
    const driven = [];
    for (const c of chapters) {
      await go(page, '#read/' + c.id, 'chapter-' + c.id);
      for (const w of c.widgets) {
        const missing = await page.$('[data-testid="missing-' + w + '"]');
        if (missing) { fail('chapter ' + c.id + ': the interactive part "' + w + '" does not exist'); continue; }
        if (!(await page.$('[data-testid="widget-' + w + '"]'))) {
          const crashed = await page.$('[data-testid="part-error"]');
          fail('chapter ' + c.id + ': widget ' + w + (crashed ? ' crashed: ' + (await crashed.textContent()).slice(0, 200) : ' has no Bench with id "' + w + '"'));
          continue;
        }
        try { const r = await driveWidget(page, w, 'chapter ' + c.id); if (r) driven.push(r); } catch (e) { fail('chapter ' + c.id + ': widget ' + w + ': ' + e.message.split('\n')[0]); }
      }
      const bad = await page.$$('[data-testid="part-error"]');
      for (const b of bad) fail('chapter ' + c.id + ': a part failed: ' + (await b.textContent()).slice(0, 200));
    }
    notes.push('widgets driven: ' + driven.length + ' (' + driven.map((d) => d.name + ' ' + d.changed + '/' + d.actions).join(', ') + ')');

    // A citation panel and a term panel.
    const withCite = chapters.find((c) => c.id);
    if (withCite) {
      await go(page, '#read/' + chapters[0].id, 'chapter-' + chapters[0].id);
      const cite = await page.$('a.cite');
      if (cite) {
        await cite.hover();
        await page.waitForSelector('[data-testid="peek-cite"]', { timeout: 3000 }).catch(() => fail('a citation panel does not open on hover'));
        await cite.focus(); await page.keyboard.press('Enter');
        await page.waitForSelector('[data-testid="peek-cite"]', { timeout: 3000 }).catch(() => fail('a citation panel does not open with the keyboard'));
        await page.keyboard.press('Escape');
        if (await page.$('[data-testid="peek-cite"]')) fail('Escape does not close the citation panel');
        const back = await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('cite'));
        if (!back) fail('the focus does not return to the citation after Escape');
      } else notes.push('no citation in chapter ' + chapters[0].id);
      let term = null;
      for (const c of chapters) { await go(page, '#read/' + c.id, 'chapter-' + c.id); term = await page.$('button.term'); if (term) break; }
      if (term) {
        await term.click();
        await page.waitForSelector('[data-testid="peek-term"]', { timeout: 3000 }).catch(() => fail('a term panel does not open'));
        await page.keyboard.press('Escape');
      } else notes.push('no term in any chapter');
      // Previous and next, and the finish tick box.
      await page.click('[data-testid="finish"]');
    }

    // Practice: grade one card.
    await go(page, '#practice', 'practice');
    await page.click('[data-testid="due-all"]');
    const show = await page.$('[data-testid="show-answer"]');
    if (show) {
      await show.click();
      await page.click('[data-testid="knew"]');
      const ok = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('to-learn') || '{}').cards || {}).length > 0);
      if (!ok) fail('practice: a graded card is not saved');
    } else if (chapters.length) fail('practice: no card to grade');

    // Tab 1: each kind of access shows rows; a row opens its details.
    await go(page, '#resources', 'resources');
    for (const k of ['open', 'paid', 'blocked', 'human']) {
      await page.click('[data-testid="kind-' + k + '"]');
      const n = await page.$$eval('[data-testid="row"]', (rows, k) => [rows.length, rows.filter((r) => r.dataset.access !== k).length], k);
      if (!n[0]) fail('tab 1: no row of the kind ' + k);
      if (n[1]) fail('tab 1: the filter ' + k + ' shows rows of another kind');
      await page.click('[data-testid="kind-' + k + '"]');
    }
    await page.fill('[data-testid="f-q"]', 'react');
    await page.selectOption('[data-testid="f-sort"]', 'year');
    await page.click('[data-testid="f-reset"]');
    await page.click('[data-testid="row"] td.t button');
    await page.waitForSelector('[data-testid^="details-"]', { timeout: 10000 }).catch(() => fail('tab 1: the details of a row do not open'));
    const rid = await page.$eval('[data-testid="row"]', (r) => r.id.slice(4));
    await go(page, '#r/' + rid, 'details-' + rid);

    // Tab 2: one resource, and the exact text.
    await go(page, '#verbatim', 'verbatim');
    const first = await page.$('[data-testid^="v-"]');
    if (first) {
      await first.click();
      await page.waitForSelector('[data-testid="vpart"]', { timeout: 10000 }).catch(() => fail('tab 2: the parts do not load'));
      await page.click('[data-testid="exact-toggle"]');
      await page.waitForSelector('[data-testid="exact"]', { timeout: 5000 }).catch(() => fail('tab 2: the exact text does not show'));
    } else fail('tab 2: no resource with full text');

    // Tab 3 and tab 4.
    await go(page, '#order', 'order');
    if (await page.$('[data-testid="o-0"]')) await page.waitForSelector('[data-testid="vpart"]', { timeout: 10000 }).catch(() => fail('tab 3: the parts do not load'));
    await go(page, '#paid', 'paid');
    if (!(await page.$('[data-testid="paid-row"]'))) fail('tab 4: no paid resource');
    await ctx.close();

    // 2. By a double-click: file://
    const fctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const fp = await fctx.newPage();
    const fbase = pathToFileURL(path.join(PUB, 'index.html')).href;
    watch(fp, 'file', pathToFileURL(PUB).href);
    await fp.goto(fbase + '#read');
    await fp.waitForSelector('[data-testid="home"]', { timeout: 15000 });
    if (chapters.length) await go(fp, '#read/' + chapters[0].id, 'chapter-' + chapters[0].id);
    await go(fp, '#resources', 'resources');
    await fp.click('[data-testid="row"] td.t button');
    await fp.waitForSelector('[data-testid^="details-"]', { timeout: 10000 }).catch(() => fail('file: the details do not load'));
    await go(fp, '#verbatim', 'verbatim');
    const ff = await fp.$('[data-testid^="v-"]');
    if (ff) { await ff.click(); await fp.waitForSelector('[data-testid="vpart"]', { timeout: 10000 }).catch(() => fail('file: tab 2 parts do not load')); }
    await fctx.close();

    // 3. Screenshots and width: two sizes, light and dark. No page-wide horizontal scroll.
    if (!process.env.TL_QUICK) {
      fs.mkdirSync(SHOTS, { recursive: true });
      const views = [['home', '#read', 'home'], ...(chapters.length ? [['chapter', '#read/' + chapters[0].id, 'chapter-' + chapters[0].id]] : []), ['practice', '#practice', 'practice'], ['resources', '#resources', 'resources'], ['verbatim', '#verbatim/' + (await (async () => { const p = await browser.newPage(); await p.goto(base); const id = await p.evaluate(() => (window.TL_VERBATIM.have[0] || {}).rid || ''); await p.close(); return id; })()), 'verbatim'], ['order', '#order', 'order'], ['paid', '#paid', 'paid']];
      for (const [w, h, size] of [[1280, 800, 'wide'], [390, 844, 'phone']]) {
        for (const scheme of ['light', 'dark']) {
          const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: scheme });
          const p = await c.newPage();
          watch(p, size + ' ' + scheme, base);
          await p.goto(base + '#read');
          await p.waitForSelector('[data-testid="home"]');
          await p.evaluate(() => document.fonts && document.fonts.ready);
          for (const [name, hash, id] of views) {
            await go(p, hash, id);
            await p.waitForTimeout(150); // fonts and lazy texts settle; not a test condition
            const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            if (over > 1) fail(size + ' ' + scheme + ' ' + name + ': the page scrolls sideways by ' + over + ' px');
            await p.screenshot({ path: path.join(SHOTS, name + '-' + size + '-' + scheme + '.png') });
            if (name === 'resources') { await p.$eval('[data-testid="rtable"]', (e) => e.scrollIntoView()); await p.click('[data-testid="row"] td.t button'); await p.waitForSelector('[data-testid^="details-"]'); await p.screenshot({ path: path.join(SHOTS, 'table-' + size + '-' + scheme + '.png') }); }
            if (name === 'chapter') {
              const c = await p.$('a.cite');
              if (c) { await c.scrollIntoViewIfNeeded(); await c.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[data-testid="peek-cite"]'); await p.screenshot({ path: path.join(SHOTS, 'cite-' + size + '-' + scheme + '.png') }); await p.keyboard.press('Escape'); }
            }
          }
          if (size === 'phone' && chapters.length) {
            await go(p, '#read/' + chapters[0].id, 'chapter-' + chapters[0].id);
            await p.click('[data-testid="side-btn"]');
            await p.screenshot({ path: path.join(SHOTS, 'list-phone-' + scheme + '.png') });
            const w0 = chapters.find((c) => c.widgets.length);
            if (w0) { await go(p, '#read/' + w0.id, 'chapter-' + w0.id); await p.$eval('[data-testid="widget-' + w0.widgets[0] + '"]', (e) => e.scrollIntoView()).catch(() => {}); await p.screenshot({ path: path.join(SHOTS, 'widget-phone-' + scheme + '.png') }); }
          }
          await c.close();
        }
      }
      notes.push('screenshots in ' + path.relative(ROOT, SHOTS) + '/');
    }
  } finally {
    await browser.close();
    server.close();
  }
}

try { await run(); } catch (e) { fail('the smoke test stopped: ' + (e && e.stack || e)); }
for (const n of notes) console.log('note: ' + n);
console.log(failures.length ? failures.length + ' failures in ' + Math.round((Date.now() - t0) / 1000) + ' s' : 'smoke ok in ' + Math.round((Date.now() - t0) / 1000) + ' s');
process.exit(failures.length ? 1 : 0);
