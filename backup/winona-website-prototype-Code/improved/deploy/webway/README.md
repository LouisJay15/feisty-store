# Webway deploy (advice site)

Don't upload `improved/site/` directly: it is the prototype preview. Build the production site:

```bash
cd improved/build
APPS_SCRIPT_URL=https://script.google.com/macros/s/…/exec GA4_ID=G-XXXXXXX python3 dist.py
```

Upload **the contents of `improved/dist/advice/`** (including the hidden `.htaccess`) to `public_html`.
`dist.py` stops with a list if any page still has a placeholder; `--draft` builds anyway, for testing
on Webway's temporary URL.

## The `.htaccess`

`dist.py` copies `improved/deploy/webway/.htaccess` and fills in the CSP hash of the one inline script.

- Redirects every live Shopify URL 1:1 (brief, section 5), plus `/agents.md`, `/.well-known/ucp`,
  `/api/ucp/*` and the old Shopify sitemaps, to `shop.`. Forces HTTPS and the bare domain.
  `/index.html` → `/`. Unknown URLs get `404.html` with a real 404 status.
- Blocks dotfiles except `/.well-known/` (the free SSL certificate needs it).
- Headers: HSTS 1 year, nosniff, strict-origin-when-cross-origin, X-Frame-Options DENY,
  Permissions-Policy, and a CSP that allows only this site, Google Analytics (after consent) and the
  Apps Script forms. Fonts are self-hosted, so Google Fonts is no longer allowed.
- Cache: 1 year `immutable` for the hashed assets (`site.<hash>.css`), 5 minutes for HTML. Gzip.
- Tested on Apache 2.4 over HTTPS: `bash tools/qa/test-htaccess.sh` (58 checks) and
  `node tools/qa/csp-check.js` (no CSP violations on any page).

## Which Webway panel? (O6)

- **cPanel (Apache):** everything above works as is.
- **DirectAdmin (OpenLiteSpeed):** the redirects work (Webway: both panels read `.htaccess` rewrite
  rules), but OpenLiteSpeed ignores the `Header` lines. Check on the temporary URL:
  ```bash
  curl -sI https://<temporary-url>/ | grep -iE 'strict-transport|content-security|x-frame'
  ```
  If they are missing: ask Webway support to switch the package to cPanel or set the headers in the
  vhost; or put Cloudflare (Free) in front (Webway's guide: help.webway.host/a/cloudflare-with-webway)
  and add the same headers with a Response Header Transform Rule (copy them from `.htaccess`), SSL mode
  "Full", `mail` and the panel records "DNS only".

The DNS zone and cut-over steps are in `docs/dns/webway-zone.md`.
