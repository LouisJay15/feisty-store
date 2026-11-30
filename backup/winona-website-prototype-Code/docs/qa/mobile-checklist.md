# Mobile QA checklist (brief, section 16)

Run before launch on real devices, on a throttled 4G connection as well as Wi-Fi. Record the results
in the tables (✓ / ✗ and a note). Automated checks that already pass are listed at the end.

**Devices:** a mid-range Android on Chrome (e.g. Samsung A-series), an iPhone on Safari, an iPad on Safari.
Also try an iPhone in landscape (safe areas).

## Advice site (winonathompson.com, or Webway's temporary URL)

| Step | Android | iPhone | iPad |
|---|---|---|---|
| Home loads; no sideways scroll at the narrowest width | | | |
| Menu opens and closes; Esc/back works | | | |
| WhatsApp button: visible bottom right, opens both numbers, each opens WhatsApp with the right number and message | | | |
| Sticky "Book a consultation" bar appears after scrolling; never under the WhatsApp button | | | |
| Cookie banner: Accept and Decline both work; WhatsApp button sits above it; "Cookie settings" in the footer reopens it | | | |
| Contact form: send a real message; it arrives at winona@ with Reply-To the sender; the thank-you page shows | | | |
| Contact form: leave Email empty → the browser asks for it; a server error shows in the red box | | | |
| Newsletter (home and insights): confirmation email arrives; the link confirms; unsubscribe works | | | |
| Booking: topic → day → time → details → confirm; times are SAST; confirmation shows | | | |
| Booking: the invite opens as an event in Gmail, Outlook and Apple Calendar at the right SAST time (Winona's and the client's copies) | | | |
| Booking: the slot disappears for the next visitor; a second booking of it shows "just taken" | | | |
| Old URLs redirect (try `/pages/about`, `/products/feisty-standard-box`, `/policies/privacy-policy`) | | | |
| Inputs don't zoom the page on focus (iOS) | | | |
| Privacy, PAIA manual, Disclosures and Terms links in the footer work | | | |

## Feisty shop (shop.winonathompson.com)

| Step | Android | iPhone | iPad |
|---|---|---|---|
| Home: hero, marquee, kits, colour picker (swatches swap the photo), groups, alarm, tips, story, gift band | | | |
| Kit page: pick a colour and a gift option; quantity; Add to cart opens Fabric's cart drawer; Click Spark fires | | | |
| Kit page (phone): sticky "Add to cart · R price" appears after the main button scrolls away; price follows the variant; it adds the chosen variant and quantity | | | |
| Cam and Boujee pages show the 18+ line | | | |
| WhatsApp button on every template (home, product, collection, cart, page, policy, 404); both numbers; never covers the sticky button, cart button or cookie banner; hidden behind the open cart drawer | | | |
| What's inside table scrolls sideways inside its card; Add to cart works per kit | | | |
| Checkout up to the Payfast page (adult signature and 18+ notes present) | | | |
| A real Payfast test order after the domain change | | | |
| Old product handles redirect to the new ones | | | |

## Already checked automatically (28 Nov 2026)

- CSS rewrite to mobile first: computed style and box of every element identical before/after on all 24
  pages at 22 widths and 5 UI states (`tools/qa/css-equivalence.js`). Same for self-hosted fonts and
  WebP `<picture>`.
- Forms and booking, end to end against the real Apps Script code (`tools/qa/e2e-forms.js`): consent,
  keyboard-only booking, a taken slot (409), contact, newsletter double opt-in, honeypot, no JavaScript,
  booking closed.
- Apps Script unit tests (`booking-appscript`, `npm test`): 22 pass.
- `.htaccess` on a real Apache over HTTPS (`tools/qa/test-htaccess.sh`): 58 checks pass (every redirect,
  HTTPS and www, 404, dotfiles, ACME path, security headers, caching, gzip).
- No CSP violations or JavaScript errors on any of the 20 advice pages with the real headers
  (`tools/qa/csp-check.js`).
- Lighthouse 12.8 mobile, served by Apache with gzip (`tools/qa/lighthouse.sh`):

  | Page | Perf | A11y | BP | SEO | LCP | CLS | Weight |
  |---|---|---|---|---|---|---|---|
  | Home | 97 | 100 | 100 | 100 | 2.49 s | 0.007 | 174 KB |
  | Contact | 96 | 100 | 96* | 100 | 2.55 s | 0.061 | 116 KB |
  | Services | 99 | 100 | 100 | 100 | 2.01 s | 0.007 | 115 KB |
  | About | 97 | 100 | 100 | 100 | 2.46 s | 0.007 | 179 KB |
  | Financial planning | 99 | 100 | 100 | 100 | 2.16 s | 0.007 | 142 KB |
  | Individuals | 99 | 100 | 100 | 100 | 2.16 s | 0.007 | 140 KB |
  | Insights | 99 | 100 | 100 | 100 | 2.01 s | 0.007 | 120 KB |
  | Article | 99 | 100 | 100 | 100 | 2.01 s | 0.007 | 114 KB |
  | Privacy | 99 | 100 | 100 | 100 | 2.01 s | 0.007 | 114 KB |
  | PAIA manual | 99 | 100 | 100 | 100 | 1.94 s | 0.007 | 112 KB |

  \* the test booking URL can't be reached from the test machine, so the console logs a failed request.
- Shopify pieces: `shopify theme check` 0 offenses; rendered outside Shopify and compared with the prototype.
