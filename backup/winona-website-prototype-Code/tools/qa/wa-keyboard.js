#!/usr/bin/env node
/* WhatsApp widget, keyboard and layout (brief, section 17), on the static build:
   visible and inside the viewport at 360/768/1280, both numbers with the right wa.me links,
   Enter opens it, Tab reaches the first number, Esc closes it with focus back on the button,
   an outside click closes it, no overlap with the mobile action bar's button.
   node tools/qa/wa-keyboard.js improved/site */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert/strict');
const dir = path.resolve(process.argv[2] || 'improved/site');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(dir, p); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch();
  let n = 0;
  for (const page of ['index.html', 'contact.html', 'privacy.html', 'feisty/index.html', 'feisty/kit-cam-edition.html']) {
    for (const w of [360, 768, 1280]) {
      const ctx = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      await p.goto(base + page);
      await p.evaluate(() => window.scrollTo(0, 600)); await p.waitForTimeout(500); // shows the action bar on phones
      const box = await p.$eval('#wa-fab > summary', (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
      assert.ok(box[0] >= 0 && box[2] <= w && box[3] <= 800, `${page} @${w}: button inside the viewport`);
      const cta = await p.$('.action-bar .btn');
      if (cta && await cta.isVisible()) { const c = await cta.boundingBox(); assert.ok(c.x + c.width <= box[0], `${page} @${w}: no overlap with the action bar button`); }
      const links = await p.$$eval('#wa-fab .wa-line', (as) => as.map((a) => a.href.split('?')[0]));
      assert.deepEqual(links.sort(), ['https://wa.me/27832002648', 'https://wa.me/27837406232']);
      const first = page.startsWith('feisty/') ? '27837406232' : '27832002648';
      assert.match(await p.$eval('#wa-fab .wa-line', (a) => a.href), new RegExp(first), `${page}: the site's own number first`);
      await p.focus('#wa-fab > summary'); await p.keyboard.press('Enter');
      assert.equal(await p.$eval('#wa-fab', (d) => d.open), true);
      const panel = await p.$eval('.wa-panel', (e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; });
      assert.ok(panel[0] >= 0 && panel[1] <= w, `${page} @${w}: panel fits`);
      await p.keyboard.press('Tab');
      assert.equal(await p.evaluate(() => document.activeElement.className), 'wa-line');
      await p.keyboard.press('Escape');
      assert.equal(await p.$eval('#wa-fab', (d) => d.open), false);
      assert.equal(await p.evaluate(() => document.activeElement.tagName), 'SUMMARY');
      await p.keyboard.press('Enter'); await p.mouse.click(10, 300);
      assert.equal(await p.$eval('#wa-fab', (d) => d.open), false, 'outside click closes');
      n++; await ctx.close();
    }
  }
  await b.close(); srv.close();
  console.log(`WhatsApp widget: ${n} page/width combinations pass`);
});
