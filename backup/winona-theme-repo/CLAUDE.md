# Context for Claude Code

This repo is the Shopify theme for winonathompson.com (Winona Thompson, financial adviser) and her Feisty™ personal safety shop. NovelTech (Louis Nienaber and Otto Venter) build and run it. Read `docs/PLAN.md` first.

## Build to these standards
Follow `docs/web-standards.md` (performance, accessibility, CSS, SEO, testing), applied to a Shopify theme. Security headers, robots.txt and the sitemap are Shopify's job.

## Facts that must not drift
- Winona is a Financial Adviser and a representative of Liberty Group Ltd, through Envestpro. She is **not** a CFP. Never write CFP or Certified Financial Planner.
- FSP numbers and disclosure wording come only from her compliance team, and live in Theme settings > Compliance.
- Advice contact: 083 200 2648 (WhatsApp 27832002648). Feisty support: 083 740 6232. Both in Theme settings > Contact details.
- Feisty sells age-restricted products. Checkout needs the required, unticked 18+ declaration (`snippets/age-check.liquid`). Never render express or dynamic checkout buttons.
- FEISTY is a pending trade mark application, class 8. Don't call it registered.

## Code conventions
- Liquid, CSS and vanilla JS only. No React, no build step.
- Copy goes in section settings or Theme settings, not hard-coded in Liquid.
- Motion: reveal with `data-reveal`; everything must show in the theme editor (`html.design-mode`) and under reduced motion. Re-initialise on `shopify:section:load`.
- Effects live in `assets/effects.js`, each behind a Theme settings switch.
- Writing style for site copy and docs: natural and plain, South African English, no em dashes.

## Checks before a pull request
1. `shopify theme check --path .` with 0 errors
2. `cd tests && npx playwright test` against a preview theme
3. Lighthouse on the preview link: 95 or above in every category
