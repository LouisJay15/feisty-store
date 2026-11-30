# Feisty / Winona Thompson prototype: safe fixes (27 Nov 2026)

Nothing about the design, copy or layout was changed. The visible text of all 22 pages is identical to the original build (checked by script).

## build/ (the page generator)
- **Portable paths:** the scripts no longer need `/home/claude/work`. Pages go to `../site/` (override with `SITE_OUT`), and the base URL comes from `BASE_URL` (default `https://winonathompson.com/`).
- **Duplicate `style` attributes merged (82 tags):** `rv()` added a second `style` to tags that already had one, and browsers keep only the first. On 81 tags the stagger delay was lost. On the Feisty home hero intro, its colour was lost.
- **Head tags:** canonical, Open Graph and Twitter card tags added to every page.
- **Structured data (JSON-LD), built only from facts already on the page:**
  - Feisty home: Organization and ItemList.
  - Each kit page: Product with a ZAR Offer, plus BreadcrumbList. No stock status, ratings or shipping are invented.
  - Winona's home: FinancialService.
  - FAQPage on the 8 pages with finished FAQs. FAQs that still have placeholders are skipped.
- **Accessibility:**
  - The ticks and dashes in the comparison table now get `role="img"`, so "Included" and "Not included" are read out. This fixes 51 ARIA errors.
  - Removed `aria-label`s that didn't match the visible link text (brand and kit image links).
- **Validation fixes:**
  - `&` is now encoded as `&amp;`.
  - `type="text"` added on the name field.
  - `name` attributes added on all form fields, so the forms can post to Shopify or an email tool later.
  - DOCTYPE is now uppercase.
- **Images:**
  - The main kit photo gets `fetchpriority="high"`.
  - Lazy-loaded images get `decoding="async"`.
- **Feisty pages load `assets/js/feisty-bits.js`.** See below.

## site/assets/js/feisty-bits.js (new, 3.5 KB unminified, no libraries)
- **Click Spark** (reactbits.dev): pink sparks when "Add to cart" is pressed.
- **Scroll Velocity** (reactbits.dev): the existing marquee speeds up while you scroll, then settles. It only changes the speed of the site's own CSS animation.
- Both effects turn off when the visitor's device asks for reduced motion.

## shopify-theme-pieces/ (passes `shopify theme check`: 7 files, 0 offenses)
- `sections/feisty-kits.liquid`: the kit grid driven by a real collection.
  - Shopify supplies the prices, sale prices, stock and responsive images.
  - Add to cart uses a real product form.
  - The heading and intro can be edited in the theme editor.
- `sections/feisty-marquee.liquid`: the marquee, with the words editable as blocks.
- `snippets/feisty-organization-jsonld.liquid`: Organization schema for the home page.
- `assets/feisty-bits.js`: the same file as above. It also catches theme buttons with `name="add"`.
- `layout/`, `config/`, `locales/` and `templates/`: a minimal shell so theme check can run. **Don't upload these over a real theme.**

## Not changed, on purpose
- **The cart drawer still uses `aria-hidden` while it holds buttons.** The fix is to add `inert` and have `motion.js` remove it when the drawer opens. `motion.js` wasn't in the files I received, so I couldn't change it safely.
- **No `width` or `height` on images.** I need the real image sizes, which are in the second zip I couldn't open.
- **The 142 `[placeholder]` notes are still there.** These need Winona's input.

## Round 3 (27 Nov 2026): the big zip is in

### Assets
- Pulled the real assets out of the inlined prototype (the second zip) into normal files:
  - `site/assets/css/site.css`: 37 KB, identical on all 22 pages.
  - `site/assets/js/motion.js`
  - 20 images in `site/assets/img/`: 15 JPGs and 5 SVG marks.
- The images are byte-identical to the base64 copies and were mapped by position against the generator output, with no conflicts.
- Pages now share and cache these files. Before, every page carried its own copy, so a kit page was 0.84–1.09 MB of HTML.

### Fixes in `motion.js`
- **Cart drawer focus.**
  - The drawer has `inert` while closed and `role="dialog"`/`aria-modal` when open.
  - On open, focus moves to Close. Tab is trapped inside.
  - Esc closes it, and focus returns to the button that opened it.
  - Tested with puppeteer:
    - Before: 3 tab stops in the closed drawer, and 15 of 15 Tabs escaped the open one.
    - After: 0 and 0, with focus back on the opener.
- The drawer markup in `build_feisty.py` now starts with `inert`.

### Fixes in `site.css`
- `img { height: auto }`, so the new width/height attributes never distort images.
- `.ph` placeholder text on the advice site goes from 4.25:1 to above 4.5:1.
- Links inside footer sentences are underlined (WCAG 1.4.1).

### Fixes in `build/common.py`
- `_img_dims()` gives all 112 images their intrinsic width and height:
  - Kits 820×820.
  - Swatches 560×560.
  - Alarm 760×760.
  - Portrait 720×1080.
  - SVG marks 830×1974.
- **Phones split**, following the labels on the live WhatsApp widget:
  - Advice: 083 200 2648 (`PHONE`, `WHATSAPP`).
  - Feisty: 083 740 6232 (`PHONE_FEISTY`, `WHATSAPP_FEISTY`).
  - **Winona still has to confirm these.**
- `SITE_OUT` now works with or without a trailing slash.

### Fix in the footer
- The footer `h4` is now `h2.footer-h`. It looks the same, and the heading order is now valid.

### Checks
- Visible text is unchanged on all pages apart from the phone numbers. This was checked by script.
- Screenshots at 390 px with reduced motion are pixel-identical apart from the phone text and the darker placeholder text.

### Lighthouse 13.6, 11 pages, local server without gzip

| | Mobile performance | Mobile LCP | Mobile accessibility | Desktop performance |
|---|---|---|---|---|
| Feisty pages before | 59–71 | 5.1–7.8 s | 89–93 | 91–97 |
| Feisty pages after | 89–97 | 2.6–3.8 s | 98–100 | 100 |
| Advice pages before | 82–94 | | 94–98 | |
| Advice pages after | 95–97 | | 100 | |

- Best practices and SEO are 100 everywhere, before and after.
- 0 tap-target failures.

## Round 4 (28 Nov 2026): WhatsApp widget, mobile first, redirects

### Floating WhatsApp widget
- New floating WhatsApp button at the bottom right of all 24 pages, on both sites. It works on mobile, tablet and desktop.
- It opens a panel with **both** numbers, each labelled:
  - Financial advice: 083 200 2648.
  - Feisty™ products and support: 083 740 6232.
- How it's built:
  - `wa_widget()` in `common.py`.
  - CSS at the end of `site.css`, about 1.5 KB.
  - About 0.4 KB of extra JS in `motion.js`.
  - It uses `<details>`, so it works without JS. JS adds Esc, outside click and closing when the cart opens.
- Layout:
  - Respects safe-area insets.
  - The mobile action bar keeps 88 px clear for it.
  - It's hidden while the cart drawer is open.
- Colour: `#1A9E4B`, which meets the non-text contrast rule.
- The round WhatsApp button in the mobile action bar was removed, since the floating one replaces it.

### Sticky Add to cart
- Kit pages get a sticky **Add to cart · R price** in the mobile action bar.
- It uses the same cart, quantity and colour as the main button, and Click Spark fires on it.

### New pages and redirects
- New `services.html` (for the live `/pages/services`) and `thank-you.html` (the live thank-you text, for `/pages/thank-you`). The advice site now has 17 pages.
- New `deploy/webway/.htaccess` with 1:1 301s for every live URL, HTTPS, the bare domain, security headers and caching. Plus `deploy/webway/README.md`.

### Tests
- Widget, puppeteer, 12 pages × 360/768/1280 px:
  - Visible on all of them, with 0 overlaps with the CTA.
  - The panel fits the screen.
  - The keyboard flow passes.
  - The sticky add works.
- Lighthouse mobile after the widget:

  | Page | Performance |
  |---|---|
  | Feisty home | 94 |
  | Cam kit | 92 |
  | Boujee kit | 89 |
  | What's inside | 95 |
  | Advice home | 95 |
  | Contact | 97 (93 on the first run, 97 on the re-run) |
  | Services | 97 |

  Accessibility, best practices and SEO are 100 on all of them.

## Round 5 (27–28 Nov 2026): Claude Code build (brief v4)

Everything below is on branch `Code`. The visible copy is unchanged except where a real form needs it
(e.g. "check your inbox to confirm" after a double opt-in).

### Verified first, then changed
- **Mobile-first CSS** (section 16): base rules are the phone layout, `min-width` queries widen it, with
  the prototype's switch points. Computed style and box of every element compared before/after: 24 pages
  × 22 widths × 5 UI states, 729,806 comparisons, **0 differences** (`tools/qa/css-equivalence.js`).
- **Self-hosted fonts** (F10) with Google's exact files and rules, and **WebP `srcset`** in `<picture>`
  (`build/images.py`). Same check with real fonts: 0 differences.

### Advice site
- Real **contact, newsletter (double opt-in) and checklist forms**, and the **booking tool**, posting to
  `booking-appscript/` (Apps Script). Honeypot, labels, consent, `role="status"`, no-JS fallback.
- New pages: `privacy.html` (live policy word for word, TODO notes for the advice-site additions),
  `paia-manual.html` (section 51 draft), `404.html`. `thank-you.html` is noindex.
- Footer: Privacy, PAIA manual, Terms (shop), Cookie settings. JSON-LD: `sameAs` the shop, WebSite.
- **Consent banner** before GA4 (`consent.js`). WhatsApp button lifts above it.
- **`dist.py`**: production build with hashed assets, sitemap.xml, robots.txt, llms.txt, `.htaccess` with
  a CSP hash, and a guard that refuses placeholders, TODOs and demo forms.
- `.htaccess`: real 404, extra Shopify URLs (agents.md, .well-known/ucp, api/ucp, sitemaps), dotfiles
  blocked, tighter CSP. 58 checks pass on a real Apache.
- Bug fixed: `[hidden]` lost to a class's `display` (booking details showed too early).

### Shopify (`shopify-theme-pieces/`)
- 10 sections from the brief plus page hero, text, founder, kit items, sticky add to cart, WhatsApp
  (footer group). CSS generated from `site.css` (`build/shopify_css.py`), `fy-` prefixed.
  `shopify theme check`: 0 offenses.

### Backend (`booking-appscript/`)
- Slots from working hours minus calendar busy times (Google Freebusy or a secret ICS feed) minus
  bookings; lock and re-check (409); RFC 5545 invites; SA public holidays. 22 Node tests.

### Results (Lighthouse 12.8 mobile, Apache with gzip)
- Advice pages: performance 96–99, accessibility, best practices and SEO 100, LCP 1.9–2.55 s,
  CLS ≤ 0.061, 112–179 KB per page (home: 258 KB → 174 KB).

## Round 6 (29 Nov 2026): the attorneys' General Terms and Conditions

- `tools/docx_legal.py` imports the .docx word for word (checked: identical text, apart from the three
  email-address typos it corrects and lists): `improved/content/legal/` and `docs/legal/shopify-policies/`.
- Advice site: new `/terms.html` (the whole document); `/privacy.html` now shows Part C; the footer's
  Terms link points to `/terms.html`; the PAIA manual uses the Schedule's address and Part C's clause numbers.
- Shopify: paste-ready Terms of service (Part A + Schedule), Refund policy (Part B), Privacy policy (Part C);
  the mandatory, unticked checkout checkbox (`snippets/feisty-terms-acceptance.liquid`,
  `assets/feisty-terms.js`, text generated from the document) that stops checkout until ticked and saves
  the acceptance on the order. `theme check` 0 offenses; `tools/qa/terms-checkbox.js` 5/5.
- Static Feisty prototype: footer policy links point to the shop's policies (F2).
- Checks re-run: `.htaccess` 58/58 on Apache, no CSP violations on 21 pages, forms e2e, WhatsApp widget 15/15.

## Round 6b (29 Nov 2026): email typos fixed in the Word document

- Winona confirmed the three email corrections: "infor@winonathimpson.com" (Part A 17.1) and
  "infor@winonathompson.com" (Part B 2.2 and 5.1) read info@winonathompson.com. They are now fixed in the
  Word document itself, which is in the repo as the source (`improved/content/legal/`). Only those three
  pieces of text changed; every other part of the .docx is byte-identical.
- `tools/docx_legal.py` reads that document by default and keeps the record of the correction in every
  output file. The `/terms.html` TODO now points only at the points still open.
