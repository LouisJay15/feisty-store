# Shopify policy corrections (brief, section 8)

> **Update 29 Nov 2026:** the attorneys' "General Terms and Conditions" replaces the live **Terms of
> service, Refund policy and Privacy policy**. Paste the files in `docs/legal/shopify-policies/` instead of
> correcting the old texts (steps in `improved/shopify-theme-pieces/README.md`). That also removes the
> refund policy's copy-paste first line (C2) and the Google-search links (C12) from those three. The
> sections below still apply to the **Shipping policy** and **Contact information**; the Terms and Refund
> sections are kept for the record. Points to confirm with the attorneys are in `TODO.md`.

The live policies stay the base text (Q18). These are the **only** changes, taken from the live text
crawled on 27 Nov 2026 (`site-backups` branch, `backup/2026-11-27/policies/`). Paste them in the admin:
Settings → Policies. Where the right wording depends on a fact Winona has not confirmed, it says
TODO(Winona) instead of guessing. Legal wording changes need Winona's (or her adviser's) approval.

## All policies: the website link (C12, new) and the domain

In the Terms (3 places), Refund, Shipping and Privacy policies, the text "www.winonathompson.com" links to
`https://www.google.com/search?q=https%3A%2F%2Fwww.winonathompson.com`.

| Policy | Find | Replace with |
|---|---|---|
| Terms: Important notice, clause 1.1, Schedule "Website" | link "www.winonathompson.com" → Google search | text **shop.winonathompson.com**, link `https://shop.winonathompson.com/` |
| Refund policy, opening paragraph | same | same |
| Shipping policy, opening sentence | same | same |
| Privacy policy, opening paragraph | same | same (the advice site's own copy, `/privacy.html`, keeps winonathompson.com) |

In the rich-text editor: select the link, edit it, paste the new address. Check with "View" that it no
longer goes to google.com.

## Terms of service

| Clause | Live text | Change |
|---|---|---|
| 1.2 and 12.1 | "…our Warning, Disclaimer, Limitation of Liability and Indemnity (the "Product Disclaimer"), which is incorporated into these Terms by reference" | No text change. Publish the Product Disclaimer as a page (`/pages/product-disclaimer`, TODO(Winona): the text) and link "Product Disclaimer" in 1.2 to it (C7) |
| 5.2 | "All prices are in South African Rand and exclude VAT." | If the company is not VAT-registered (Schedule: VAT number N/A): "All prices are in South African Rand. VAT is not charged; the seller is not VAT-registered." TODO(Winona): confirm (C4) |
| Schedule, Physical address | "63 Willson Street, Fairland, 2030" | TODO(Winona): the one confirmed address (C3) |

## Refund policy

| Where | Change |
|---|---|
| First line | **Delete** "Here is the Returns and Refunds Policy with all citation brackets removed, ready to copy and paste into Shopify:" (C2) |
| Second line | The heading "Return and Refund Policy" can stay |
| Opening paragraph | Website link, as above |

## Shipping policy

| Where | Change |
|---|---|
| Opening sentence | Website link, as above |
| Optional | Name the courier once Winona confirms it (Q7) |

## Privacy policy (shop)

| Where | Change |
|---|---|
| Opening paragraph | Website link, as above |
| 8. Cookies | It mentions "our cookie banner": switch on Settings → Customer privacy → Cookie banner for South Africa on `shop.` |

The advice site's `/privacy.html` is the same text plus TODO notes for what the advice site adds
(forms, booking, newsletter, Google as an operator, cross-border transfer, retention); see `TODO.md`.

## Contact information

Live text:
> Trade name: Winona Thompson · Phone number: +27 83 740 6232 · Email: winona@winonathompson.com ·
> Physical address: Winona Thompson, 63 Willson Street, Fairlands, Johannesburg, Gauteng, 2170, South Africa

| Field | Change |
|---|---|
| Trade name | The full legal name **WINONA THOMPSON DOT COM (PTY) LIMITED** (ECTA s43; as in the Terms' Schedule). Louis is confirming it with Winona (C4) |
| Phone and email | They mix the Feisty number with the advice email (C1). For the shop: **083 740 6232** with **info@winonathompson.com** (the Feisty pair), once Winona confirms |
| Physical address | TODO(Winona): the one confirmed address (C3) |

## New pages on `shop.`

| Page | Status |
|---|---|
| PAIA manual | Draft at `improved/site/paia-manual.html` (section 51, Information Regulator template order). Publish the approved text on both sites |
| Product Disclaimer | TODO(Winona): the text (C7) |
