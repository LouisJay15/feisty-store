# Claude Code build brief: Winona Thompson + Feisty™

Version 4, 28 Nov 2026 (SAST), for Louis Nienaber. It replaces version 3. All 20 decisions and the 5 follow-up questions (O2, O5, O6, O7, O8) are answered; see section 15. **The build is mobile first (section 16).** New in v4: Webway findings (section 5), the 1:1 redirect map with 2 new pages, and the floating WhatsApp widget with both numbers (section 17).

Sources:
- The review Page and PDF, in `/workspace/reviews/shopify-2026-11-27/`.
- The prototype zip (inlined build, 22 pages).
- A crawl of the live winonathompson.com on 27 Nov 2026: the 5 policies, the home, about, contact, feisty, services and financial-planning pages, `products.json`, the sitemaps and DNS.

> **Rules for Claude Code**
> - Do not invent facts: no FSP numbers, addresses, delivery times, prices, testimonials or legal wording.
> - Anything unknown stays a visible `TODO(owner)` and is listed in `TODO.md`.
> - Keep the prototype's design, copy and page flow. This is a port and a hardening job, not a redesign.
> - **Never write a password, 2FA code, API secret or private calendar URL into the repo, a commit, an issue or this brief.** The repo is public (section 12).
> - Send nothing, submit nothing to Google or Meta, and change no DNS. Louis does those steps by hand.

---

## 1. Project overview

| | |
|---|---|
| Client | Winona Thompson, financial adviser and owner of the Feisty™ brand. |
| Legal seller (from the live Terms, Schedule) | **WINONA THOMPSON DOT COM (PTY) LIMITED**, reg. 2026/741301/07, VAT number N/A, director Winona Thompson, 63 Willson Street, Fairland, 2030, tel 0832002648, info@winonathompson.com. *Louis is still confirming these with Winona. See conflict C3 for the address.* |
| Site 1 | **Winona Thompson (advice)**: 15 static pages for lead generation, built by the Python generator. Hosted on **Webway** at `winonathompson.com`. |
| Site 2 | **Feisty™ shop**: Shopify at **`shop.winonathompson.com`**, styled as close as possible to the prototype's `/feisty/` pages. |
| Launch | **Both sites go live at the same time** (Q19). |
| Priority order | UX (keep the design, plus the 2 reactbits effects), then speed, security, SEO, AIEO, integrations, and everything else. |

### Today (live, crawled 27 Nov 2026)
- The whole site is one Shopify store: theme **Fabric 4.1.4** (theme store id 3622).
- DNS is at Xneelo (`ns1/ns2.dns-h.com`, `ns1/ns2.host-h.net`):
  - Apex A record `23.227.38.65` (Shopify).
  - `www` is a CNAME to `shops.myshopify.com`.
  - MX `mail.winonathompson.com` (129.232.137.11).
  - SPF `v=spf1 mx a include:spf.host-h.net ?all`.
  - **No DMARC record.**
  - One existing `google-site-verification` TXT record.
- Tracking on the live home page:
  - GA4 `G-MR5VXF5TX4`.
  - 3 GTM containers: `GTM-525QR6BX`, `GTM-MVFB99KB`, `GTM-W2K52TSP`.
  - Who owns these is unknown.
- Payment gateway: **Payfast** (Terms: "Payment Gateway… currently Payfast"; refunds "via Payfast").
- WhatsApp widget (seedgrow app), hours 08:00–17:30:
  - "Winona Thompson", **Financial Advice**: +27 83 200 2648.
  - "FEISTY™ Products", **Support**: +27 83 740 6232.
- Forms: the Shopify contact form and a "Subscribe for updates" customer form. "Book a Consultation" links to `/pages/contact`; there is no booking tool.

### Live products (`products.json`, vendor "Winona", tag "boxes", 1,990 g each)
| Live title | Handle | Price | Compare-at | Options | Variants |
|---|---|---|---|---|---|
| Feisty™ Edition (12+ Items) | `feisty-standard-box` | R699 | **R550** (lower than the price: conflict C5) | Feisty™ Colour (6) × Gifts Colours (3) | 18 |
| Feisty™ Cam Edition (17+ Items) | `feisty™-cam-box` (™ in the URL) | R1,299 | R1,650 | Gifts Colours (3) | 3 |
| Feisty™ **Boojee** Edition (25+ Items) | `feisty-boojee-box` | R1,999 | R2,499 | Colour (6) × Gifts Colours (3) | 18 |

"Gifts Colours" values: Feisty™ Colour Only / Colour + White / Colour + Black. What each adds is still unconfirmed (TODO Winona).

---

## 2. Access and security (Shopify 2FA)

- The Shopify owner login is winona@winonathompson.com. The credentials are held by Louis privately. Winona has asked for the password to be changed. 2FA is on her device and blocks access.
- **Workaround: do not use or share the owner login.** Winona does this once, on her own device:
  1. She changes her owner password herself and keeps 2FA on.
  2. Under *Settings → Users*, she adds **Louis** and **Otto** as staff, each with their own email and their own 2FA. Alternatively, Louis sends a **collaborator request** from a Shopify Partner account and Winona approves it. Collaborator accounts do not use up the plan's staff seats; check the current seat limit in her admin.
  3. Give these permissions: Products, Orders, Online Store (themes, pages, navigation, preferences), Settings (domains, policies, shipping, checkout, apps and channels). Leave "Store owner transfer" and billing with Winona.
  4. Each person logs in with their own account. Nobody logs in as the owner.
- Theme work happens locally with `shopify theme dev` and `shopify theme push --unpublished`, using a staff or collaborator login. Publishing is a manual step in the admin.
- If Winona can't do step 2 herself, Louis walks her through it on a call. The 2FA code never leaves her phone.

---

## 3. Measured results (round 3, prototype with real CSS, JS and images)

Method: Lighthouse 13.6 in headless Chrome against a local Python static server (no gzip, no CDN), mobile (default throttling) and desktop presets. 11 pages, 22 runs per build.
- "Prototype" = the inlined zip: CSS, JS and base64 images embedded in each HTML file.
- "Improved" = `feisty-improved-2026-11-27.zip` v3: CSS, JS and images as separate files, plus the round-3 fixes.

| Page | Mobile perf | Mobile LCP (s) | Mobile a11y | Desktop perf | Page weight (KB) |
|---|---|---|---|---|---|
| Feisty home | 62 → **94** | 6.9 → **3.0** | 91 → **100** | 93 → **100** | 960 → **533** |
| Kit: Feisty | 60 → **91** | 7.5 → **3.4** | 93 → **100** | 92 → **100** | 1055 → **467** |
| Kit: Cam | 63 → **92** | 6.7 → **3.3** | 93 → **100** | 94 → **100** | 878 → **459** |
| Kit: Boujee | 59 → **89** | 7.8 → **3.8** | 93 → **100** | 91 → **100** | 1117 → **530** |
| What's inside | 71 → **95** | 5.1 → **2.8** | 89 → **100** | 97 → **100** | 599 → **348** |
| Safety tips | 66 → **96** | 5.9 → **2.6** | 91 → **98** | 96 → **100** | 742 → **144** |
| Our story | 68 → **97** | 5.6 → **2.6** | 92 → **100** | 96 → **100** | 689 → **210** |
| Advice home | 82 → **95** | 4.1 → **2.8** | 94 → **100** | 99 → **100** | 401 → **258** |
| About | 88 → **97** | 3.5 → **2.6** | 98 → **100** | 99 → **100** | 278 → **236** |
| Contact | 94 → **97** | 2.9 → **2.6** | 98 → **100** | 99 → **100** | 169 → **157** |
| Financial planning | 92 → **96** | 3.2 → **2.7** | 98 → **100** | 100 → **100** | 199 → **188** |

Both builds: best practices 100, SEO 100, TBT 0 ms, CLS ≤ 0.033 on all pages, `target-size` 0 failures.
- Mobile accessibility failures before: `aria-hidden-focus` on all 7 Feisty pages (cart drawer), `link-in-text-block` on 7, `heading-order` on 6, `color-contrast` on 1, `aria-prohibited-attr` on 1.
- After: only one `heading-order` remains (Safety tips: `h3` tips directly under the `h1`; low).
- Still render-blocking: `site.css` and Google Fonts (F10: self-host the fonts). Local server without gzip, so real-host numbers will be better again.


**Weights:**
- CSS: `site.css` is 37.4 KB (8.2 KB gzipped).
- JS: `motion.js` is 12.1 KB (4.0 KB gzipped) and `feisty-bits.js` is 3.5 KB.
- Fonts: 3 Google Fonts files, about 90 KB.
- Images: 15 JPGs totalling 991 KB and 5 SVG marks of 7 KB each (3.2 KB gzipped).
- Converting the JPGs to WebP (q80) would bring them to 748 KB. At 480 px wide they would be 361 KB, a 64% saving. Shopify's `image_url` does this automatically, so build the static site with `<picture>` + WebP + `srcset`.
- Every inlined page repeated the CSS, JS and base64 images, so nothing was cached between pages. The kit pages were 0.84–1.09 MB of HTML each.

**`motion.js` review:**
- Reduced motion is respected: reveals, parallax, logo draw, gallery swap and marquee are all off.
- Scroll is rAF-throttled and passive.
- Before the fix, the cart drawer was `aria-hidden` but focusable. Keyboard test on the prototype:
  - 3 tab stops landed inside the closed drawer.
  - Focus stayed on the page when the drawer opened.
  - 15 of 15 Tabs escaped the open drawer.
  - Focus was lost on close.
- **Fixed** in the improved zip:
  - The drawer has `inert` while closed and `role="dialog"`/`aria-modal`.
  - Focus moves to Close on open and is trapped inside.
  - Esc closes it and focus returns to the opener.
  - Re-tested: 0 stray tab stops, focus in on open, 0 escapes, focus back on the opener.
- The cart renders `sessionStorage` values with `innerHTML`. This is prototype-only and replaced by the Shopify cart, but don't port it.

**Contrast:**
- 1 failure on the advice home: `.ph` placeholder text was 4.25:1 against the needed 4.5:1. Fixed (opacity 1 on the advice site).
- Feisty footer: the link inside the sentence was 1.42:1 against the surrounding text, with no underline. Fixed with an underline.

**Tap targets:** 0 `target-size` failures on all 11 pages, mobile and desktop.

**Other fixes in v3:**
- The footer `h4` is now `h2.footer-h` with the same look (heading order).
- All 112 images have their intrinsic `width`/`height`, plus `img{height:auto}`.
- Split phone numbers (section 4, Q8).

**Visual check:** with reduced-motion screenshots at 390 px, prototype and improved are pixel-identical apart from the phone-number text and the darker placeholder text.

---

## 4. Decisions (answered by Louis, 27 Nov 2026)

1. **Feisty domain.** Keep Shopify for now. The shop moves to **`shop.winonathompson.com`**.
2. **Advice-site hosting.** **Webway** hosting. Winona has prepaid R220/month for 12 months (R2,500 invoice). **Webway also takes over DNS** (Louis, 28 Nov). What Webway supports is in section 5.
   - Open: the server type (Apache/cPanel or other), which decides how 301s and headers are set. See section 5.
3. **Store owner.** Winona owns the store and has given access. 2FA blocks it. Use the staff/collaborator workaround in section 2.
4. **Legal seller.** WINONA THOMPSON DOT COM (PTY) LIMITED, as in section 1. Louis is confirming with Winona. Fix conflicts C3 and C4.
5. **Payment gateway.** **Payfast**, as live. Keep the existing Payfast setup on the store. Re-check the checkout after the domain change.
6. **Kits.** Keep all 3 kits. Follow the live Terms, Refund and Shipping policies (18+, dangerous-goods courier rules).
   - Merchant Center and Meta: the pepper spray and taser kits (Cam and Boujee) are at high risk of ad and listing disapproval. Start with the Feisty Edition only in those feeds. Add the others only if they pass review.
7. **Courier and fees.** As in the live Shipping policy:
   - South Africa only, physical addresses (no PO boxes, lockers or air).
   - Dispatch within 10 business days (at most 30, ECTA s46).
   - Licensed dangerous-goods courier, adult (18+) signature with ID.
   - Fees shown at checkout. Damage reported within 48 h to info@.
   - The courier isn't named: keep the existing Shopify shipping profile and rates as they are.
8. **Phones.** Taken from the live WhatsApp widget labels:
   - **Advice = 083 200 2648 (+27832002648).**
   - **Feisty = 083 740 6232 (+27837406232).**
   - Applied in `improved/build/common.py` (`PHONE*` and `PHONE_FEISTY*`).
   - Winona still has to confirm (conflict C1).
9. **Emails.**
   - `winona@winonathompson.com` = advice.
   - `info@winonathompson.com` = Feisty and the Information Officer.
   - Both are currently on Xneelo and **move to Webway** (Q12).
10. **Advice-site form backend.** **Google Apps Script**: a web app that emails winona@ and logs to a Sheet, with a honeypot and server-side validation.
11. **Booking tool.** Custom build on Apps Script, spec in section 6. Open: which calendar Winona uses.
12. **Email, newsletter and forms.**
    - Mailboxes move from Xneelo to Webway (section 5).
    - Newsletter and forms work the way the live site does:
      - Feisty keeps the Shopify customer (newsletter) form and the contact form on `shop.`.
      - The advice site uses the Apps Script backend from Q10 for contact and "Subscribe for updates". The list goes to a Sheet; it can be exported to Shopify customers if one list is wanted.
13. **Analytics.** **New** GA4 properties and GSC properties, owned by Louis's team. **Resolved 28 Nov (O7):** nobody can get into the old GA4 `G-MR5VXF5TX4` or the 3 GTM containers, so their history can't be recovered or moved. Leave them out of the new build entirely, and replace them with a new GA4 property (and a new GTM container if one is wanted) owned by Louis's team:
    - GA4: one property with 2 web streams, or 2 properties, Louis's choice.
    - GSC: domain property `winonathompson.com` (covers `shop.`).
    - Remove the old GA4 `G-MR5VXF5TX4` and the 3 GTM containers at launch, after Louis confirms nobody needs them.
    - Keep the existing `google-site-verification` TXT record until the new property is verified, then decide.
14. **Merchant Center and Meta shop.** Yes, through Shopify's Google & YouTube and Facebook & Instagram apps, using the live policy pages (after fixing C2, C4, C6 and C7). Louis submits; Claude Code does not.
15. **Theme.** As similar as possible to https://louisjay15.github.io/winona-website-prototype/feisty/index.html and the other `/feisty/` pages.
    - Base: duplicate the live **Fabric** theme (free, Horizon family, already installed). Add custom `feisty-*` sections that port the prototype CSS and layout.
    - Use the theme's own cart drawer, product form and swatches.
16. **reactbits effects.** Keep both:
    - Click Spark on Add to cart.
    - Scroll Velocity on the marquee.
    - `feisty-bits.js`, 3.5 KB, reduced-motion safe.
17. **Repository.** `louisjay15/winona-website-prototype`, which is **public**, has only `master`, and was last pushed 17 Nov 2026 21:29 SAST.
    - Add a branch **`site-backups`** for backups. Details in section 12.
18. **Legal pages.** Use the live policies (footer `terms-policies-popover`: Privacy, Contact information, Refund, Terms of service, Shipping). Adjust them only where they are inaccurate. Mapping and corrections in section 8.
19. **Launch.** Both sites at the same time. Cut-over plan in section 13.
20. **Big zip.** Received and tested (section 3).

---

## 5. Domains, DNS, hosting and email (Webway + Shopify)

### What Webway supports (checked 28 Nov 2026 from Webway's public pages)
| Need | Finding | Source |
|---|---|---|
| Server and panel | Webway runs **two kinds of server**, depending on the product bought: **cPanel (Apache)** or **DirectAdmin (OpenLiteSpeed)**. The order page shows a "Panel: DirectAdmin / change" option, and the plan page lists "LiteSpeed with LSCache". **We don't yet know which panel Winona's prepaid package uses.** Check the product name in portal.webway.host under Services → My Services. | webway.co.za/website-hosting; help.webway.host/a/cpanel-or-directadmin |
| `.htaccess` redirects | **Supported on both.** "cPanel's Apache and DirectAdmin's OpenLiteSpeed both read .htaccess rewrite rules." | help.webway.host/a/force-https |
| Security and cache headers | Not documented by Webway. On **cPanel/Apache**, `Header` and `mod_deflate` lines in `.htaccess` work as normal. On **DirectAdmin/OpenLiteSpeed**, `.htaccess` only honours rewrite rules (an OpenLiteSpeed limitation), so the `Header` lines are ignored. **Unconfirmed for Webway: test with `curl -I` on the temporary URL.** | (OpenLiteSpeed behaviour; not on Webway's pages) |
| SSL | Free and automatic once DNS points to Webway: AutoSSL on cPanel, Let's Encrypt on DirectAdmin. Both the apex and `www` must resolve to Webway. CAA records, if any, must allow letsencrypt.org. Force HTTPS only once the padlock works. | help.webway.host/a/website-not-secure; /a/force-https |
| DNS hosting | Nameservers are **`dns1.webway.host`** and **`dns2.webway.host`**. Records are edited in the cPanel Zone Editor or DirectAdmin DNS Management, which only works once the nameservers are Webway's. Changing nameservers moves no files or mail, so every record needed (MX, SPF, DKIM, verification TXT, the `shop` CNAME) must exist at Webway first. | help.webway.host/a/point-domain-to-webway; /a/edit-dns-records |
| Registrar | winonathompson.com is registered through **Tucows Domains Inc.** (registration 2 Jul 2026 12:21 SAST, expires 2 Jul 2028), with Xneelo nameservers. The nameserver change is made where the domain is managed (Xneelo's panel, or after a transfer to Webway). "Webway cannot change nameservers held at another registrar." | RDAP lookup 28 Nov 2026; /a/point-domain-to-webway |
| Email | Unlimited mailboxes. Server `mail.winonathompson.com`: IMAP 993, POP3 995, SMTP 465/587. Webmail at `/webmail`. Advanced spam filtering. SPF, DKIM and DMARC are set up per Webway's guide. **Move the mail before switching nameservers.** | webway.co.za/website-hosting; help.webway.host/a/email-server-settings; /a/first-steps-checklist |
| Free migration | "Can Webway move it for me? Yes, at no charge, for hosting and reseller accounts," via a support ticket with the old host's details. This is the simplest route for the Xneelo mailboxes. | help.webway.host/a/move-to-webway |
| Other | Daily backups, malware scanning, Python and NodeJS, 5 websites per package, status page at status.webway.host. | webway.co.za/website-hosting; /a/first-steps-checklist |

**Fallback if the package turns out to be DirectAdmin/OpenLiteSpeed and the headers don't apply:**
1. Ask Webway support to switch the package to cPanel, or to add the headers in the server or vhost config.
2. Or put **Cloudflare (Free) in front**, following Webway's own guide (help.webway.host/a/cloudflare-with-webway):
   - Set the headers with a Response Header Transform Rule.
   - SSL mode "Full".
   - Set `mail` and the panel records to "DNS only".
   - DNS then lives at Cloudflare, not Webway.
3. In the meantime, a `<meta http-equiv="Content-Security-Policy">` covers CSP. It can't cover HSTS or `frame-ancestors`.

Redirects need no fallback, because rewrite rules work on both panels. If `.htaccess` ever failed completely, the last resort is a stub page per old URL with `<link rel="canonical">` plus `<meta http-equiv="refresh" content="0;url=…">`. Google treats an instant meta refresh like a permanent redirect, but a real 301 is better.

### Target
| Host | Points to | Serves |
|---|---|---|
| `winonathompson.com`, `www` | Webway web host (A records) | Advice site (static HTML from `improved/build`) |
| `shop.winonathompson.com` | CNAME `shops.myshopify.com` (added in the Webway zone) | Feisty Shopify store (primary domain) |
| MX, SPF, DKIM, DMARC | Webway mail | winona@ and info@ |

### Steps (Louis does them by hand; Claude Code prepares the files)
1. In Webway, add winonathompson.com to the hosting and upload the advice site plus `deploy/webway/.htaccess`. Test on Webway's temporary URL.
2. **Build the Webway DNS zone before changing nameservers:**
   - A records for the apex and `www`.
   - `shop` CNAME `shops.myshopify.com`.
   - MX `mail.winonathompson.com`.
   - SPF (Webway's include, ending `~all`), DKIM from the panel, DMARC `v=DMARC1; p=none; rua=mailto:info@winonathompson.com`.
   - The new Google Search Console TXT record. The old `google-site-verification` record can be dropped (O7).
3. Email: create winona@ and info@ on Webway. Ask Webway to migrate the Xneelo mail (free), or IMAP-sync it yourself.
4. In Shopify, add `shop.winonathompson.com` and make it the primary domain at cut-over. Re-test a Payfast payment.
5. Lower the TTLs, then change the nameservers to `dns1.webway.host` and `dns2.webway.host`. Keep Xneelo active for at least a week.

### 301 redirects: every live URL 1:1 (resolved O5, "everything replicated and replaced")
Done in `improved/deploy/webway/.htaccess`. All 24 test URLs map to the right place in a simulation. Two pages were missing equivalents, so I built them: **`services.html`** (all 6 services, for `/pages/services`) and **`thank-you.html`** (the live text, for `/pages/thank-you`, which is also the contact form's success page).

| Old URL on winonathompson.com | New URL |
|---|---|
| `/` | `/` (advice home) |
| `/pages/about` | `/about.html` |
| `/pages/contact` | `/contact.html` |
| `/pages/services` | **`/services.html` (new)** |
| `/pages/financial-planning` | `/financial-planning.html` |
| `/pages/wealth-investment-management` | `/investments.html` |
| `/pages/protection-risk-management` | `/protection.html` |
| `/pages/legacy-estate-planning` | `/estate-planning.html` |
| `/pages/business-assurance-solutions` | `/business-assurance.html` |
| `/pages/employee-benefit-solutions` | `/employee-benefits.html` |
| `/pages/thank-you` | **`/thank-you.html` (new)** |
| `/blogs/news`, `/blogs/news-1` (empty duplicate blog) | `/insights.html` |
| `/blogs/news/five-financial-planning-mistakes-to-avoid` | `/article-planning-mistakes.html` |
| `/blogs/news/six-financial-mistakes-to-avoid-in-retirement` | `/article-retirement-mistakes.html` |
| `/pages/feisty` | `https://shop.winonathompson.com/` (the Feisty home) |
| `/collections/frontpage`, `/collections/feisty-boxes`, `/collections/all` | the same path on `shop.` (the collections stay in the store) |
| `/products/feisty-standard-box` | `https://shop.winonathompson.com/products/feisty-edition` |
| `/products/feisty%E2%84%A2-cam-box` | `https://shop.winonathompson.com/products/feisty-cam-edition` |
| `/products/feisty-boojee-box` | `https://shop.winonathompson.com/products/feisty-boojee-edition`* |
| `/policies/*` | the same path on `shop.` |
| `/cart`, `/checkout*`, `/account*`, `/orders*`, `/search` | the same path on `shop.` |

\* The spelling waits on Winona (C6). The kit photo itself reads "Boojee - Edition". In Shopify, rename the handles with "Create a URL redirect" ticked, so the old handles also redirect on `shop.`.

### Security headers (in the same `.htaccess`, applied on Apache)
- HSTS 1 year.
- `nosniff`.
- `strict-origin-when-cross-origin`.
- `X-Frame-Options DENY`.
- `Permissions-Policy`.
- A CSP allowing self, Apps Script (`script.google.com`, `script.googleusercontent.com`), GA4/GTM and Google Fonts. Tighten it once fonts are self-hosted.
- Cache: 1 year with `immutable` for assets, 5 minutes for HTML.
- Gzip.

## 6. Booking tool spec (advice site, `contact.html`)

**Goal:** a client picks a topic, a day and a time from Winona's *real* availability. Both Winona and the client get a calendar invite (`.ics`). The same slot can't be booked twice.

**Calendar source (open, O1).** Which one does Winona use?
- **Google Calendar (preferred):** use the Calendar Advanced Service `Calendar.Freebusy.query` on her calendar.
  - She shares free/busy (or "make changes") with the Google account that owns the script.
  - Then the script can also create the event directly.
- **Outlook/Microsoft 365 or iCloud:** use her **secret ICS feed URL**, read with `UrlFetchApp`, cached for 5 minutes.
  - Parse VEVENT `DTSTART`/`DTEND`/`RRULE`/`EXDATE` with a small parser, and treat `TRANSP:TRANSPARENT` as free.
  - Store the URL in **Script Properties only, never in the repo** (it exposes her calendar).
  - Limitation: the feed can lag by minutes to hours, which is why a re-check is needed (below).

**Architecture:**
- One Apps Script project (`/booking-appscript/` in the repo, managed with `clasp`), deployed as a web app.
- Execute as the owner account; access: Anyone.
- It shares the Sheet with the Q10 contact form (separate tabs: `bookings`, `contacts`, `newsletter`).
- Endpoints:
  - `GET ?action=slots&from=YYYY-MM-DD&days=14` returns `{ tz:"Africa/Johannesburg", slots:[{start,end}] }`. Slots are generated from config, minus busy blocks, minus existing bookings.
  - `POST` (`Content-Type: text/plain`, to avoid a CORS preflight) with `{topic, start, name, email, phone, message, consent, hp}`.
- Config (Script Properties; every value is a **TODO(Winona)** until she confirms):
  - Working days and hours.
  - Slot length (e.g. 60 min).
  - Buffer between meetings.
  - Minimum notice (e.g. 24 h).
  - Booking horizon (e.g. 4 weeks).
  - Meeting type and location (online link, phone or office).
  - Topics: the prototype's topic list.
  - Public holidays.

**POST flow:**
1. Validate the input.
   - If the honeypot field `hp` is filled, reject.
   - Rate limit with `CacheService` per email and IP-hash.
   - Require the POPIA consent checkbox.
2. `LockService.getScriptLock().waitLock(20000)`.
3. **Re-check free/busy** for that exact slot, plus the Sheet bookings. If it is taken, return 409 with fresh slots.
4. Append the booking row (UTC and SAST times, `status=confirmed`, booking id).
5. If Google Calendar: `CalendarApp.getCalendarById(id).createEvent(...)` with the client as a guest. This blocks the slot on her calendar.
6. Build an RFC 5545 `.ics` with `METHOD:REQUEST`:
   - `UID=<bookingId>@winonathompson.com`
   - `DTSTAMP`
   - `DTSTART`/`DTEND` in UTC (`Z`)
   - `SUMMARY="Consultation with Winona Thompson: <topic>"`
   - `ORGANIZER:mailto:winona@winonathompson.com`
   - `ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE:mailto:<client>`
   - `LOCATION`
   - `DESCRIPTION` (includes a reschedule/cancel note)
   - `VALARM` 1 h before
   - CRLF line endings, lines folded at 75 octets, text escaped.
7. Email the `.ics` as an attachment (`text/calendar; method=REQUEST`), with a plain-text summary in SAST:
   - **to winona@winonathompson.com**
   - **to the client**
   - Use `MailApp`, `replyTo: winona@winonathompson.com` and `name: "Winona Thompson"`.
   - **Resolved O2:** the script is owned by and deployed from **louisjjnienaber@gmail.com** for now. Invites and confirmations go out from that Gmail address with `replyTo: winona@winonathompson.com` and `name: "Winona Thompson"`. Limits: about 100 recipients a day on a consumer Gmail account, which is ample. To hand over later, make a copy under another account and redeploy; the web app URL changes, so update the site config. If Winona uses Google Calendar, she shares her free/busy (or "make changes") with louisjjnienaber@gmail.com.
8. Return `{ok:true, bookingId}`. The page shows the existing `#booking-done` state.

**Front end:**
- Reuse the prototype widget (`#topic`, `#days`, `#slots`, `#booking-summary`, `#booking-confirm`).
- Replace the generated "next 5 weekdays" in `motion.js` with data from `?action=slots`.
- Show times in SAST with `Intl.DateTimeFormat('en-ZA', {timeZone:'Africa/Johannesburg'})`.
- Loading, empty ("no times this week") and error states, all announced with `aria-live`.
- Keyboard and screen-reader friendly; tap targets of 44 px or more.
- Without JS: link to WhatsApp and email.

**Cancellations and reschedules:**
- v1: the email says "reply to reschedule", and Winona handles it by hand.
- v2 (optional): a signed link (`HMAC(bookingId)`) that sends `METHOD:CANCEL` with the same UID and `SEQUENCE+1`.

**POPIA:**
- Collect the minimum (name, email, phone, topic, message).
- Link the privacy notice.
- Retention as in the privacy policy (5 years). This may be too long for unconverted leads, so **ask Winona** (O9).
- Sheet access only for Winona and Louis's team.

**Acceptance criteria:**
- With a busy event at 10:00–11:00 in the calendar, no slot overlapping 10:00–11:00 is offered.
- Two simultaneous POSTs for the same slot produce 1 booking and 1 × 409.
- Winona and the client both receive an invite that opens as an event in Gmail, Outlook and Apple Calendar, at the right SAST time.
- The honeypot blocks bots. Missing consent returns 400.
- Nothing secret (ICS URL, IDs that grant access) is in the repo.

---

## 7. Forms and newsletter

| Form | Site | Backend |
|---|---|---|
| Contact | advice | Apps Script (Q10): emails winona@, logs `contacts` |
| Subscribe for updates / checklist | advice | Apps Script: logs `newsletter`, double opt-in email (POPIA s69 direct marketing) |
| Booking | advice | Apps Script, section 6 |
| Contact | shop | Shopify `{% form 'contact' %}` (emails the store's sender address, info@) |
| Safety tips by email | shop | Shopify `{% form 'customer' %}` with the `newsletter` tag, Shopify Email |

All forms need:
- A honeypot.
- Labels.
- An error and success state with `role="status"`.
- A consent line linking the privacy policy.
- No `data-demo` in production.

---

## 8. Legal pages: mapping and corrections

The live policies stay the base text (Q18). Change them **only** where they are wrong.

| Live policy | Goes to | Corrections needed |
|---|---|---|
| Terms of service (2,594 words, incl. the Supplier Information Schedule) | Shopify Terms on `shop.`; linked from the advice footer | (a) Change "www.winonathompson.com" to `shop.winonathompson.com` where it means the shop (6 mentions). (b) Clause 5.2 says "prices… exclude VAT", but the Schedule says VAT number N/A. If not VAT-registered, use "VAT is not charged; the seller is not VAT-registered" (confirm with Winona). (c) The Terms incorporate a "Product Disclaimer" (Warning, Disclaimer, Limitation of Liability and Indemnity), but **no such page is published**. Publish it (Winona to supply or approve) and link it from the Terms, the kit pages and checkout. (d) Address as confirmed for C3. |
| Refund policy (880 words) | Shopify Refund policy | **Delete the first line:** "Here is the Returns and Refunds Policy with all citation brackets removed, ready to copy and paste into Shopify:". Update the domain mentions. |
| Shipping policy (355 words) | Shopify Shipping policy | Domain mentions. Optional: name the courier once Winona confirms. |
| Privacy policy (985 words) | Shopify Privacy policy **and** the advice site `/privacy.html` (adapted: the advice site collects enquiry, booking and newsletter data, not orders) | Domain mentions. It mentions a cookie banner: turn on Shopify's cookie banner (Customer privacy) for `shop.`, and add a minimal consent banner on the advice site before GA4 loads. Add the booking tool and Apps Script/Google as an operator (s21) and cross-border transfer (s72). |
| Contact information (25 words) | Shopify Contact information | (a) Trade name "Winona Thompson" should be the full legal name "WINONA THOMPSON DOT COM (PTY) LIMITED" (ECTA s43). (b) The phone listed, +27 83 740 6232 with winona@, mixes the advice email with the Feisty number (C1). (c) The address differs from the Terms (C3). |
| *(missing)* PAIA manual | `/paia-manual.html` on the advice site, plus a page on `shop.` | Required for every private body (PAIA s51). Draft it from the Information Regulator's template. Information Officer: Winona Thompson, info@, 083 200 2648 (as in the Terms and privacy policy). Winona supplies the records list. |
| *(missing)* FAIS disclosures | `/disclosures.html` and the advice footer | FSP name and number, representative status, product categories, compliance officer, complaints and FAIS Ombud, conflict-of-interest policy. **Not found anywhere on the live site.** Winona or her compliance officer supplies them. |
| *(missing)* Product Disclaimer | Shopify page `/pages/product-disclaimer` | See Terms (c). |

---

## 9. Shopify build (Feisty at `shop.`)

- **Theme:** a copy of the live Fabric theme. Custom sections port the prototype CSS:
  - `feisty-hero`
  - `feisty-marquee` (sample done)
  - `feisty-kits` (sample done)
  - `feisty-colour-picker`
  - `feisty-groups`
  - `feisty-alarm-steps`
  - `feisty-tips`
  - `feisty-story`
  - `feisty-gift-band`
  - `feisty-compare-table`

  Use `shopify theme check` with 0 offenses, and escape all text output.
- **Products:** keep the 3 existing products (orders history, Payfast, reviews), but:
  - Rename the handles to `feisty-edition`, `feisty-cam-edition`, `feisty-boujee-edition` (or `-boojee-`) with redirects.
  - Fix the Feisty Edition compare-at (R550 < R699, C5).
  - Keep the variant structure (Colour × Gifts Colours) and add a one-line description of each Gifts Colours option once Winona explains it (O4).
- **Metafields and metaobjects:** as in v2: `custom.items_count`, `custom.tagline`, `custom.kit_items`, `custom.included_image`, `custom.memorial` (Cam), `kit_compare_row`, `safety_tip`.
- **Images:** the prototype photos are in `improved/site/assets/img/`:
  - Kits 820×820.
  - Swatches 560×560.
  - Alarm 760×760.
  - Portrait 720×1080.
  - The live store has 8 + 8 + 3 product images; keep those and add the prototype ones that are missing.
- **Pages:** Our story, Safety tips, What's inside (compare), Product Disclaimer, PAIA manual.
- **Apps:** Payfast (existing), Google & YouTube, Facebook & Instagram, Shopify Email. Replace the seedgrow WhatsApp app with the theme snippet in section 17, which shows **both** numbers on every page (resolved O8). No page builders.
- **Tracking:** new GA4 through Shopify's Google & YouTube app or customer events, never in `theme.liquid`. Remove the old GTM containers once confirmed (Q13).
- **18+:** an age line on the Cam and Boujee product pages and at checkout (cart note or a checkbox via Shopify Checkout settings), as the Terms require.

## 10. Advice site (Webway)

- Build with the Python generator: `BASE_URL=https://winonathompson.com/ python3 build_advice.py`.
- Then add the steps the static build still needs:
  1. Non-inlined assets with `site.css`/`motion.js` hashed filenames.
  2. Self-hosted fonts (Cormorant Garamond, Geist; OFL).
  3. WebP + `srcset`.
  4. A production check that fails on `class="ph"`, `TODO(` or `data-demo`.
  5. `sitemap.xml` and `robots.txt`.
  6. `.htaccess` with redirects and headers (section 5).
- Footer on every page:
  - FSP line (O3).
  - Privacy, PAIA manual and Disclosures links.
  - Advice phone 083 200 2648 and winona@.
  - A link to the shop.
- JSON-LD: FinancialService with the correct phone. Organization `sameAs` the shop.
- WhatsApp: the floating widget with both numbers on every page (section 17), plus the existing in-page WhatsApp links to the advice number with a pre-filled `?text=`.

## 11. Fix list status (from v2)

| # | Finding | Status now |
|---|---|---|
| F1 | Pepper spray/taser vs ads and feeds | Kits kept (Q6). Feeds: Feisty Edition only to start. Payfast already live. Still WINONA: supplier documents if a feed or gateway asks. |
| F2 | Footer policy links `#` | NOW: map to the live policies (section 8). |
| F3 | Demo checkout and forms | NOW: Shopify forms; Apps Script for the advice site (sections 6 and 7). |
| F4 | `/feisty/` can't live on a non-Shopify domain | Solved by the `shop.` subdomain plus the redirect table (section 5). |
| F5, F6, F12 | Duplicate styles, SEO tags, form names | DONE in the improved zip. |
| F7 | Kit option unexplained | WINONA (O4). |
| F8 | 142 placeholders | NOW: production guard. WINONA: content. |
| F9 | Unsized images | **DONE** (static). Shopify: `image_tag` with widths. |
| F10 | Google Fonts render-blocking | NOW: self-host (both sites). |
| F11 | Liquid escaping | NOW. |
| F13 | Content in Python | NOW: metafields and metaobjects. |
| F14 | Fake swatches | NOW: variant swatches (live variants already exist). |
| F15 | Cart drawer focus | **DONE** (static `motion.js`). Shopify uses the theme drawer. |
| F16 | FSP disclosures | WINONA (O3). |
| F17 | POPIA/PAIA | Privacy is DONE (live). PAIA manual: NOW draft, WINONA facts. |
| New | Refund policy paste artefact; VAT wording; contact-info name and phone; missing Product Disclaimer | NOW, after Winona confirms the facts (section 8). |
| New | No DMARC; SPF `?all` | At the email move (section 5). |
| New | Product handle with ™; compare-at lower than the price | NOW (section 9). |
| New | GitHub Pages prototype has a placeholder `wa.me/27XXXXXXXXXX` entry in its WhatsApp widget, and `tel:+27837406232` on the advice home | Fix in the repo (Q8 numbers). |

## 12. Repository and backups

- Repo `louisjay15/winona-website-prototype` is **public** (GitHub Pages).
  - Never commit: secrets, the ICS feed URL, Apps Script property values, Shopify tokens, client data, Winona's private documents.
  - Consider making the build repo private and publishing only `site/` to Pages.
- Branches:
  - `master`: the prototype (unchanged).
  - **`site-backups`**: dated snapshots. Each commit is tagged `backup-YYYY-MM-DD` and contains:
    1. The advice `site/` build output.
    2. `shopify theme pull` of the live theme (no secrets in theme files).
    3. Exports of the policies and pages as Markdown.
    4. `products.json`.
  - Working branches: `build/advice`, `build/shopify-theme`, `build/booking` (PRs into a new `main`, or into `master` if Louis prefers).
- Before cut-over, take a full backup of the current live store: theme, policies, pages, products CSV, blog posts.

## 13. Launch plan (both at once, Q19)

**T-7 days:**
- Staff or collaborator access works (section 2).
- Fabric copy finished and unpublished.
- Advice site on Webway at a temporary URL.
- Apps Script deployed in test mode.
- Policies corrected.
- Winona has approved the copy.

**T-1 day:**
- Lower the DNS TTLs.
- Webway mailboxes ready and the IMAP sync done.
- Backup branch committed.

**T-0:**
1. Shopify: add `shop.` as the primary domain.
2. Publish the new theme.
3. DNS:
   - The apex and `www` go to Webway.
   - `shop` goes to Shopify.
   - MX, SPF, DKIM and DMARC go to Webway.
4. Check the redirects (every row in section 5).
5. Test:
   - A Payfast test order.
   - Each form.
   - One booking.
   - The emails to winona@ and info@.
6. New GA4 and GSC: verify, then submit both sitemaps (Louis does this).

**T+1 to 7 days:**
- Watch GSC coverage and the 404s.
- Remove the old Shopify domains.
- Turn on Merchant Center and Meta (Feisty Edition first).

## 14. Constraints

Unchanged from v2:
- Never invent facts.
- Testimonials need written consent and compliance approval.
- Respect `prefers-reduced-motion`.
- South African context: ZAR, `en-ZA`, POPIA, ECTA s43/s44/s46, CPA.
- Don't submit anything to Google or Meta, and don't contact third parties.
- Keep the visible copy unless Winona or Louis approves a change.

## 15. Open items

**Resolved by Louis, 28 Nov 2026:**
- **O2 Apps Script owner:** louisjjnienaber@gmail.com for now. Mail goes out from that address, with replies to winona@ (section 6).
- **O5 Redirects:** everything replicated and replaced, 1:1. `services.html` and `thank-you.html` were created (section 5).
- **O6 DNS:** Webway takes over DNS. Its support for `.htaccess`, SSL, DNS and email is in section 5. **Still to check:** whether the package is cPanel or DirectAdmin (this decides whether the headers apply).
- **O7 Old GA4/GTM:** no access, so they can't be recovered. Leave them out and replace them with a new GA4 (and GTM if wanted) owned by Louis's team.
- **O8 WhatsApp:** both numbers always present, through a floating button at the bottom right on mobile, tablet and desktop, on both sites (section 17). Done in the static build.

**Still open for Louis:**
- Which panel Winona's Webway package uses. Check the product name in portal.webway.host → Services → My Services, or the `:2083`/`:2222` address in the welcome email. If it's DirectAdmin, use the header fallback in section 5.
- Where the domain is managed for the nameserver change (Xneelo's panel, or transfer to Webway).

**For Winona:** these are in `winona-request-list.pdf`.
- **O1:** Which calendar she uses (Google, Outlook or iCloud), and her bookable hours, slot length and meeting format.
- **O3:** FSP and FAIS details.
- **O4:** What "Gifts Colours" adds.
- **O9:** How long to keep leads.
- Confirm the phone roles, the address, the spelling, the compare-at price and VAT.
- The Product Disclaimer.
- The PAIA manual facts.
- Testimonials and the copy items.

### Conflicts found (live site vs prototype vs answers)
- **C1 Phones:**
  - The live WhatsApp widget: advice = 083 200 2648, Feisty = 083 740 6232.
  - The prototype (zip and GitHub Pages) used 083 740 6232 for the advice site too.
  - The live Contact-information policy lists +27 83 740 6232 with winona@.
  - The Terms Schedule lists 0832002648 with info@.
  - → The improved build now follows the widget. Winona confirms.
- **C2 Refund policy:** starts with an AI copy-paste line (delete it).
- **C3 Address:**
  - Terms: "63 Willson Street, Fairland, 2030".
  - Contact information: "63 Willson Street, Fairlands, Johannesburg, Gauteng, 2170".
  - Suburb spelling and postcode differ. Winona confirms one version.
- **C4 VAT and legal name:** the Terms say prices "exclude VAT" while the VAT number is N/A. The Contact information uses the trade name, not the (Pty) Ltd name.
- **C5 Price:** the Feisty Edition compare-at is R550, which is lower than its R699 price. The prototype shows no "was" price.
- **C6 Spelling:** "Boojee" (live) vs "Boujee" (prototype).
- **C7 Product Disclaimer:** referenced by the Terms but not published.
- **C8 Handles:** the live Cam handle contains "™" (`feisty%E2%84%A2-cam-box`).
- **C9 Prototype on GitHub Pages:**
  - Differs from the zip: adds a brand bar and WhatsApp widget, and has a BOM.
  - Its widget has a placeholder `wa.me/27XXXXXXXXXX` entry.
- **C10 FAIS:** neither the live site nor the prototype publishes the FSP number or disclosures.
- **C11 Analytics:** Q13 asks for new GA4 and GSC, but the live site already runs GA4, 3 GTM containers and a Google verification record of unknown ownership.

---

## 16. Mobile first (applies to everything)

Most visitors will be on phones, so design, build and test for mobile first.
- **CSS from 360 px up.** Base styles target a 360 px viewport; widen with `min-width` media queries only:
  - 480 px: large phones.
  - 768 px: tablets.
  - 1024 px: small laptops.
  - 1280 px: desktop.

  The prototype CSS uses `max-width` breakpoints (760, 860, 900, 980 and 1000 px). When porting to the Shopify sections and the advice CSS, rewrite them as mobile-first `min-width` rules with the same visual result at every width. Test at 360, 390, 768, 1024 and 1280 px.
- **Tap targets of at least 44×44 px** (buttons, swatches, quantity steppers, the WhatsApp button at 56 px, footer links), with at least 8 px between neighbouring targets. Lighthouse `target-size` must report 0 failures.
- **Text:** body at least 16 px on mobile, with `font-size` on inputs at least 16 px so iOS doesn't zoom. No horizontal scroll at 360 px.
- **Safe areas:** fixed elements use `env(safe-area-inset-*)`; the action bar and the WhatsApp button already do. Those insets only take effect with `viewport-fit=cover`. The static build doesn't set it yet (iOS then keeps content inside the safe area by itself). Add it only together with side padding `max(20px, env(safe-area-inset-left/right))` on the header, containers and footer, then check an iPhone in landscape.
- **Sticky actions on mobile (at most 760 px; `min-width: 761px` hides them):**
  - Advice pages: the bottom bar with "Book a consultation" (existing).
  - Feisty pages: "Choose your kit" (existing).
  - **Kit pages: a sticky "Add to cart · R price" button.** It uses the same cart, quantity and colour as the main button, and Click Spark fires on it. Done in the static build.
  - In Shopify, use a sticky add-to-cart block that submits the main product form, so variant and quantity stay in sync. It appears after the main button scrolls out of view.
  - The bar reserves 88 px on the right for the WhatsApp button, so they never overlap.
- **Performance budget on mobile (Lighthouse mobile, default throttling):**
  - Performance at least **90** on every template; accessibility, best practices and SEO at least 95.
  - LCP 2.5 s or less on a real host, CLS 0.1 or less, TBT 200 ms or less.
  - The LCP image under 120 KB (WebP/AVIF via `srcset`; Shopify `image_url` widths 360/540/720/900 with a `sizes` attribute), `fetchpriority="high"` and no lazy-loading.
  - Fonts self-hosted, woff2, preloaded, `font-display: swap`.
  - JS per page under 30 KB gzipped.
- **Current static numbers** (local server, no gzip, after the widget was added):

  | Page | Mobile performance |
  |---|---|
  | Feisty home | 94 |
  | Cam kit | 92 |
  | Boujee kit | **89** |
  | What's inside | 95 |
  | Advice home | 95 |
  | Contact | 97 |
  | Services | 97 |

  Accessibility, best practices and SEO are 100 on all of them. Boujee misses the 90 target by 1 because of its 139 KB hero photo. WebP plus `srcset` and self-hosted fonts are the fix.
- **Real-device testing before launch:**
  - Devices: at least one mid-range Android on Chrome (e.g. a Samsung A-series), one iPhone on Safari, and one tablet (iPad Safari).
  - Run through: home, the kit page, choosing a colour, add to cart, the drawer, checkout up to the Payfast page, the WhatsApp widget with both numbers, the contact form, and a booking.
  - Also test on a throttled 4G connection.
  - Record the results in `/docs/qa/mobile-checklist.md`.

## 17. WhatsApp widget: both numbers on every page (resolved O8)

**Requirement (Louis, 28 Nov):** both numbers must be present at all times, through a WhatsApp icon hovering at the bottom right on mobile, tablet and desktop, on **both** sites, as on the live site.

**Static build (done):** `wa_widget()` in `build/common.py`, CSS at the end of `site.css`, behaviour in `motion.js`.
- Markup:
  - A `<details class="wa-fab">` with a `<summary aria-label="Chat on WhatsApp: choose a number">` and the WhatsApp logo.
  - It opens a small panel with two large links (at least 56 px tall).
  - **"Financial advice · Winona Thompson · 083 200 2648"** goes to `wa.me/27832002648?text=…`.
  - **"Feisty™ products and support · Feisty™ · 083 740 6232"** goes to `wa.me/27837406232?text=…`.
  - The site's own number is listed first: advice first on the advice site, Feisty first on the shop.
- It works without JavaScript (native `<details>`). JS adds Esc to close (focus back on the button), closing on an outside click, and closing when the cart opens.
- Position:
  - `right: max(16px, safe-area-inset-right)`, `bottom: 16px + safe-area-inset-bottom`, 56 px button.
  - `z-index` 45: above the action bar (40), below the cart drawer and scrim (80/81), and hidden while the cart is open.
  - The mobile action bar keeps 88 px clear on the right, so the CTA, sticky Add to cart and Click Spark never sit under it.
  - The panel is `min(320px, 100vw − 32px)` wide, so it fits at 360 px.
- Colour: green `#1A9E4B`. The white icon is 3.5:1 against it, and the button is 5.0:1 on plum and 3.1:1 on paper (WCAG 1.4.11). The number text is 6:1.
- The round WhatsApp button that used to sit in the mobile action bar was removed, since the floating one replaces it.
- **Tested** (puppeteer, 12 pages × 360/768/1280 px):
  - The button is on every page and inside the viewport.
  - 0 overlaps with the action-bar CTA.
  - The panel fits the screen at every size and shows both labelled numbers with the right `wa.me` links.
  - Enter opens it, Tab reaches the first number, Esc closes it with focus returned, an outside click closes it, and it is hidden while the cart is open.
  - The sticky Add to cart adds the Cam kit to the cart.
  - Lighthouse mobile accessibility stays at 100.

**Shopify (`shop.`): build it as a theme snippet, not an app.**
- `snippets/whatsapp-widget.liquid`, rendered in `layout/theme.liquid` just before `</body>`. Or ship it as a theme **app embed block** (`blocks/whatsapp.liquid` in a small theme-app-extension), so it can be toggled in Theme settings → App embeds.
- Settings, with the defaults as above: `advice_label`, `advice_number`, `feisty_label`, `feisty_number`, `prefill_text_advice`, `prefill_text_feisty`, `order` (Feisty first on the shop).
  - Output with `| escape`.
  - Build links as `https://wa.me/{{ number | remove: '+' | remove: ' ' }}?text={{ text | url_encode }}`.
- Reuse the same CSS (≈1.5 KB) and the `<details>` markup. Put the JS (≈0.4 KB) in `assets/whatsapp-widget.js`, loaded with `defer`.
- Remove the seedgrow app (and its script) to save a third-party request.
- Make sure it doesn't cover the theme's sticky add-to-cart, cart drawer or cookie banner:
  - Lift it with a CSS variable `--wa-offset` that the sticky ATC and the cookie banner set while visible.
  - Hide it while the cart drawer is open, using the drawer's open class.
- Acceptance:
  - Present on every template (home, product, collection, cart, pages, policies, 404) at 360, 768 and 1280 px.
  - Both numbers visible in the panel.
  - No overlap with the sticky ATC or the cart button.
  - Keyboard and screen-reader test passes.
  - Lighthouse mobile accessibility of at least 95.

## Appendix A: placeholders found in the generated HTML (142)

| Count | Placeholder | Where |
|---|---|---|
| 19 | [number] (FSP number) | 15 advice pages (index ×3, about ×2, disclosures ×2) |
| 16 | [FSP name] | 15 advice pages (disclosures ×2) |
| 15 | [Compliance officer details, as required] | footer of all 15 advice pages |
| 15 | [Area served] | footer of all 15 advice pages |
| 8 | [Short quote from a client…approved by compliance] | index ×3, individuals ×3, business ×2 |
| 14 | Testimonial attributions ([First name], [client type] etc.) | index, individuals, business, 6 service pages |
| 6 | Service-page client quotes (approved by compliance) | financial-planning, investments, protection, estate-planning, business-assurance, employee-benefits |
| 7 | [to write] (Delivery and returns link) | all 7 Feisty pages |
| 7 | [Delivery details to confirm] (cart drawer) | all 7 Feisty pages |
| 3 | [Delivery areas and times to confirm] | 3 kit pages |
| 3 | [what each option adds: to confirm] | 3 kit pages |
| 1 | [Grouping below is by type until Winona confirms…] | feisty/whats-inside |
| 2 | [CFP® professional, only if confirmed] | index, about |
| 2 | [Professional body membership] | index, about |
| 1 | [Media, talks or awards, if any] | about |
| 1 | [Winona to confirm her steps] | index |
| 1 | [Checklist to write] + 1 "(Prototype: connect this form…)" | index |
| 1 | [Next article: why women need a plan of their own] | index |
| 4 | Insight titles to write: Why women need a plan of their own; What to do with a retirement lump sum; Key person cover, explained; Two-pot retirement: should you withdraw? | insights |
| 6 | Contact page: booking tool; where you meet; response time; first consultation; is it free; how Winona is paid | contact |
| 3 | (Prototype only.) | contact ×2, insights |
| 6 | Disclosures page: FSP/representative status and product categories; compliance officer; conflict of interest summary; complaints and FAIS Ombud; privacy and Information Officer; other details | disclosures |
