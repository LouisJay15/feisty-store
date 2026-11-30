# The Feisty™ store

This repository is the Feisty™ shop by Winona Thompson, built on the Halden e-commerce starter. This page covers what is in the store, how the kits get into Supabase, how shoppers pay today, the Payfast plan, and what is still waiting on Winona.

The earlier work (the Shopify themes, the prototype, the live-store snapshot, the build brief and plan) is kept on the branch `backup/winona-latest-2026-11-30`, in `backup/`.

## What is in the store

| | |
| --- | --- |
| Look | Dark purple pages, Feisty Pink (`#FF5FA8`) accent, Cormorant Garamond headings. A new store starts this way; the dashboard (Storefront) can still change it. |
| Name and money | Feisty™, South African rand (shown as `R 1,999`), English. |
| Kits | 3 products in one category, **Safety kits**. Details below. |
| Ordering | **Order on WhatsApp**, to the Feisty™ number +27 83 740 6232. Bank transfer and pay on delivery are off (see *Payments*). |
| 18+ | Every order — website or WhatsApp — needs the shopper to tick *"I confirm I am 18 or older and may lawfully own the products in my order."* The server refuses the order otherwise, and the order's history records the confirmation. The Terms (clause 3.1) only allow adults to buy. |
| Delivery | One option, *Courier in South Africa*: licensed dangerous-goods courier, adult (18+) signature with ID, no PO boxes or lockers. The live Shipping policy is on the Shipping page. |
| Shopper accounts | Halden has **no customer login**: public sign-ups are off for safety, and each shopper follows their order on a private link (`/orders/<id>?key=…`) shown right after ordering. The only login is the admin dashboard at `/admin`. |

### The kits

| Kit | URL | Price | Was | Choices | Photos |
| --- | --- | --- | --- | --- | --- |
| Feisty™ Edition (12+ items) | `/products/feisty-edition` | R699 | — (see below) | 6 colours × 3 gift colours = 18 | kit, what's included, 6 keychain colours |
| Feisty™ Cam Edition (17+ items) | `/products/feisty-cam-edition` | R1,299 | R1,650 | 3 gift colours (the kit is purple) | kit, what's included, purple keychain |
| Feisty™ Boujee Edition (25+ items) | `/products/feisty-boujee-edition` | R1,999 | R2,499 | 6 colours × 3 gift colours = 18 | kit, what's included, 6 keychain colours |

Sources: the live store's `products.json` (saved 27 Nov 2026) for prices, choices and SKUs, and the prototype (`winona-website-prototype`, branch `Code`) for the wording, item lists, swatch colours and photos. The code is `src/lib/feisty/catalog.ts`.

Decisions made while migrating:

- **No "™" in URLs.** The live Cam URL was `/products/feisty™-cam-box`.
- **"Boujee"**, as in the prototype. The live store spells it "Boojee"; Winona still has to confirm (brief, conflict C6).
- **The Feisty Edition's "was" price is dropped.** Live it was R550, *lower* than its R699 price (conflict C5). Set the right one in the dashboard once Winona confirms it, or leave it empty.
- **"Gift colours"** keeps the live *Gifts Colours* choice (Colour only / Colour + White / Colour + Black). What each adds is not explained anywhere yet (open item O4), so the shop doesn't explain it either.
- Cam and Boujee say on the page that they contain **pepper spray (60ml) and a diamante self-defence taser**, and every kit says it is for buyers aged 18 and over.
- Stock is not tracked, as on the live store. Switch it on per product in the dashboard if wanted.

## Loading the kits into Supabase — Louis

Nothing changes in the database structure, so there is no migration and **no new environment variable** on Hostinger: the store still needs only `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`.

On the computer that has the store's `.env.local` (the one used for `npm run setup`), after this branch is merged:

```bash
git pull
npm ci
npm run db:seed:feisty -- --dry-run
npm run db:seed:feisty
```

The dry run only prints what would happen. The real run:

1. removes Halden's 30 demo products, 5 categories and 3 collections (only rows marked as demo — never an order, never anything made in the dashboard);
2. adds the Safety kits category and the 3 kits;
3. replaces the store settings with Feisty™'s **only while the store is still called "Halden"**, keeping the shop address and logo set in the dashboard.

It is safe to run again: kits already in the store are left exactly as they are. `--update` puts the 3 kits back to the catalog's version, `--settings` applies Feisty™'s settings even when the store already has its own name, and `--keep-demo` leaves the demo products in. The shop shows the change within a minute.

The script was tested against the real schema (all migrations, on an in-process Postgres) behind a stand-in for Supabase's API — dry run, real run, a second run, `--update`, and a URL clash — but not yet against the live Supabase project.

## After loading — in the dashboard

1. **Settings → Delivery: set the courier fee.** It is R0 for now because the live fee isn't known, so checkout and the WhatsApp order message show delivery as *Free*. Fix this before taking orders.
2. **Settings → Store → Shop address:** the store's public address (for example `https://shop.winonathompson.com`).
3. **Settings → Checkout and payment:** once Winona sends her bank details, add them and turn on *Bank transfer* (see below).
4. **Settings → Contact and WhatsApp:** add the physical address once Winona confirms which version is right (conflict C3).
5. **Settings → Pages:** the Shipping policy is in. Paste the Returns policy without its first line ("Here is the Returns and Refunds Policy with all citation brackets removed…", conflict C2), and the Privacy policy. Each policy box holds up to 5,000 characters; the live Returns (about 5,400) and Privacy (about 6,900) policies are longer, so they need shortening or a code change to raise the limit. Halden has no Terms page yet; the live Terms (about 15,800 characters) need one. Both are follow-ups.
6. Optional: a logo (Settings → Store).

## Payments

### What Halden does today

Halden takes **no card payments**. It offers three ways to order, each switched on or off in Settings → Checkout and payment:

| Method | What happens | Feisty™ now |
| --- | --- | --- |
| Order on WhatsApp | The order is written out as a WhatsApp message to the store; payment is arranged in the chat. It shows in Orders as a *WhatsApp handoff* until Winona marks it received. | **On** |
| Bank transfer (EFT) | The order is placed on the site, then the shopper sees the bank details and reference; Winona marks it paid when the money arrives. | Off — needs Winona's bank details |
| Pay on delivery | Cash to the driver. | Off — the courier only hands over to an adult with ID, and the live store took payment up front |

Stripe is not available for South African merchants, and Halden doesn't use it anyway. **Recommendation for launch:** WhatsApp plus bank transfer (EFT), then Payfast.

### Plan: Payfast

The live Shopify store already takes payment through Payfast (Terms: "Payment Gateway… currently Payfast"). Adding Payfast to this store is a separate piece of work. Nothing below is built yet. Check each step against Payfast's developer documentation (developers.payfast.co.za) when it is built.

1. **Payfast account:** use Winona's existing merchant account. Ask Payfast to add the new shop address to it, and confirm that the account may still be used for pepper spray and tasers (their acceptable-use rules).
2. **Settings:** a new checkout method, *Pay by card (Payfast)*, switched on in the dashboard like the others. Orders get a new payment method `payfast` (a small database migration: the `orders.payment_method` check gains `payfast`).
3. **Checkout:** after the 18+ check and the order is saved (Received, unpaid), the shopper goes to Payfast's payment page with the order number and total, signed with the merchant passphrase. `return_url` goes back to the private order page; `cancel_url` goes back to the bag.
4. **Payment notification (ITN):** a new route, `/api/payfast/notify`, that Payfast calls when a payment completes. It may only mark an order paid after it checks four things: the signature, that the request comes from Payfast, that the amount equals the order total, and Payfast's own confirmation of the notification. Then it records the payment on the order's history. The shopper's return to the site never counts as proof of payment.
5. **Environment variables on Hostinger** (secret, never in GitHub): `PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`, `PAYFAST_PASSPHRASE`, and `PAYFAST_MODE` (`sandbox` or `live`).
6. **Testing:** with a Payfast sandbox account first — a completed payment, a cancelled one, and a tampered amount that must be refused — then one real low-value payment.

**Yoco** is the alternative: its Checkout API creates a hosted payment page from the server and confirms payments by webhook. The structure would be the same (steps 2–6), with Yoco's secret key in place of the Payfast keys. Payfast is the better first choice because the account already exists.

## Still waiting on Winona

From the build brief (`backup/CLAUDE_CODE_BUILD_BRIEF.md`, section 15):

- **Courier fee**, and the courier's name if it should be shown.
- **Bank details** for bank transfer.
- **O4:** what each *Gift colours* choice adds.
- **C5:** the Feisty Edition's real "was" price, if any.
- **C6:** "Boujee" or "Boojee".
- **C1:** the Feisty™ phone and WhatsApp number (the store uses 083 740 6232, from the live WhatsApp widget).
- **C3:** the physical address (the Terms and the Contact information page differ).
- **C7:** the Product Disclaimer the Terms refer to.

## Notes for developers

- The Feisty™ catalog and settings live in `src/lib/feisty/` (tested in `feisty.test.ts`). The photos are in `public/feisty/`.
- A brand-new **local** store (no Supabase, `npm run dev`) starts as Feisty™. Halden's 30-product sample store (`src/lib/demo/`) is still in the code because the end-to-end tests are written around it; they start it with `STORE_SEED=halden-demo`. Never set that on Hostinger.
- `Settings → Demo content` in the dashboard still offers Halden's sample products. It is harmless (the kits are not demo content, so *Remove demo content* never removes them), but don't click *Add demo content* on the live store.
- The 18+ rule is in `src/lib/domain/checkout.ts` (`adult`, `adult_required`), with the wording in all four shop languages in `src/lib/i18n/`.
