# The Feisty™ store

This repository is the Feisty™ shop by Winona Thompson, built on the Halden e-commerce starter and hosted on **Netlify** (free plan), with its data in Winona's existing **Supabase** project and payments through **Payfast**.

The earlier work (the Shopify themes, the prototype, the live-store snapshot, the build brief and plan) is kept on the branch `backup/winona-latest-2026-11-30`, in `backup/`.

**Contents:** [What is in the store](#what-is-in-the-store) · [Netlify](#netlify--deploying) · [Environment variables](#environment-variables) · [Supabase](#supabase--the-existing-project) · [Payfast](#payfast) · [Keep-alive](#supabase-keep-alive) · [Dashboard steps](#after-the-first-deploy--in-the-dashboard) · [Security](#security) · [Still waiting on Winona](#still-waiting-on-winona)

## What is in the store

| | |
| --- | --- |
| Look | Dark purple pages, Feisty Pink (`#FF5FA8`) accent, Cormorant Garamond headings. |
| Name and money | Feisty™, South African rand (`R 1,999`), English. |
| Kits | 3 products in one category, **Safety kits** (below). |
| Paying | **Card or instant EFT through Payfast**, once the Payfast keys are set on Netlify, and **Order on WhatsApp** (+27 83 740 6232). Bank transfer and pay on delivery are off. |
| 18+ | Every order — Payfast or WhatsApp — needs *"I confirm I am 18 or older and may lawfully own the products in my order."* ticked. The server refuses the order otherwise, and the order's history records it (Terms, clause 3.1). |
| Delivery | *Courier in South Africa*: licensed dangerous-goods courier, adult (18+) signature with ID, no PO boxes or lockers. The live Shipping policy is on the Shipping page. |
| Shopper accounts | None yet: each shopper follows their order on a private link shown after ordering. The database already keeps customer data private (see *Supabase*), ready for customer sign-in later. The only login today is the dashboard at `/admin`. |

### The kits

| Kit | URL | Price | Was | Choices |
| --- | --- | --- | --- | --- |
| Feisty™ Edition (12+ items) | `/products/feisty-edition` | R699 | — | 6 colours × 3 gift colours = 18 |
| Feisty™ Cam Edition (17+ items) | `/products/feisty-cam-edition` | R1,299 | R1,650 | 3 gift colours (the kit is purple) |
| Feisty™ Boujee Edition (25+ items) | `/products/feisty-boujee-edition` | R1,999 | R2,499 | 6 colours × 3 gift colours = 18 |

Sources: the live store's `products.json` (27 Nov 2026) and the prototype (`winona-website-prototype`, branch `Code`). Decisions: no "™" in URLs; "Boujee" spelling; the Feisty Edition's live "was" price of R550 (lower than its price) is dropped until Winona confirms the right one; the live *Gifts Colours* choice is kept as *Gift colours* but not explained until Winona says what each adds; Cam and Boujee say they contain pepper spray and a taser; stock is not tracked. Code: `src/lib/feisty/catalog.ts`.

## Netlify — deploying

`netlify.toml` holds everything Netlify needs: the build command, Node 22, Netlify's official Next.js runtime (`@netlify/plugin-nextjs`, pinned in `package.json`), the security headers and the keep-alive function. Nothing in Netlify's build settings needs changing.

1. **Netlify → Add new project → Import an existing project → GitHub →** `LouisJay15/feisty-store`. Choose branch **main**. Netlify reads `netlify.toml`, so leave the build settings it shows as they are.
2. **Before the first deploy, add the environment variables** (next section): *Site configuration → Environment variables → Add a variable*.
3. **Deploy.** Every push to `main` redeploys; every pull request gets its own *Deploy Preview* address — good for trying Payfast's sandbox before going live.
4. Optional: **Domain management** → add Winona's domain (for example `shop.winonathompson.com`); Netlify issues the HTTPS certificate.

## Environment variables

Add these in Netlify (*Site configuration → Environment variables*). Keep the default scopes (builds, functions and runtime). Where Netlify offers *Contains secret values*, tick it for the secret ones. Never put any of them in GitHub, a chat or an email; `.env.example` lists them with placeholders only.

| Name | Value | Secret? |
| --- | --- | --- |
| `SUPABASE_URL` | Supabase → the project → **Connect** (or *Integrations → Data API*): `https://<ref>.supabase.co` | no |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase → **Project Settings → API Keys → Publishable key** (`sb_publishable_…`) | no |
| `SUPABASE_SECRET_KEY` | Same page → **Secret keys** (`sb_secret_…`). Server only: full database access. | **yes** |
| `PAYFAST_MERCHANT_ID` | Winona's Payfast merchant ID (digits) | no |
| `PAYFAST_MERCHANT_KEY` | Her merchant key | yes |
| `PAYFAST_PASSPHRASE` | The passphrase set in her Payfast account's integration settings (it must match exactly) | **yes** |
| `PAYFAST_SANDBOX` | `true` only while testing with Payfast's **sandbox** merchant details; leave it out for real payments | no |

Use the current Supabase keys, not the *Legacy* anon/service_role ones. Nothing may be named `NEXT_PUBLIC_…` — those are sent to every browser.

A tidy way to test safely: in Netlify, give the Payfast variables **different values per deploy context** — the live merchant on *Production*, and the sandbox merchant plus `PAYFAST_SANDBOX=true` on *Deploy Previews*.

## Supabase — the existing project

Use the project set up earlier with Louis's Claude chats; don't create a new one. Its database already has the store's tables, with row-level security on every table (`npm run db:check` checks it from the outside).

**1. Apply the new database migration.** It adds the Payfast payment method, the server-only function that records a verified payment, customer profiles, the customer-orders function and the database rate limits. It is safe to run again. Either:

- on the computer with the store's `.env.local` (where `npm run setup` ran), after `git pull` and `npm ci`:

  ```bash
  npm run db:migrate
  ```

- or in **Supabase → SQL Editor → New query**: paste the whole of `supabase/migrations/20261130000000_feisty_payfast_customers.sql` and click **Run**.

**2. Load the kits** (same computer):

```bash
npm run db:seed:feisty -- --dry-run
```

```bash
npm run db:seed:feisty
```

The dry run only prints the plan. The real run removes Halden's 30 demo products (only rows marked as demo — never an order), adds the Safety kits category and the 3 kits, and gives the store Feisty™'s settings while it is still called "Halden" (keeping the shop address and logo). Running it again changes nothing; `--update` resets the 3 kits to the catalog's version, `--settings` re-applies Feisty™'s settings, `--keep-demo` leaves the demo products in.

**3. Check it:**

```bash
npm run db:check
```

**4. Leave public sign-ups off** (*Authentication → Sign In / Providers → Allow new users to sign up*: off). `npm run setup` turned it off; the store has no customer sign-in yet.

### What the database rules allow

Row-level security is on for every table:

| Who | Can |
| --- | --- |
| Anyone (shoppers) | Read the store settings, visible categories and collections, and active products. Nothing else: no orders, no profiles, no writes. |
| A signed-in customer | The same, plus **their own** profile (read, create, edit) and **their own** orders through `my_orders()` — which leaves out the seller's internal note and the order link's secret. Never anyone else's. |
| An admin (`admin_users`) | Manage the catalog and settings, read and progress orders, read profiles. |
| The website's server (secret key) | Create orders, record verified Payfast payments (`record_payfast_payment`), count rate limits. |

## Payfast

How it works:

1. At checkout the shopper picks **Pay by card or instant EFT**, ticks the 18+ box, and the order is saved (*Received*, unpaid).
2. They go to Payfast's page with a signed form, and pay there. Cancelling brings them back to their order, where **Pay now with Payfast** lets them try again.
3. Payfast sends its notification (ITN) to `https://<your-site>/api/payfast/notify`. The order is marked **paid only after all four checks pass**: the signature with the passphrase; the sender's address belongs to Payfast; `amount_gross` equals the order total; and Payfast's own validation service answers `VALID` for the same data. The database re-checks the amount and pays an order once. **The shopper's return to the site never marks anything paid.**
4. In the dashboard the order shows *Paid*, with *"Paid with Payfast (payment …)"* in its history. Confirm and send it as usual.

Nothing needs setting in Payfast's dashboard for the notification address: the store sends it with each payment. **Do** make sure the passphrase in Payfast's integration settings is set and is exactly `PAYFAST_PASSPHRASE`.

**Test before going live:** with the sandbox merchant details and `PAYFAST_SANDBOX=true` (on a Deploy Preview, say): place an order, pay on the sandbox page, and check the order turns *Paid* within a minute. Then cancel one and check it stays unpaid. Netlify → *Logs → Functions* shows each notification's result as a `[payfast]` line (ids and reasons only, never a shopper's details).

Before taking real payments, compare the list of Payfast's sending addresses in `src/server/payfast.ts` (`PAYFAST_RANGES`) with Payfast's current developer documentation. It couldn't be fetched while this was built. If Payfast sends from an address not on the list, the log says `rejected: not from Payfast (<address>)` and the order stays unpaid: add the address and redeploy.

## Supabase keep-alive

Supabase pauses a free project after about a week without activity, which would take the shop offline. `netlify/functions/supabase-keepalive.mts` is a **Netlify scheduled function** that reads one row of the store's public settings **once a day** (03:17 UTC), using only the publishable key. It needs no setup beyond the environment variables above; its runs show under Netlify → *Logs → Functions*. If the project is ever paused anyway, restore it from the Supabase dashboard.

## After the first deploy — in the dashboard

Sign in at `https://<your-site>/admin` with the dashboard email and password from `npm run setup`.

1. **Settings → Delivery: set the courier fee.** It is R0 until then, so checkout and the WhatsApp message say *Free*.
2. **Settings → Store → Shop address:** the site's address (the `netlify.app` one, or Winona's domain once connected). Payfast's return and notification links use it.
3. **Settings → Checkout and payment:** *Pay by card or instant EFT (Payfast)* is on. The panel says whether the server has the Payfast keys, and whether it is in sandbox mode.
4. **Settings → Contact and WhatsApp:** the physical address, once Winona confirms which version is right.
5. **Settings → Pages:** the Shipping policy is in. Paste the Returns policy without its first line ("Here is the Returns and Refunds Policy…"), and the Privacy policy. Each box holds up to 5,000 characters, and the live Returns (about 5,400) and Privacy (about 6,900) texts are longer, so they need shortening for now. A Terms page is a follow-up.

## Security

- **Secrets** live only in Netlify's environment and the local `.env.local` (ignored by git). Tests fail if a secret is read outside a server-only module, if browser code imports server code, or if a `NEXT_PUBLIC_` variable appears; `npm run privacy:check` scans the built files a browser receives.
- **Headers** (`netlify.toml` and `next.config.mjs`): HSTS, `nosniff`, a strict referrer policy, no framing by other sites (none at all for `/admin`), and a content security policy limited to `base-uri`, `object-src` and `frame-ancestors`, so it can never block the pages or Payfast's form.
- **Rate limits** are kept in the database, so they hold across Netlify's servers: sign-in (per address and per account), checkout, uploads and the setup form. Sign-in, setup and checkout also carry a **honeypot** field. The shop has no separate contact form — shoppers reach the store on WhatsApp or by email.
- **18+** at checkout, checked on the server.

## Still waiting on Winona

From the build brief (`backup/CLAUDE_CODE_BUILD_BRIEF.md`, section 15):

- **Courier fee**, and the courier's name if it should be shown.
- **O4:** what each *Gift colours* choice adds.
- **C5:** the Feisty Edition's real "was" price, if any.
- **C6:** "Boujee" or "Boojee".
- **C1:** the Feisty™ phone and WhatsApp number (the store uses 083 740 6232, from the live WhatsApp widget).
- **C3:** the physical address (the Terms and the Contact information page differ).
- **C7:** the Product Disclaimer the Terms refer to.
- Bank details, only if bank transfer should be offered too.

## Notes for developers

- Feisty™'s catalog and settings: `src/lib/feisty/`. Photos: `public/feisty/`. Payfast: `src/server/payfast.ts` and `src/app/api/payfast/notify/route.ts`. Database: `supabase/migrations/20261130000000_feisty_payfast_customers.sql`.
- A brand-new **local** store (no Supabase, `npm run dev`) starts as Feisty™. Halden's 30-product sample store (`src/lib/demo/`) stays in the code for the end-to-end tests, which start it with `STORE_SEED=halden-demo`. Never set that on Netlify.
- *Settings → Demo content* still offers Halden's sample products. *Remove demo content* never removes the kits; don't click *Add demo content* on the live store.
- `npm run verify` before every merge: types, lint, unit and database tests, the privacy check and the build.
