# Feisty™ theme pieces for shop.winonathompson.com (brief, sections 9 and 17)

Custom sections that port the prototype's `/feisty/` pages into a copy of the live **Fabric** theme.
Fabric keeps its own header, footer, cart drawer, product form, search, account pages and checkout.

`shopify theme check`: 33 files, 0 offenses. Every text setting is output with `| escape`;
rich-text settings are Shopify-sanitised HTML.

## What's here

| File | What it is |
|---|---|
| `sections/feisty-hero.liquid` | Home hero with the self-drawing mark and trust points |
| `sections/feisty-marquee.liquid` | "Be prepared · Be confident · Be Feisty" band (Scroll Velocity) |
| `sections/feisty-kits.liquid` | Kit cards from a collection: price, sale price, items count, colour swatches, real Add to cart (Click Spark). On a product page it skips the kit being viewed |
| `sections/feisty-colour-picker.liquid` | "Meet FEISTY™": swatches swap the keychain photo |
| `sections/feisty-groups.liquid` | "Four groups" cards (also the Our story values) |
| `sections/feisty-alarm-steps.liquid` | The 4 alarm steps, light or dark style, optional photo |
| `sections/feisty-tips.liquid` | Safety tips from `safety_tip` metaobjects (or blocks) |
| `sections/feisty-story.liquid` | Purple "Made by a woman who believes in women" band |
| `sections/feisty-gift-band.liquid` | Pink gift band |
| `sections/feisty-compare-table.liquid` | What's inside: 3 kit products × `kit_compare_row` metaobjects (or blocks) |
| `sections/feisty-page-hero.liquid`, `feisty-text.liquid`, `feisty-founder.liquid` | The page heroes and the Our story text and founder sections |
| `sections/feisty-kit-items.liquid` | Kit page: "N things, one kit" from `custom.kit_items`, the Cam memorial line and the 18+ note |
| `sections/feisty-sticky-atc.liquid` | Kit page, phones only: sticky "Add to cart · R price" that submits the theme's own product form |
| `sections/feisty-whatsapp.liquid` + `snippets/whatsapp-widget.liquid` | Floating WhatsApp button with both numbers (O8) |
| `snippets/feisty-head.liquid` | Fonts, CSS and JS for all of the above (one line in the layout) |
| `assets/feisty-sections.css` | **Generated** by `improved/build/shopify_css.py` from the prototype's `site.css` (mobile first, every class `fy-` prefixed under `.fy`, so nothing clashes with Fabric). Don't edit by hand |
| `assets/feisty-extra.css`, `whatsapp-widget.css` | Shopify-only rules (sticky add to cart, 18+ note) and the widget |
| `assets/feisty-motion.js` (≈2 KB), `feisty-bits.js` (3.5 KB), `whatsapp-widget.js` (≈0.6 KB) | Fade-ins, logo draw, parallax, colour picker; Click Spark and Scroll Velocity; the widget's Esc/outside-click. All respect reduced motion |
| `templates/index.json`, `page.whats-inside.json`, `page.safety-tips.json`, `page.our-story.json` | The prototype's page layouts |
| `layout/`, `config/`, `sections/footer-group.json` | A minimal shell so theme check can run. **Don't upload these over Fabric's** |

## Install (Louis, with a staff or collaborator login; brief, section 2)

1. In the admin: Online Store → Themes → Fabric → Duplicate. Work only on the copy.
2. Pull it, add these pieces, push it unpublished:
   ```bash
   shopify theme pull --store winona-wcxdmbuv.myshopify.com --theme "<copy name>" --path fabric-feisty
   ```
   Copy `sections/feisty-*.liquid`, `snippets/*`, `assets/*`, the four `templates/*.json` and merge
   `locales/en.default.json` (the `feisty` key) into the copy. Then add one line to
   `layout/theme.liquid`, just before `</head>`:
   ```liquid
   {% render 'feisty-head' %}
   ```
   ```bash
   shopify theme check --path fabric-feisty
   shopify theme push --unpublished --path fabric-feisty
   ```
   (`winona-wcxdmbuv` is the store's .myshopify.com name from the live site's account links; confirm it in the admin.)
3. Theme editor, on the copy:
   - **Footer** group → Add section → *Feisty WhatsApp*. Check both numbers. Then remove the seedgrow WhatsApp app.
   - Home: the *Feisty kits* section → pick the `feisty-boxes` collection. *Feisty colour picker* → a photo per colour (`improved/site/assets/img/feisty-*.jpg`). *Feisty alarm steps* → `alarm-guide.jpg`.
   - Products → create a template **feisty-kit** from the default product template. Under the theme's product section add: *Feisty kit items*, *Feisty alarm steps* (style Dark), *Feisty kits* (heading "The other kits"), *Feisty sticky add to cart*. Assign it to the three kits.
   - Pages: create *What's inside*, *Safety tips*, *Our story* and *Product Disclaimer* (C7), and give the first three the matching templates.
4. Preview with `shopify theme dev`, test on phones (`docs/qa/mobile-checklist.md`), then publish by hand.

## General Terms and Conditions (attorneys' document, received 29 Nov 2026)

The attorneys' "General Terms and Conditions" (Part A General Terms, Part B Returns Policy, Part C Privacy
Policy, Schedule, checkout acceptance) is imported word for word by `tools/docx_legal.py` from the Word
document in `improved/content/legal/`. Its three email typos were corrected in the Word document on
29 Nov 2026, as Winona confirmed (see `TODO.md`).

1. **Policies** (Settings → Policies; in each editor click *Show HTML* `<>`, select all, paste):
   - Terms of service ← `docs/legal/shopify-policies/terms-of-service.html` (title, Part A and the Schedule)
   - Refund policy ← `docs/legal/shopify-policies/refund-policy.html` (Part B)
   - Privacy policy ← `docs/legal/shopify-policies/privacy-policy.html` (Part C)
   - Shipping policy and Contact information: keep, with the fixes in `docs/legal/policy-corrections.md`.
2. **Product Disclaimer page** (Online Store → Pages, handle `product-disclaimer`): the Terms and the
   checkbox link to it. The attorneys still have to supply its text (C7).
3. **Checkout checkbox** (mandatory, unticked): add one line to Fabric's cart drawer and to the cart page,
   just above the checkout button:
   ```liquid
   {% render 'feisty-terms-acceptance' %}
   ```
   (or add the *Feisty checkout terms* section to the cart template). `assets/feisty-terms.js` stops every
   checkout button and link until the box is ticked, and saves "Terms accepted: Yes" and the time on the
   cart, which shows under *Additional details* on each order. Tested: `tools/qa/terms-checkbox.js`.
4. **Switch off express checkout buttons**, because they open checkout without passing the cart:
   in the theme editor, product page → untick *Show dynamic checkout buttons*; cart → turn off accelerated
   checkout buttons if Fabric shows them. Shopify draws those buttons in its own frame, so no theme code
   can stop them.
5. Shopify's own checkout pages can't take a custom checkbox on plans below Shopify Plus (checkout
   extensibility); if the attorneys need the acceptance at the payment step itself, check the store's
   plan with Shopify. The cart-level box plus the order record is what the theme can do.

## Products (section 9)

- Keep the 3 products (order history, Payfast, reviews). Rename the handles with **"Create a URL redirect" ticked**:
  `feisty-standard-box` → `feisty-edition`, `feisty™-cam-box` → `feisty-cam-edition`,
  `feisty-boojee-box` → `feisty-boojee-edition` (or `-boujee-`: C6, Winona decides; then also change the `.htaccess` line).
- Feisty Edition: the compare-at price R550 is lower than the price R699 (C5). Remove it, or set the real "was" price Winona confirms.
- Keep Colour × Gifts Colours. Add a one-line explanation of Gifts Colours once Winona gives it (O4).
- Tag the Cam and Boujee kits `18-plus`: the kit page then shows the 18+ line (Terms 3.1/3.3).
  At checkout: Settings → Checkout → add the age line (or an "I am 18 or older" checkbox) as the Terms require.
- Metafields and metaobjects: `METAFIELDS.md`.

## Tracking and feeds

New GA4 through the *Google & YouTube* app or customer events, never in `theme.liquid` (Q13). Remove the
old GA4 `G-MR5VXF5TX4` and GTM containers `GTM-525QR6BX`, `GTM-MVFB99KB`, `GTM-W2K52TSP` once Louis confirms.
Merchant Center and Meta: Feisty Edition only to start (Q6). Louis submits; nothing here submits anything.

## Checked

- `shopify theme check`: 0 offenses.
- `tools/qa/liquid-lint.py`: no duplicate attributes; every `fy-` class has a rule.
- `tools/qa/render-shopify.js` renders the templates outside Shopify (liquidjs, mock products from the
  27 Nov backup) for a visual comparison with the prototype at 390 px: the sections match.
- Not checked here (needs the store): Fabric's own CSS around the sections, the theme's cart drawer
  opening from the kit cards, swatch data on the real products, the sticky button with Fabric's product
  form. Test these with `shopify theme dev` before publishing.
