# Winona Thompson + Feisty: Shopify theme

Custom Online Store 2.0 theme for winonathompson.com: Winona Thompson's financial planning practice and the Feisty™ personal safety shop, on one Shopify store. Built from the approved 22-page prototype by NovelTech.

Start with [docs/PLAN.md](docs/PLAN.md) for decisions, the page map, the go-live checklist and what content is still needed.

## Layout

| Folder | What's in it |
| --- | --- |
| `layout/` | `theme.liquid` (advice site), `feisty.liquid` (shop), `password.liquid` |
| `sections/` | `wt-*` advice sections, `fy-*` Feisty sections, `main-*` Shopify page types, header and footer groups |
| `snippets/` | Shared pieces: the drawn mark, kit card, cart drawer, 18+ declaration, contact links |
| `templates/` | One JSON template per page type, holding the prototype copy |
| `assets/` | `base.css`, `components.css`, `motion.css`, `feisty.css`; `theme.js`, `effects.js`, `cart.js`, `product.js`, `booking.js`; photos and logo marks |
| `docs/` | Plan, article copy, web standards |
| `tests/` | Playwright end-to-end tests |

Shopify's GitHub integration only reads the theme folders, so `docs/` and `tests/` live here safely.

## Work on it

```bash
# preview against her store (needs staff or collaborator access)
shopify theme dev --store <her-store>.myshopify.com

# lint
shopify theme check --path .

# end-to-end tests against an unpublished theme
cd tests && npm install && npx playwright install chromium
BASE_URL=https://winonathompson.com PREVIEW_THEME_ID=<theme id> npx playwright test
```

## Rules of the road

- Never put a password in the repo, an email or WhatsApp. Access is by invitation only.
- Financial-services wording only changes with compliance sign-off. Feisty product and legal wording only with Waldeck's.
- Winona is not a CFP. Don't use CFP or Certified Financial Planner anywhere.
- Phone numbers, emails, the FSP line and the 18+ wording live in Theme settings, never hard-coded.
- Every animation must switch off under `prefers-reduced-motion` and must not hide content in the theme editor.
