#!/usr/bin/env node
/* Loads every page of the production build through Apache (as https://winonathompson.com, mapped to this
   machine) with the real headers, accepts analytics cookies, and fails on any Content-Security-Policy
   violation or JavaScript error. Run after tools/qa/test-htaccess.sh's Apache set-up.
   node tools/qa/csp-check.js /var/www/advice */
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const dir = process.argv[2] || '/var/www/advice';
  const pages = fs.readdirSync(dir).filter((f) => f.endsWith('.html'));
  // no proxy: talk straight to the local Apache (an outbound proxy would fetch the real live site instead)
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
  const browser = await chromium.launch({ env, args: ['--host-resolver-rules=MAP winonathompson.com 127.0.0.1', '--no-proxy-server'] });
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('wt-analytics-consent', 'granted'); } catch (e) {}
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
  });
  let bad = 0;
  for (const p of pages) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('js: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|Refused/.test(m.text())) errors.push('console: ' + m.text()); });
    const res = await page.goto('https://winonathompson.com/' + p, { waitUntil: 'load' });
    if (!(await res.allHeaders())['content-security-policy']) errors.push('no CSP header: not served by the local Apache?');
    await page.waitForTimeout(400);
    const csp = await page.evaluate(() => window.__csp);
    const fontsOk = await page.evaluate(() => Array.from(document.fonts).filter((f) => f.status === 'loaded').length);
    const all = errors.concat(csp.map((c) => 'csp: ' + c));
    if (all.length) { bad++; console.log('FAIL', p, all); } else console.log('ok  ', p, `(${fontsOk} font files loaded)`);
    await page.close();
  }
  await browser.close();
  console.log(bad ? `${bad} pages with problems` : `all ${pages.length} pages: no CSP violations, no JS errors`);
  process.exit(bad ? 1 : 0);
})();
