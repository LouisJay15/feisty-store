#!/usr/bin/env node
/* Proves a CSS refactor changes nothing: records the computed style of every element (and its
   ::before/::after) on every page, at breakpoint-edge widths and in each UI state, then compares
   two runs. Each element's full computed style is hashed in the page; `detail` re-renders one
   snapshot from two site folders and prints the property-level differences.

   node tools/qa/css-equivalence.js snapshot <siteDir> <out.json>
   node tools/qa/css-equivalence.js compare  <a.json> <b.json>
   node tools/qa/css-equivalence.js detail   <siteDirA> <siteDirB> "<page> @<width> <state>"

   Uses the pre-installed Playwright Chromium. Animations and transitions are finished before
   reading styles, so mid-transition values never show up as differences. Google Fonts requests
   are blocked so both runs use the same fallback fonts, unless REAL_FONTS=1. Horizontal margins are compared through
   each element's box rather than its computed value (see readStyles). */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const WIDTHS = [320, 360, 390, 480, 520, 521, 640, 641, 760, 761, 768, 860, 861, 900, 901, 980, 981, 1000, 1001, 1024, 1280, 1440];
const STATES = ['default', 'scrolled', 'nav-open', 'cart-open', 'wa-open'];
const WORKERS = 4;
// REAL_FONTS=1: load web fonts (Google-hosted or self-hosted) and wait for them before reading styles
const REAL_FONTS = process.env.REAL_FONTS === '1';

function serve(dir) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png' };
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(dir, p);
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(srv));
  });
}

function pages(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.html')) out.push(f);
  if (fs.existsSync(path.join(dir, 'feisty'))) for (const f of fs.readdirSync(path.join(dir, 'feisty'))) if (f.endsWith('.html')) out.push('feisty/' + f);
  return out.sort();
}

function jobs(dir) {
  const out = [];
  for (const p of pages(dir)) for (const w of WIDTHS) for (const st of STATES) {
    if (st === 'cart-open' && !p.startsWith('feisty/')) continue;
    out.push({ p, w, st, key: `${p} @${w} ${st}` });
  }
  return out;
}

/* runs in the page */
function readStyles(arg) {
  const { state, full } = arg;
  const b = document.body;
  if (state === 'scrolled') { const h = document.querySelector('.site-header'); if (h) h.classList.add('scrolled'); const a = document.querySelector('.action-bar'); if (a) a.classList.add('show'); }
  if (state === 'nav-open') b.classList.add('nav-open');
  if (state === 'cart-open') b.classList.add('cart-open');
  if (state === 'wa-open') { const w = document.getElementById('wa-fab'); if (w) w.open = true; }
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* infinite animation */ } });
  // Horizontal margins are left out of the hash: Chromium sometimes reports `margin: auto` as 0px
  // instead of its used value even when the layout is identical. Each element's box (x, y, width,
  // height) is still compared, which covers horizontal margins.
  const SKIP = new Set(['margin-left', 'margin-right', 'margin-inline-start', 'margin-inline-end']);
  void document.body.offsetHeight;
  const props = Array.from(getComputedStyle(b)).filter((p) => !SKIP.has(p)).sort();
  function hash(s) { let h1 = 0x811c9dc5, h2 = 0x01000193; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); }
  const out = [];
  // <picture>/<source> wrappers (WebP) are skipped, so a page with them lines up with one without
  Array.from(b.querySelectorAll('*')).filter((el) => el.tagName !== 'PICTURE' && el.tagName !== 'SOURCE').forEach((el, i) => {
    for (const pseudo of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pseudo);
      if (pseudo && cs.content === 'none') continue;
      const vals = props.map((p) => p + ':' + cs.getPropertyValue(p));
      let box = '';
      if (!pseudo) { const r = el.getBoundingClientRect(); box = [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(','); }
      const label = i + (pseudo || '') + ' ' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().replace(/\s+/g, '.') : '');
      out.push(full ? [label, vals, box] : label + '|' + hash(vals.join(';')) + '|' + box);
    }
  });
  return out;
}

async function render(page, port, job, full) {
  await page.setViewportSize({ width: job.w, height: 800 });
  await page.goto(`http://127.0.0.1:${port}/${job.p}`, { waitUntil: 'load' });
  if (REAL_FONTS) await page.evaluate(() => document.fonts.ready);
  return page.evaluate(readStyles, { state: job.st, full });
}

async function launch() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  if (!REAL_FONTS) await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return { browser, ctx };
}

async function snapshot(dir, outFile) {
  dir = path.resolve(dir);
  const srv = await serve(dir);
  const port = srv.address().port;
  const { browser, ctx } = await launch();
  const queue = jobs(dir);
  const total = queue.length;
  const result = {};
  let done = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const page = await ctx.newPage();
    while (queue.length) {
      const job = queue.shift();
      result[job.key] = await render(page, port, job, false);
      if (++done % 100 === 0) process.stderr.write(`${done}/${total}\n`);
    }
  }));
  await browser.close();
  srv.close();
  fs.writeFileSync(outFile, JSON.stringify(result));
  process.stderr.write(`saved ${Object.keys(result).length} snapshots to ${outFile}\n`);
}

function compare(a, b) {
  const A = JSON.parse(fs.readFileSync(a)), B = JSON.parse(fs.readFileSync(b));
  let diffs = 0, checked = 0;
  const bad = [];
  for (const k of Object.keys(A)) {
    if (!B[k]) { console.log('missing in b:', k); diffs++; continue; }
    const x = A[k], y = B[k];
    if (x.length !== y.length) { console.log(`${k}: element count ${x.length} vs ${y.length}`); diffs++; bad.push(k); continue; }
    let n = 0;
    for (let i = 0; i < x.length; i++) { checked++; if (x[i] !== y[i]) { n++; diffs++; } }
    if (n) bad.push(`${k}  (${n} elements)`);
  }
  bad.slice(0, 80).forEach((k) => console.log('DIFF', k));
  console.log(`${checked} element styles compared across ${Object.keys(A).length} page/width/state snapshots: ${diffs} differences`);
  process.exit(diffs ? 1 : 0);
}

async function detail(dirA, dirB, key) {
  const m = key.match(/^(\S+) @(\d+) (\S+)$/);
  const job = { p: m[1], w: +m[2], st: m[3] };
  const res = [];
  for (const dir of [dirA, dirB]) {
    const srv = await serve(path.resolve(dir));
    const { browser, ctx } = await launch();
    res.push(await render(await ctx.newPage(), srv.address().port, job, true));
    await browser.close(); srv.close();
  }
  const [x, y] = res;
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i][1].filter((v, j) => v !== y[i][1][j]).map((v, j) => v + '  ->  ' + y[i][1][x[i][1].indexOf(v)].split(':').slice(1).join(':'));
    if (d.length || x[i][2] !== y[i][2]) console.log(x[i][0], '|', d.join(' | '), x[i][2] !== y[i][2] ? `| box ${x[i][2]} -> ${y[i][2]}` : '');
  }
}

const [cmd, x, y, z] = process.argv.slice(2);
if (cmd === 'snapshot') snapshot(x, y).catch((e) => { console.error(e); process.exit(2); });
else if (cmd === 'compare') compare(x, y);
else if (cmd === 'detail') detail(x, y, z).catch((e) => { console.error(e); process.exit(2); });
else { console.error('usage: snapshot <dir> <out.json> | compare <a.json> <b.json> | detail <dirA> <dirB> "<key>"'); process.exit(2); }
