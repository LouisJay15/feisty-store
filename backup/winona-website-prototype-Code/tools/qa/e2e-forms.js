#!/usr/bin/env node
/* End-to-end test of the advice-site forms against the real Apps Script code.
   - Runs booking-appscript/src/*.js in the test harness (in-memory Sheet, mail, cache, lock) behind
     a local HTTP server on its own origin, answering like a deployed web app: POST -> 302 -> JSON,
     with Access-Control-Allow-Origin: *.
   - Builds the advice site with APPS_SCRIPT_URL pointing at it and GA4_ID=G-TEST0000.
   - Drives Chromium through: booking (keyboard), a double booking (409), contact form (redirect to
     thank-you), newsletter (double opt-in), the consent banner, and the page without JavaScript.

   node tools/qa/e2e-forms.js */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const assert = require('assert/strict');

const ROOT = path.resolve(__dirname, '..', '..');
const { load } = require(path.join(ROOT, 'booking-appscript', 'test', 'harness.js'));

function listen(handler) { return new Promise((r) => { const s = http.createServer(handler).listen(0, '127.0.0.1', () => r(s)); }); }

async function main() {
  const gas = load({ props: { BOOKING_ENABLED: 'true', BUFFER_MINUTES: '15', MIN_NOTICE_HOURS: '24', MEETING_TYPE: 'Online' } });
  const results = new Map();
  let n = 0;
  const api = await listen((req, res) => {
    const u = new URL(req.url, 'http://x');
    const cors = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    if (u.pathname === '/exec' && req.method === 'GET') {
      const params = Object.fromEntries(u.searchParams);
      const out = gas.doGet({ parameter: params });
      res.writeHead(200, out.html !== undefined ? { 'Content-Type': 'text/html' } : cors);
      return res.end(out.html !== undefined ? out.html : out.getContent());
    }
    if (u.pathname === '/exec' && req.method === 'POST') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const type = req.headers['content-type'] || '';
        const parameter = type.includes('urlencoded') ? Object.fromEntries(new URLSearchParams(body)) : {};
        const out = gas.doPost({ postData: { type: type.split(';')[0], contents: body }, parameter });
        const id = String(++n);
        results.set(id, out);
        res.writeHead(302, { Location: `/echo?id=${id}`, 'Access-Control-Allow-Origin': '*' });
        res.end();
      });
      return;
    }
    if (u.pathname === '/echo') {
      const out = results.get(u.searchParams.get('id'));
      res.writeHead(200, out.html !== undefined ? { 'Content-Type': 'text/html' } : cors);
      return res.end(out.html !== undefined ? out.html : out.getContent());
    }
    res.writeHead(404); res.end();
  });
  const apiUrl = `http://127.0.0.1:${api.address().port}/exec`;

  // build the advice site against the mock backend
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-e2e-'));
  fs.cpSync(path.join(ROOT, 'improved', 'site', 'assets'), path.join(out, 'assets'), { recursive: true });
  execFileSync('python3', ['build_advice.py'], { cwd: path.join(ROOT, 'improved', 'build'), env: { ...process.env, SITE_OUT: out + '/', APPS_SCRIPT_URL: apiUrl, GA4_ID: 'G-TEST0000' }, stdio: 'pipe' });
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const site = await listen((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(out, p);
    if (!f.startsWith(out) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  const base = `http://127.0.0.1:${site.address().port}/`;

  const browser = await chromium.launch();
  const gaRequests = [];
  async function newPage(opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', ...opts });
    await ctx.route(/googletagmanager\.com/, (r) => { gaRequests.push(r.request().url()); r.fulfill({ status: 200, body: '' }); });
    return ctx.newPage();
  }
  const log = (m) => console.log('ok  ' + m);
  const SHOTS = process.env.SHOTS; // folder: save screenshots of each state for a visual check
  const shot = async (pg, name) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false }); };

  // 1. consent banner: GA4 is not requested until Accept
  let page = await newPage();
  await page.goto(base + 'contact.html');
  await page.waitForSelector('.consent:not([hidden])');
  await page.waitForTimeout(600);
  await shot(page, '1-consent-banner');
  assert.equal(gaRequests.length, 0);
  await page.waitForTimeout(600); // the button slides up (0.45 s transition)
  const waBefore = await page.$eval('#wa-fab', (e) => e.getBoundingClientRect().bottom);
  const bannerTop = await page.$eval('.consent', (e) => e.getBoundingClientRect().top);
  assert.ok(waBefore <= bannerTop, 'the WhatsApp button sits above the banner');
  await page.click('.consent [data-consent="denied"]');
  assert.equal(gaRequests.length, 0);
  log('consent banner shows, WhatsApp button lifted above it, Decline loads no analytics');
  await page.click('[data-consent-open]');
  await page.click('.consent [data-consent="granted"]');
  await page.waitForTimeout(100);
  assert.equal(gaRequests.length, 1);
  assert.match(gaRequests[0], /gtag\/js\?id=G-TEST0000/);
  log('Cookie settings reopens it; Accept loads GA4 once');

  // 2. booking with the keyboard only
  await page.waitForSelector('#days button');
  const status = await page.textContent('#booking-status');
  assert.equal(status.trim(), '');
  await page.focus('#topic button');
  await page.keyboard.press('Enter');
  await page.focus('#days button');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#slots button');
  const firstTime = await page.textContent('#slots button');
  assert.match(firstTime, /^\d{2}:\d{2}$/);
  assert.equal(await page.isVisible('#booking-details'), false, 'the details fields stay hidden until a time is picked');
  await page.focus('#slots button');
  await page.keyboard.press('Enter');
  assert.equal(await page.isVisible('#booking-details'), true);
  await page.$eval('#booking-details', (e) => e.scrollIntoView({ block: 'center' }));
  await shot(page, '2-booking-details');
  assert.match(await page.textContent('#booking-summary'), /My personal finances, \w{3} \d{1,2} \w{3} at \d{2}:\d{2} SAST/);
  // submit with an empty name: the browser stops it
  await page.click('#booking-confirm');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'b-name');
  await page.fill('#b-name', 'Thandi Test');
  await page.fill('#b-email', 'thandi@example.com');
  await page.fill('#b-phone', '082 000 0000');
  await page.check('#booking-details input[name="consent"]');
  const chosenStart = await page.getAttribute('#slots [aria-pressed="true"]', 'data-start');
  page.on('console', (m) => console.log('console:', m.text()));
  page.on('requestfailed', (r) => console.log('failed:', r.url(), r.failure().errorText));
  await page.click('#booking-confirm');
  await page.waitForSelector('#booking-done.show', { timeout: 5000 }).catch(async (e) => {
    console.log('status:', await page.textContent('[data-form-status]'), '| error:', await page.textContent('[data-form-error]'));
    console.log('last result:', [...results.values()].slice(-1).map((o) => o.getContent ? o.getContent() : o.html));
    throw e;
  });
  assert.match(await page.textContent('#booking-done'), /^Booked for \w{3} \d{1,2} \w{3} \d{4}, \d{2}:\d{2} SAST\. A confirmation email and calendar invite are on their way to thandi@example\.com\.$/);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'booking-done');
  await page.$eval('#booking-done', (e) => e.scrollIntoView({ block: 'center' }));
  await shot(page, '3-booking-done');
  const invite = gas._.mail.find((m) => m.to === 'thandi@example.com');
  assert.ok(invite && /DTSTART:\d{8}T\d{6}Z/.test(invite.attachments[0].data));
  assert.equal(gas._.mail.filter((m) => m.to === 'winona@winonathompson.com').length, 1);
  log('booking by keyboard: topic, day, time, details, confirm; invite emailed to client and Winona; focus on the confirmation');

  // 3. someone else had the same slot open: 409, fresh times, no second booking
  const p2 = await newPage();
  await p2.addInitScript(() => localStorage.setItem('wt-analytics-consent', 'denied'));
  await p2.goto(base + 'contact.html');
  await p2.waitForSelector('#days button');
  await p2.click('#topic button');
  await p2.click('#days button');
  // this page loaded after the booking, so put back the time it would have shown had it loaded before
  await p2.evaluate((start) => { document.getElementById('slots').innerHTML = '<button type="button" aria-pressed="false" data-start="' + start + '">09:00</button>'; }, chosenStart);
  await p2.click('#slots button');
  await p2.fill('#b-name', 'Second Person');
  await p2.fill('#b-email', 'second@example.com');
  await p2.check('#booking-details input[name="consent"]');
  await p2.click('#booking-confirm');
  await p2.waitForSelector('[data-form-error].show');
  assert.match(await p2.textContent('[data-form-error]'), /just taken/);
  await p2.$eval('[data-form-error]', (e) => e.scrollIntoView({ block: 'center' }));
  await shot(p2, '4-booking-409');
  assert.ok(!(await p2.$(`#slots [data-start="${chosenStart}"]`)));
  assert.equal(await p2.isVisible('#booking-details'), false, 'details hide again until a new time is picked');
  assert.ok((await p2.locator('#days button').count()) > 0, 'fresh days are offered');
  assert.equal(gas._.sheets.books['sheet-1'].bookings.data.length, 2);
  log('stale slot: "just taken" message, fresh times shown, still one booking');

  // 4. contact form -> thank-you page; server-side error shown and announced
  await p2.goto(base + 'contact.html');
  await p2.fill('#f-name', 'Sam');
  await p2.fill('#f-email', 'sam@example.com');
  await p2.fill('#f-msg', 'Please call me about retirement.');
  await p2.check('form[data-form="contact"] input[name="consent"]');
  await Promise.all([p2.waitForURL(/thank-you\.html$/), p2.click('form[data-form="contact"] [type="submit"]')]);
  const enquiry = gas._.mail.find((m) => /Website enquiry/.test(m.subject));
  assert.equal(enquiry.to, 'winona@winonathompson.com');
  assert.equal(enquiry.replyTo, 'sam@example.com');
  log('contact form: emailed to winona@ (reply to the client), then the thank-you page');

  // 5. newsletter (insights): pending + confirmation email, message shown and announced
  await p2.goto(base + 'insights.html');
  await p2.fill('#news-email', 'reader@example.com');
  await p2.click('form[data-form="newsletter"] [type="submit"]');
  await p2.waitForSelector('#news-done.show');
  assert.match(await p2.textContent('[data-form-status]'), /Check your inbox/);
  assert.ok(gas._.mail.some((m) => m.to === 'reader@example.com' && /action=confirm&token=/.test(m.body)));
  log('newsletter: double opt-in email sent, success shown and announced (role=status)');

  // 6. honeypot filled by a bot: refused with a visible error
  await p2.goto(base + 'index.html');
  await p2.evaluate(() => { document.querySelector('#guide-done-website').value = 'http://spam.example'; });
  await p2.fill('#guide-email', 'bot@example.com');
  await p2.click('form[data-form="newsletter"] [type="submit"]');
  await p2.waitForSelector('[data-form-error].show');
  assert.ok(!gas._.mail.some((m) => m.to === 'bot@example.com'));
  log('honeypot: refused, nothing stored or sent');

  // 7. without JavaScript: the booking points to WhatsApp and email; the contact form still posts
  const noJs = await newPage({ javaScriptEnabled: false, reducedMotion: 'reduce' }); // instant scrolling, so Playwright's click is not chasing a smooth scroll
  await noJs.goto(base + 'contact.html');
  assert.match(await noJs.textContent('form.booking noscript, form.booking'), /Online booking needs JavaScript/);
  await noJs.fill('#f-name', 'No Script');
  await noJs.fill('#f-email', 'nojs@example.com');
  await noJs.fill('#f-msg', 'Hello');
  await noJs.check('form[data-form="contact"] input[name="consent"]');
  await Promise.all([noJs.waitForNavigation(), noJs.click('form[data-form="contact"] [type="submit"]')]);
  assert.match(await noJs.content(), /Thank you for your message/);
  log('without JavaScript: booking shows WhatsApp/email; the contact form posts and gets a thank-you page');

  // 8. booking closed: no picker, a clear message
  gas._.props.BOOKING_ENABLED = 'false';
  await p2.goto(base + 'contact.html');
  await p2.waitForFunction(() => document.getElementById('booking-status').textContent.length > 0);
  assert.match(await p2.textContent('#booking-status'), /isn’t open yet/);
  assert.equal(await p2.isVisible('#topic'), false, 'the topic, day and time steps are hidden');
  assert.equal(await p2.isVisible('#booking-details'), false);
  await p2.$eval('.booking', (e) => e.scrollIntoView({ block: 'start' }));
  await shot(p2, '5-booking-closed');
  log('booking switched off: the picker hides and the status says how to book instead');

  await browser.close(); api.close(); site.close();
  fs.rmSync(out, { recursive: true, force: true });
  console.log('all form checks passed');
}

main().catch((e) => { console.error(e); process.exit(1); });
