# Build

Python 3.12+ (the builders use nested quotes in f-strings), no packages needed for the pages (Pillow for `images.py`).

| Command | What it does |
|---|---|
| `python3 build_advice.py && python3 build_feisty.py` | Prototype preview into `../site/` (all 20 advice pages and 7 Feisty pages). Forms are demos unless `APPS_SCRIPT_URL` is set |
| `APPS_SCRIPT_URL=… GA4_ID=… python3 dist.py` | Production advice site into `../dist/advice/` for Webway (see `../deploy/webway/README.md`). Fails while placeholders remain; `--draft` to build anyway |
| `python3 images.py` | WebP copies of the photos at 360/540/720 px and full size. Run after changing a photo |
| `python3 shopify_css.py` | Regenerates `../shopify-theme-pieces/assets/feisty-sections.css` from `site.css`. Run after changing `site.css` |

Settings (environment variables; none are secret, they all end up in public pages):

| Variable | Default | Use |
|---|---|---|
| `BASE_URL` | `https://winonathompson.com/` | canonical, Open Graph, JSON-LD, sitemap |
| `APPS_SCRIPT_URL` | empty (demo forms) | the forms and booking web app (`booking-appscript/README.md`) |
| `GA4_ID` | empty (no analytics, no banner) | the new GA4 measurement ID; loads only after cookie consent |
| `SHOP_URL` | `https://shop.winonathompson.com/` | links to the shop, Terms link, JSON-LD `sameAs` |
| `SITE_OUT` | `../site/` | output folder |

Content: page copy is in `advice_data.py` and the builders; the live privacy policy is in
`../content/privacy-policy.html` (copied word for word by `tools/legal_import.py`).

## Tests

```bash
node ../../tools/qa/e2e-forms.js                 # forms and booking against the real Apps Script code
node ../../tools/qa/css-equivalence.js snapshot <siteDirA> a.json   # then: compare a.json b.json
cd ../../booking-appscript && npm test           # Apps Script unit tests
```
