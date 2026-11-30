# Webway deploy (advice site)

Upload the advice pages (everything in `site/` except `feisty/`) plus this `.htaccess` to `public_html`.

- `.htaccess` redirects all 20 live Shopify URLs 1:1, forces HTTPS and the bare domain, and sets security and cache headers.
- The redirects work on both Webway panels (cPanel/Apache and DirectAdmin/OpenLiteSpeed), as Webway's help centre states.
- The header and cache blocks only work on cPanel/Apache. On DirectAdmin/OpenLiteSpeed, see the fallback in section 5 of `CLAUDE_CODE_BUILD_BRIEF.md`.
- Once the site has self-hosted fonts and the final GA4 ID, tighten the CSP. Drop the Google Fonts hosts, and add only what is used.
