# TODO before launch

Everything the build could not decide or must not invent (brief: "Anything unknown stays a visible
`TODO(owner)` and is listed in `TODO.md`"). The production build refuses to finish while any page
still has a `[placeholder]`, a `TODO(` or a demo form:

```bash
cd improved/build
APPS_SCRIPT_URL=https://script.google.com/macros/s/…/exec GA4_ID=G-… python3 dist.py
```

Status on 29 Nov 2026: **158 placeholders on 21 advice pages**, 14 of them `TODO(` notes on the new terms,
privacy and PAIA pages (listed per page by `python3 dist.py --draft`).

## Winona (most are in `winona-request-list.pdf`)

| # | What | Where it shows | Brief |
|---|---|---|---|
| 1 | Confirm the phone roles: advice 083 200 2648, Feisty 083 740 6232 | every page, WhatsApp widget, JSON-LD, Shopify widget defaults | C1, Q8 |
| 2 | One physical address: "63 Willson Street, Fairland, 2030" (Terms) or "…Fairlands, Johannesburg, Gauteng, 2170" (contact information) | PAIA manual, Shopify contact information, Terms | C3 |
| 3 | Legal name WINONA THOMPSON DOT COM (PTY) LIMITED and reg. 2026/741301/07 (Louis is confirming) | PAIA manual, Shopify contact information | C4, Q4 |
| 4 | VAT: not registered? Then the Terms' "prices… exclude VAT" (5.2) must change | Shopify Terms | C4 |
| 5 | FSP name and number, representative status, product categories, compliance officer, PI/fidelity cover, conflict-of-interest summary, complaints and FAIS Ombud | footer of all 20 pages, `disclosures.html`, home and about trust lines | O3, C10, F16 |
| 6 | Area served | footer of all 20 pages | — |
| 7 | Calendar (Google, Outlook or iCloud), bookable days and hours, slot length, buffer, notice, horizon, meeting type and place | booking (`booking-appscript` Script Properties), contact page "Where we meet" | O1 |
| 8 | Response time ("within [one working day]"), first consultation, is it free, how she is paid (compliance to check) | `contact.html` | — |
| 9 | Her 5 steps (or approve the prototype's) | home "How it works" | — |
| 10 | Testimonials: written consent and compliance approval for each quote | home, individuals, business, 6 service pages (17 quotes and names) | constraints |
| 11 | CFP® status, professional body, media/talks/awards (only if true) | home, about | — |
| 12 | Retirement readiness checklist (write it) and the next articles | home, insights | — |
| 13 | What each "Gifts Colours" option adds | Shopify kit pages | O4, F7 |
| 14 | Boojee or Boujee | Shopify titles and handles, `.htaccess` | C6 |
| 15 | The real "was" price of the Feisty Edition (live compare-at R550 is below the R699 price) | Shopify product | C5 |
| 16 | Product Disclaimer (Warning, Disclaimer, Limitation of Liability and Indemnity): supply or approve | new Shopify page, linked from Terms, kit pages, checkout | C7 |
| 17 | PAIA manual facts: deputy officer, postal address, records lists, laws, approval date | `paia-manual.html` | section 8 |
| 18 | Privacy policy additions for the advice site (forms, booking, newsletter, Google as operator s21, cross-border s72, cookie banner) and approval | `privacy.html` | section 8 |
| 19 | How long to keep leads that never become clients | privacy policy, `booking-appscript` | O9 |
| 20 | Which items sit in which of the four kit groups | Shopify compare table | — |
| 21 | Courier name (optional) and delivery areas and times | Shopify shipping policy, kit pages | Q7 |

## The attorneys' General Terms and Conditions (received 29 Nov 2026)

Now on the site word for word: `/terms.html` (whole document), `/privacy.html` (Part C), the Shopify
policy files in `docs/legal/shopify-policies/`, and the checkout checkbox. The source is the Word document
in `improved/content/legal/` (regenerate everything with `python3 tools/docx_legal.py`).

**Done:** the three email typos, "infor@winonathimpson.com" (Part A 17.1) and "infor@winonathompson.com"
(Part B 2.2 and 5.1), now read **info@winonathompson.com** in the Word document itself. Winona confirmed
this on 29 Nov 2026 ("it should be info@winonathompson.com and not infor@winonathompson.com … you can fix
it on the document as it's in Word").

Still to confirm with Winona and the attorneys:

| # | Point | Where |
|---|---|---|
| 1 | Part B 2.1 says seven **days** after receipt (ECTA s44); 2.2 says within the 7 (seven) **Business Day** period. Which one? | Part B 2.1–2.2 |
| 2 | Part A 5.2: prices "exclude VAT", but the Schedule gives the VAT number as N/A (C4) | Part A 5.2 |
| 3 | "the Website" is www.winonathompson.com. After the cut-over the shop is **shop.winonathompson.com** and www.winonathompson.com is the advice site: name the shop's address, or both? | Part A 1.1, title, Schedule |
| 4 | The **Product Disclaimer** (Warning, Disclaimer, Limitation of Liability and Indemnity) is part of the Terms and of the checkbox, but we don't have its text (C7) | Part A 1.2, 12.1, 14.2, 15.1, checkbox |
| 5 | Definitions are numbered 2.1–2.8 inside clause 2.1 (perhaps 2.1.1–2.1.8) | Part A 2 |
| 6 | The Product definition lists "knuckle duster; window breaker, duster, seatbelt cutter": is the second "duster" intended? | Part A 2.6 |
| 7 | Part C is written for the shop; the advice site also collects enquiries, bookings and newsletter sign-ups through Google (operator, cross-border) | `/privacy.html` |
| 8 | Address: the Terms use 63 Willson Street, Fairland, 2030 (now also in the PAIA manual); the Shopify contact information still says Fairlands, 2170 (C3) | Shopify contact information |
| 9 | The checkbox works in the cart (theme). Shopify's own checkout can't take a custom checkbox below Shopify Plus; express buttons must be switched off | `improved/shopify-theme-pieces/README.md` |
| 10 | Cosmetic: the Schedule's email ends with a full stop ("info@winonathompson.com.") | Schedule |

## Louis

| # | What | Brief |
|---|---|---|
| 1 | Which Webway panel the package uses (cPanel or DirectAdmin): Services → My Services, or `:2083` / `:2222` in the welcome email. On DirectAdmin the `.htaccess` headers are ignored: use the fallback in `improved/deploy/webway/README.md` | O6 |
| 2 | Where the domain's nameservers are changed (Xneelo panel, or transfer to Webway) | section 5 |
| 3 | Staff or collaborator access to Shopify (Winona does it on her device) | section 2 |
| 4 | Deploy `booking-appscript` (clasp), create the Sheet, set Script Properties, put the `/exec` URL in the build | sections 6 and 7 |
| 5 | New GA4 property (and GTM if wanted) → `GA4_ID` for the advice site; Google & YouTube app for the shop | Q13, O7 |
| 6 | Build the Webway DNS zone before the nameserver change (`docs/dns/webway-zone.md`) | section 5 |
| 7 | Correct the five Shopify policies (`docs/legal/policy-corrections.md`), publish PAIA and Product Disclaimer pages on the shop | section 8 |
| 8 | Install the theme pieces on a copy of Fabric (`improved/shopify-theme-pieces/README.md`), rename the handles with redirects | section 9 |
| 9 | Real-device tests (`docs/qa/mobile-checklist.md`) | section 16 |
| 10 | Take a `shopify theme pull` of the live theme into the `site-backups` branch (needs a staff login; the rest of the backup is done) | section 12 |
| 11 | Merge `Code` into `master` if the GitHub Pages prototype should get the WhatsApp/phone fix (C9) | section 11 |
| 12 | Consider making the repo private and publishing only the site to Pages | section 12 |

## Found in the 27 Nov 2026 crawl (new)

- **C12** The live Terms (3 links), Refund, Shipping and Privacy policies link "www.winonathompson.com" to a
  Google search URL (`https://www.google.com/search?q=https%3A%2F%2Fwww.winonathompson.com`), another
  copy-paste artefact. Fix in `docs/legal/policy-corrections.md`; the advice site's `privacy.html` already
  links to the site itself.
- The live store also serves `/agents.md`, `/.well-known/ucp` and `/api/ucp/*` (Shopify's agent and
  commerce endpoints). The `.htaccess` now sends them to `shop.`.
- The store's .myshopify.com name is `winona-wcxdmbuv` (seen in the live account redirect), for the CLI.
