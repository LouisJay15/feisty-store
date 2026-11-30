# Webway DNS zone and cut-over (brief, sections 5 and 13)

Louis does these steps by hand; nothing here changes DNS. **Build the whole zone at Webway before
changing the nameservers**: changing nameservers moves no files or mail, and every record must already
exist at Webway (help.webway.host/a/point-domain-to-webway).

## Today (Xneelo, crawled 27 Nov 2026)

| Record | Value |
|---|---|
| NS | ns1/ns2.dns-h.com, ns1/ns2.host-h.net (registrar Tucows, expires 2 Jul 2028) |
| A `@` | 23.227.38.65 (Shopify) |
| CNAME `www` | shops.myshopify.com |
| MX | mail.winonathompson.com (129.232.137.11) |
| TXT SPF | `v=spf1 mx a include:spf.host-h.net ?all` |
| TXT | one `google-site-verification` (owner unknown) |
| DMARC | none |

## Target zone at Webway

| Name | Type | Value | Note |
|---|---|---|---|
| `@` | A | TODO(Louis): the Webway server IP from the hosting welcome email | advice site |
| `www` | A (or CNAME `winonathompson.com.`) | same | `.htaccess` sends www to the bare domain |
| `shop` | CNAME | `shops.myshopify.com.` | Feisty store; add `shop.winonathompson.com` in Shopify → Domains first |
| `mail` | A | TODO(Louis): Webway's mail server IP | so `mail.winonathompson.com` keeps working |
| `@` | MX 10 | `mail.winonathompson.com.` | after the mailboxes exist at Webway |
| `@` | TXT | SPF from Webway's guide, ending `~all` (not `?all`) | TODO(Louis): Webway's include |
| `default._domainkey` (or as shown) | TXT | DKIM key from the Webway panel | copy from cPanel/DirectAdmin |
| `_dmarc` | TXT | `v=DMARC1; p=none; rua=mailto:info@winonathompson.com` | start at `p=none`, tighten after a few weeks of reports |
| `@` | TXT | the new Google Search Console verification | the old record can go (O7) |
| `@` | CAA (only if any CAA exists) | `0 issue "letsencrypt.org"` | so the free certificate can be issued |

Google Workspace or Shopify Email may later need their own TXT/CNAME records; add them when set up.

## Order of work

1. **Webway hosting:** add winonathompson.com, upload `improved/dist/advice/` (with `.htaccess`) to
   `public_html`, test on the temporary URL. Check the headers with
   `curl -I https://<temporary-url>/` (see `improved/deploy/webway/README.md`).
2. **Mail:** create winona@ and info@ at Webway. Ask Webway support to migrate the Xneelo mail (free for
   hosting accounts), or IMAP-sync it.
3. **Zone:** create every record above at Webway.
4. **Shopify:** add `shop.winonathompson.com` (Settings → Domains). It verifies once the CNAME resolves.
5. **T-1 day:** lower the TTLs at Xneelo to 300 s.
6. **T-0:** change the nameservers to `dns1.webway.host` and `dns2.webway.host` where the domain is
   managed (TODO(Louis): Xneelo panel, or transfer to Webway; "Webway cannot change nameservers held
   at another registrar"). Make `shop.` the primary domain in Shopify. Publish the new theme.
7. Once the padlock works on the bare domain and `www`, the `.htaccess` HTTPS rule is already in place.
   Check every redirect: `bash tools/qa/test-htaccess.sh` does this against a local Apache; on the live
   host, run the same URLs with `curl -sI`.
8. Test a Payfast order, each form, one booking, and mail to winona@ and info@.
9. Keep Xneelo active for at least a week.
