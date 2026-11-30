# Winona Thompson + Feisty: build and go-live plan

NovelTech (Louis and Otto). Last updated 26 November 2026.

This is the one place for how the new site gets from code to live. The theme code is in this repo. The decisions, owners and checklists are below.

## 1. Where we've landed

| Decision | What it means |
| --- | --- |
| The website stays on Winona's Shopify | Advice site and Feisty shop stay together on her Shopify store (Basic, US$29 a month on her card). Current URLs, products, PayFast and orders stay as they are. |
| The prototype becomes a custom Shopify theme | This repo. It replaces the stock Fabric theme Brandlytix used. Built and previewed on an unpublished copy first. Nothing changes on the live site until we press Publish. |
| DNS and email move to Webway | Brandlytix holds them in an Xneelo account today. We move them to Webway because it's cheaper. Shopify isn't affected beyond two DNS records (section 6). |
| GitHub is the shared space | Private repo, Otto as collaborator, connected to Shopify with the GitHub integration. Edit in VS Code or Cursor. |
| Winona is not a CFP | The site never says CFP or Certified Financial Planner. She is a Financial Adviser, representative of Liberty Group Ltd, working through Envestpro. |

## 2. What's in the theme

Two brands, two layouts, one theme:

- `layout/theme.liquid`: the advice site (paper, harbour, serif). Header and footer come from `sections/header-group.json` and `footer-group.json`.
- `layout/feisty.liquid`: the Feisty shop (plum, pink, bold). Its own header, footer, cart drawer and 18+ checkout declaration. Every Feisty template uses it.

Code languages: Liquid for structure and content, CSS split into four files (`base`, `components`, `motion`, `feisty`), and vanilla JavaScript split by job (`theme.js` motion, `cart.js` Ajax cart and 18+ gate, `product.js` variants, `booking.js` booking request, `effects.js` React Bits effects). No React, no build step, nothing to compile.

All copy from the prototype sits in section settings, so Winona or Otto can edit text in the Shopify editor without touching code. Numbers, emails, the FSP line and the 18+ wording sit in Theme settings once, and every page reads from there.

### Template to page map

| Shopify URL | Template | Status |
| --- | --- | --- |
| `/` | `index` | Existing |
| `/pages/individuals` | `page.individuals` | **Create page** |
| `/pages/business` | `page.business` | **Create page** |
| `/pages/financial-planning` | `page.financial-planning` | Existing, assign template |
| `/pages/protection-risk-management` | `page.protection` | Existing, assign template |
| `/pages/wealth-investment-management` | `page.investments` | Existing, assign template |
| `/pages/legacy-estate-planning` | `page.estate-planning` | Existing, assign template |
| `/pages/business-assurance-solutions` | `page.business-assurance` | Existing, assign template |
| `/pages/employee-benefit-solutions` | `page.employee-benefits` | Existing, assign template |
| `/pages/about` | `page.about` | Existing, assign template |
| `/pages/contact` | `page.contact` | Existing, assign template |
| `/pages/disclosures` | `page.disclosures` | **Create page** |
| `/blogs/news` | `blog` | Existing (Insights) |
| `/blogs/news/<article>` | `article` | Existing, paste new copy from `docs/content/` |
| `/pages/feisty` | `page.feisty` | Existing, assign template |
| `/pages/feisty-whats-inside` | `page.feisty-whats-inside` | **Create page** |
| `/pages/feisty-safety-tips` | `page.feisty-safety-tips` | **Create page** |
| `/pages/feisty-our-story` | `page.feisty-our-story` | **Create page** |
| `/products/feisty-standard-box` | `product` (default) | Existing |
| `/products/feisty™-cam-box` | `product.cam` | Existing, assign template |
| `/products/feisty-boojee-box` | `product.boujee` | Existing, assign template |
| `/collections/feisty-boxes`, `/cart` | `collection`, `cart` | Existing |

Redirects to add in Shopify admin (search for "URL redirects"): `/pages/services` to `/pages/individuals`, `/collections/frontpage` to `/pages/feisty`, `/blogs/news-1` to `/blogs/news`.

## 3. The repo and how we work in it

```
winona-theme/            the repo root is the theme (Shopify ignores the other folders)
  assets/ config/ layout/ locales/ sections/ snippets/ templates/
  docs/PLAN.md           this plan
  docs/content/          article copy to paste into Shopify
  docs/web-standards.md  the quality standards we build to
  tests/                 Playwright tests
  CLAUDE.md              context for Claude Code sessions
```

1. Louis creates a **private** repo (for example `noveltech/winona-theme`) and pushes this folder. Otto gets write access.
2. In Shopify: Online Store > Themes > Add theme > Connect from GitHub, pick the repo and the `main` branch. It arrives as an unpublished theme.
3. Day to day: branch, edit, open a pull request, the other partner reviews, merge. Shopify syncs `main` to the connected theme. When Winona edits text in the Shopify editor, Shopify commits that back to `main`, so pull before you start.
4. Bigger experiments (new effects, a Feisty redesign) get their own branch connected as a second unpublished theme, so Winona can preview them with a link.

Token use: each of us runs Claude on our own account. A Claude Team plan only matters if we want shared Projects. GitHub is the shared memory.

## 4. Go-live checklist

**Access and safety (before anything else)**
- [ ] Winona changes her Shopify password (it went over email and WhatsApp) and turns on two-step login
- [ ] Winona adds Louis and Otto as staff, or approves a collaborator request from our Shopify Partner account
- [ ] Remove Brandlytix staff or collaborator access
- [ ] Duplicate the current Fabric theme as a backup and name it `Fabric backup 26 Nov`

**Install**
- [ ] Upload `winona-thompson-feisty-theme.zip` (Online Store > Themes > Add theme > Upload zip) or connect GitHub
- [ ] Create the six new pages in section 2, with those exact handles, and assign every template in the table
- [ ] Assign `product.cam` and `product.boujee` to the two kits
- [ ] Add the three URL redirects
- [ ] Paste the two article bodies from `docs/content/` into the existing posts and tag them (`Retirement`, `Women & money`)
- [ ] Hide or delete the empty second blog (`news-1`)

**Theme settings to confirm (Customize > Theme settings)**
- [ ] Contact details: advice phone and WhatsApp `083 200 2648` (her "Financial Advice" WhatsApp line), Feisty `083 740 6232` (the "Support" line), emails, area served
- [ ] Compliance: footer FSP line, word for word from Liberty or Envestpro compliance
- [ ] Feisty: the 18+ declaration (Waldeck's wording, Waldeck to confirm), delivery note, swatch colours
- [ ] Effects: all on by default, each can be switched off
- [ ] App embeds: leave the old floating WhatsApp widget off. The theme has its own WhatsApp buttons, and the widget covered the hero buttons on phones.

**Test on the unpublished theme (Preview link)**
- [ ] Every page on a phone and a desktop
- [ ] Contact page: send a booking request and a message, confirm both arrive in Winona's inbox
- [ ] Newsletter sign-ups appear under Customers with the right tags
- [ ] Feisty: pick colours and options, add to cart, change quantity, remove
- [ ] Checkout is blocked until the 18+ box is ticked; a completed test order shows `Age 18+ declaration: Confirmed` under Additional details
- [ ] Run `npx playwright test -c tests` with `BASE_URL` and `PREVIEW_THEME_ID` set (see README)
- [ ] Lighthouse on the preview link: Performance, Accessibility, Best Practices and SEO all 95 or above
- [ ] Work through the Store Security and Compliance Checklist in the project

**Publish**
- [ ] Publish the new theme. Keep the Fabric backup for 30 days.
- [ ] Otto: Search Console sitemap resubmit, GA4 key events check (purchase, contact form, WhatsApp click, add to cart)

## 5. Content still needed

Everything in [square brackets] on the site is a placeholder. These need Winona, or her compliance team, before launch:

| Item | Where it shows | Who |
| --- | --- | --- |
| FSP disclosure line and FSP number | Footer, disclosures, hero trust line | Liberty or Envestpro compliance |
| Disclosures page text (compliance officer, PI cover, conflicts, complaints, POPIA) | `/pages/disclosures` | Compliance |
| Exact qualification wording ("Postgraduate Diploma in Financial Planning Law (NQF8)", Milpark) | Home, About | Winona, from her certificate |
| Client quotes | Home, hubs, service pages | Winona, approved by compliance |
| Booking: days, times, whether to use Calendly instead | Contact | Winona |
| Contact FAQ answers (first consultation, is it free, how she's paid) | Contact | Winona, compliance to check |
| Response time ("one working day") and where she meets clients | Contact | Winona |
| Professional body membership, media or talks | About | Winona |
| Feisty: what "Gifts Colours" means, so the option can get a clear name | Kit pages | Winona |
| Feisty: Boojee or Boujee (the product title says Boojee) | Kit pages and cards | Winona |
| Feisty: delivery areas and times | Cart, kit pages | Winona |
| Feisty: which items sit in which of the four groups | What's inside | Winona |
| Retirement checklist PDF and the email that sends it | Home sign-up | Winona writes, we set up Shopify Email |

Store data to fix in Shopify admin (not theme work):
- The Feisty Edition's compare-at price is R550, lower than its R699 price. Clear it.
- The Cam Edition handle has a ™ in it (`feisty™-cam-box`). Rename it to `feisty-cam-box` and Shopify adds the redirect.

## 6. DNS and email: Xneelo to Webway

Today the domain (registered to 2 July 2028 through Tucows), DNS and her `@winonathompson.com` mailboxes sit in Brandlytix's Xneelo account. Winona paid R2,580 for a year of it (INV-1006). The DNS snapshot taken before any change is in the project as `DNS snapshot before Xneelo transfer (26 Nov 2026).md`.

1. Decide whose name the Webway account is in. Winona's own account with us as admins costs us nothing and matches the Shopify setup. If it sits in ours, update clause 7.3 of the agreement and the Access Schedule.
2. Set up the Webway hosting or mail package, and recreate every mailbox that exists today (at least `winona@` and `info@`).
3. Get the domain released. Brandlytix, as the Xneelo account holder, has to give the transfer code or approve the move. Winona asks; we handle the rest.
4. Before switching, recreate these records at Webway:
   - `A @ 23.227.38.65` (Shopify)
   - `CNAME www shops.myshopify.com` (Shopify)
   - The `google-site-verification` TXT record (until Otto re-verifies Search Console)
   - MX, SPF and DKIM as Webway gives them for its mail service
   - `DMARC` at `p=none` to start; tighten after 2 to 4 weeks of clean reports
5. Switch the name servers (or complete the transfer) on a quiet evening, then copy old mail across with IMAP.
6. Check against the snapshot: the site loads, Shopify shows the domain as connected, and mail goes both ways from `winona@` and `info@`.
7. Ask Brandlytix about the unused months on INV-1006. That's Winona's call.

## 7. React Bits effects

React Bits components are React; a Shopify theme doesn't run React. These are rebuilt in `effects.js` as small vanilla modules. Each has its own switch in Theme settings > Effects, and they all turn off for visitors who prefer reduced motion.

| Effect (React Bits name) | Where | Why it fits |
| --- | --- | --- |
| Blur Text | Every page heading, both brands | Calm, premium entrance that suits the serif headings |
| Count Up | "20+ years" in the trust line and About | Small proof point that rewards the scroll |
| Spotlight Card | Advice service cards (desktop) | Quiet hover feedback, harbour tint |
| Scroll Reveal | Big quotes (About, service pages) | The quote reads itself as you scroll |
| Scroll Velocity | Feisty marquee | Reacts to scroll speed and direction, very Feisty |
| Click Spark | Feisty pink buttons and colour swatches | Playful confirmation on add to cart |
| Magnet | Feisty pink buttons (desktop) | Draws the eye to the main actions |
| Tilted Card | Feisty kit cards (desktop) | Makes the kits feel physical |
| Shiny (inspired by Shiny Text) | "On sale" badges | Draws attention to the discount |

Left out on purpose: the WebGL backgrounds (Silk, Aurora, Plasma and similar). They cost load time and battery, and the drawn logo already carries the motion.

## 8. Quality check against our web standards

Measured on the local preview built from this theme with her live product data, 26 November 2026.

| Category | Check | Status | Notes |
| --- | --- | --- | --- |
| Shopify | Theme Check | PASS | 0 errors. 3 warnings for Google Fonts being remote |
| a11y | Lighthouse Accessibility | PASS | 100 on home, Feisty, kit page and contact |
| SEO | Lighthouse SEO | PASS | 100 on the same pages |
| Best practice | Lighthouse Best Practices | PASS | 100 |
| Performance | LCP image priority | PASS | Hero portrait and kit image load eagerly with `fetchpriority="high"` |
| Performance | Width and height on images | PASS | Every `<img>`, no layout shift from images |
| Performance | Modern image formats | WARN | Shopify serves WebP and AVIF for images picked in the editor. The built-in fallback photos are JPGs: upload them through the image pickers after install |
| Performance | Fonts | WARN | Google Fonts with `display=swap` and preconnect. Self-hosting the two fonts would allow preloading |
| Performance | Scripts | PASS | All theme scripts `defer`, no libraries |
| Performance | Lighthouse Performance | TO DO | Measure on the Shopify preview link; the local preview isn't representative |
| a11y | Labels, focus rings, contrast | PASS | Every input labelled, `:focus-visible` rings, contrast checked by Lighthouse |
| a11y | Reduced motion | PASS | Every animation and effect turns off |
| SEO | One H1 per page, no skipped heading levels | PASS | All 24 rendered pages |
| SEO | Meta description | PASS | Shopify SEO field first, then a per-brand fallback in Theme settings. Otto writes one per page (120 to 155 characters) |
| SEO | Canonical, `lang`, Open Graph, Twitter | PASS | In both layouts |
| SEO | Structured data | PASS | FinancialService and WebSite (home), BreadcrumbList, Article, Product, FAQPage. All 28 blocks parse |
| SEO | robots.txt and sitemap | PASS | Shopify generates both |
| Security | HTTP headers | N/A | Set by Shopify, not the theme |
| Security | Form handling | PASS | Shopify contact and customer forms (Shopify adds spam protection). No custom HTML from visitors is rendered |
| Testing | Playwright | PASS | 27 pass, 1 skipped (mobile-only menu test on desktop) |

## 9. Scope and money

The R3,000 once-off in the draft agreement was priced as fixes to the existing Shopify site. The visual refresh was a separate option at about 50 hours (R30,000). This theme is that refresh. If it's part of the R3,000 deliberately, add it to clause 3 before the attorney sees the agreement, so the scope matches the work.
