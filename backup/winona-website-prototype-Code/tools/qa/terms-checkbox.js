#!/usr/bin/env node
/* Tests the attorneys' checkout checkbox (snippets/feisty-terms-acceptance.liquid + assets/feisty-terms.js)
   on a mock cart page: a cart drawer and a cart page, each with the snippet above a checkout button,
   plus a checkout link. Rendered with liquidjs; /cart/update.js and /cart are answered by a mock server.
   NODE_PATH=/path/to/node_modules node tools/qa/terms-checkbox.js   (needs liquidjs) */
const { chromium } = require('playwright');
const { Liquid } = require('liquidjs');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert/strict');

const THEME = path.resolve(__dirname, '..', '..', 'improved', 'shopify-theme-pieces');
const locale = JSON.parse(fs.readFileSync(path.join(THEME, 'locales', 'en.default.json'), 'utf8'));
const engine = new Liquid({ root: [path.join(THEME, 'snippets')], extname: '.liquid' });
engine.registerFilter('t', (k) => k.split('.').reduce((o, x) => o[x], locale));

(async () => {
  const snippet = await engine.parseAndRender("{% render 'feisty-terms-acceptance' %}", { shop: { terms_of_service: { url: '/policies/terms-of-service' }, refund_policy: { url: '/policies/refund-policy' }, privacy_policy: { url: '/policies/privacy-policy' } }, pages: {} });
  const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/assets/feisty-extra.css"></head><body>
    <aside id="drawer"><form action="/cart" method="post" id="drawer-form">${snippet}<button type="submit" name="checkout" id="drawer-checkout">Check out</button></form></aside>
    <main><form action="/cart" method="post" id="cart-form">${snippet}<button type="submit" name="checkout" id="page-checkout">Check out</button></form>
    <a href="/checkout" id="checkout-link">Checkout link</a></main>
    <script>window.themeHandlerRuns = 0; document.getElementById('page-checkout').addEventListener('click', () => window.themeHandlerRuns++);</script>
    <script src="/assets/feisty-terms.js"></script></body></html>`;
  const updates = [], posts = [];
  const srv = http.createServer((req, res) => {
    let body = ''; req.on('data', (c) => (body += c)); req.on('end', () => {
      if (req.url === '/cart/update.js') { updates.push(JSON.parse(body)); res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('{}'); }
      if (req.url === '/cart' && req.method === 'POST') { posts.push(body); res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<p id="posted">posted</p>'); }
      if (req.url === '/checkout') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<p id="checkout">checkout</p>'); }
      if (req.url.startsWith('/assets/')) { res.writeHead(200, { 'Content-Type': req.url.endsWith('.css') ? 'text/css' : 'text/javascript' }); return res.end(fs.readFileSync(path.join(THEME, req.url))); }
      res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page);
    });
  }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 900 } })).newPage();
  await p.goto(base + 'cart');

  // the wording on the page is the attorneys' text
  const want = fs.readFileSync(path.join(THEME, '..', 'content', 'legal', 'checkout-acceptance.html'), 'utf8').replace(/<!--[\s\S]*?-->/, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.equal((await p.textContent('#cart-form .feisty-terms__check span')).replace(/\s+/g, ' ').trim(), want);
  assert.equal(await p.isChecked('#cart-form [data-fy-terms-box]'), false, 'starts unticked');
  console.log('ok  wording matches the document; the box starts unticked');

  await p.click('#page-checkout');
  assert.equal(posts.length, 0, 'no submit while unticked');
  assert.equal(await p.evaluate(() => window.themeHandlerRuns), 0, "the theme's own checkout handler did not run");
  assert.equal(await p.isVisible('#cart-form [data-fy-terms-error]'), true);
  assert.equal(await p.evaluate(() => document.activeElement.matches('[data-fy-terms-box]')), true, 'focus moved to the box');
  await p.click('#checkout-link');
  assert.equal(p.url(), base + 'cart', 'the checkout link is stopped too');
  await p.click('#drawer-checkout');
  assert.equal(posts.length, 0);
  console.log('ok  unticked: checkout buttons and links are stopped, the error shows and focus goes to the box');

  await p.check('#cart-form [data-fy-terms-box]');
  await p.waitForTimeout(200);
  assert.equal(await p.isChecked('#drawer-form [data-fy-terms-box]'), true, 'the drawer box follows');
  assert.equal(await p.isVisible('#cart-form [data-fy-terms-error]'), false);
  assert.equal(updates.at(-1).attributes['Terms accepted'], 'Yes');
  assert.match(updates.at(-1).attributes['Terms accepted at'], /^\d{4}-\d\d-\d\dT/);
  console.log('ok  ticked: both boxes in step, the error hides, "Terms accepted: Yes" and the time are saved on the cart');

  await Promise.all([p.waitForSelector('#posted'), p.click('#page-checkout')]);
  assert.match(posts[0], /attributes%5BTerms\+accepted%5D=Yes/);
  assert.match(posts[0], /checkout=/);
  console.log('ok  checkout goes through, and the cart form also carries attributes[Terms accepted]=Yes');

  await p.goto(base + 'cart');
  assert.equal(await p.isChecked('#cart-form [data-fy-terms-box]'), false, 'unticked again on the next visit');
  console.log('ok  a new page load starts unticked again');
  await b.close(); srv.close();
  console.log('all checkbox checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
