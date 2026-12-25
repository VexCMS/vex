# Stripe account + dashboard setup

One-time, developer-run setup. The agent cannot create a Stripe account, generate API
keys, or click dashboard toggles — every box here is checked by hand. Re-run the "§ live"
subsections at go-live; everything else is test-mode only and stays done.

## 1. Account

- [ ] Create a Stripe account at https://dashboard.stripe.com/register, **or** reuse the
      account already invoicing `agency.vexcms.dev`'s services work if one exists.
  - **Same account** (default): one dashboard, one payout schedule, one set of restricted
    keys to rotate; founding-checkout charges and agency invoices share the same Stripe
    balance and statement descriptor. Simpler to operate.
  - **Separate account**: cleaner separation if founding-checkout revenue needs its own
    entity, tax jurisdiction, or bookkeeping from agency services — but doubles the key
    rotation, webhook endpoints, and dashboard logins to maintain, and the account
    reused here is being retired anyway (`production-cutover.md` revert in Step 7).
  - Decision for this migration: **reuse the existing agency account**; the agency split
    is being reverted in Step 7 so there is no long-term entity-separation need.
- [ ] Toggle to **test mode** (dashboard top-right switch). All work through Step 8 runs
      in test mode; only the go-live subsections below touch live mode.

## 2. Restricted API keys (Developers → API keys → Create restricted key)

Two keys, each scoped to the minimum the consumer needs — never the full secret key.
Create both in test mode first; repeat in live mode at go-live (§ live below).

- [ ] **Runtime key** (`STRIPE_SECRET_KEY`), for the Convex runtime (component + webhook
      handlers + checkout action + refund action). Permissions:
  - Checkout Sessions: **Write**
  - Customers: **Write**
  - Refunds: **Write**
  - Products: **Read**
  - Prices: **Read**
  - Everything else: **None**
  - Paste the test key into `apps/www/.env.local` as `STRIPE_SECRET_KEY` (local Convex
    dev reads it from there via `convex dev`'s env passthrough).
- [ ] **Catalog admin key** (`STRIPE_CATALOG_KEY`), for `scripts/stripe.mjs` only — never
      used at runtime, never deployed to Convex. Permissions:
  - Products: **Write**
  - Prices: **Write**
  - Everything else: **None**
  - Paste the test key into `apps/www/.env.local` as `STRIPE_CATALOG_KEY`.

Both keys start `rk_test_` in test mode and `rk_live_` in live mode — the prefix is the
only "which mode am I in" signal; there's no `PADDLE_ENV`-style variable.

## 3. Webhook endpoint

- [ ] **Dev**: run `stripe listen --forward-to localhost:3210/stripe/webhook` (adjust the
      port to the local Convex HTTP actions port) in a terminal left running during
      development. It prints a `whsec_...` signing secret — set that as
      `STRIPE_WEBHOOK_SECRET` via `pnpm --filter www exec convex env set
      STRIPE_WEBHOOK_SECRET` (no `--prod`; local dev deployment).
- [ ] **Prod**: Developers → Webhooks → Add endpoint, URL
      `https://trustworthy-dog-995.convex.site/stripe/webhook`. Select the event list
      below, save, then copy the endpoint's **Signing secret** into
      `pnpm --filter www exec convex env set STRIPE_WEBHOOK_SECRET --prod`.
- [ ] Events to subscribe (component-handled list plus the three domain-custom ones):
  - `checkout.session.completed`
  - `checkout.session.async_payment_succeeded`
  - `checkout.session.async_payment_failed`
  - `checkout.session.expired`
  - `charge.refunded`
  - `charge.dispute.created`
  - `charge.dispute.closed`
  - `radar.early_fraud_warning.created`

## 4. Stripe Tax

- [ ] Settings → Tax → enable **Stripe Tax**. Free until the business registers to
      collect tax somewhere (no registrations exist yet, so this charges $0 per
      calculation — `automatic_tax: { enabled: true }` on the checkout session still
      requires the feature to be turned on here, even while it's free).
- [ ] Leave "tax behavior" as inclusive at the price level (Step 2's catalog sets
      `tax_behavior: "inclusive"` on every price) — the buyer pays the flat listed
      amount regardless of jurisdiction; Stripe backs the tax portion out of that total
      once a registration exists.

## 5. Branding (Settings → Business → Branding, and Settings → Business → Public details)

- [ ] Statement descriptor: `VEXCMS` (appears on the buyer's card statement).
- [ ] Public business name: VexCMS LLC.
- [ ] Support email: `support@vexcms.dev` (shown on Checkout and in receipt emails).
- [ ] Support/business website: `https://vexcms.dev`.

## 6. Payout bank details

- [ ] Settings → Payouts → add the payout bank account (or confirm the one already on
      file from agency invoicing). Checkout cannot go live without this.

## 7. Checkout settings (Settings → Checkout and Payment links)

- [ ] Payment methods: enable **Card**. (Paddle offered PayPal/Apple Pay/Bancontact too;
      add more Stripe payment methods later if desired — not required for founding
      checkout parity, since the decision is hosted Checkout with the default method set
      Stripe recommends for the account's country/currency.)
- [ ] Customer emails: enable "Email customers receipts for successful payments" so
      buyers get a Stripe receipt (replaces Paddle's automatic receipt email).

## § live — repeat at go-live

- [ ] Toggle the dashboard to live mode; repeat §2 (both restricted keys, now
      `rk_live_...`) and §3's endpoint creation (same URL, same event list) in live mode.
- [ ] Confirm live-mode Tax, branding, and payout settings mirror test mode (Stripe does
      not copy dashboard settings between modes automatically for all sections — check
      each one listed above).
- [ ] Set production Convex env: `pnpm --filter www exec convex env set
      STRIPE_SECRET_KEY --prod` (live runtime key), `STRIPE_WEBHOOK_SECRET --prod` (live
      endpoint's signing secret), `STRIPE_FOUNDING_PRICE_ID --prod` (live founding price
      id from Step 2's catalog run against live mode), `FOUNDING_SEAT_CAP --prod` (same
      cap as test, e.g. the existing `30`).
- [ ] Run `scripts/stripe.mjs catalog --env live` once the live restricted key
      (`STRIPE_CATALOG_KEY`, live) is in place, then `catalog --check --env live` to
      confirm no drift before the first live sale.

## Paddle → Stripe migration map

Paddle's live account (catalog created 2026-12-24, one active client token, webhook
destination never created — see `2026-12-01-paddle-founding-checkout/go-live.md` §§ 2–3)
stays exactly as it is: dormant, untouched, available for the later free-plugin
extraction of `@vexcms/paddle`. Nothing here deletes or modifies it.

| Paddle entity / setting | State today | Stripe equivalent | Created in |
| --- | --- | --- | --- |
| Live account (verification pending, never submitted) | inert | reused agency Stripe account, test mode first | Step 0 §1 |
| Admin API key (`pdl_live_...`, full product/price/etc. write) | created, unused | catalog admin restricted key (`STRIPE_CATALOG_KEY`, Products/Prices write only) | Step 0 §2 |
| Runtime API key (`customer.read` + `adjustment.write`) | created, unused | runtime restricted key (`STRIPE_SECRET_KEY`, Checkout Sessions/Customers/Refunds write, Products/Prices read) | Step 0 §2 |
| Client-side token (`ctkn_01mansatcq63edvk5wtrw9aq2x`) | created, unused | none — hosted Checkout needs no client-side key; `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` is dropped, not replaced | Step 5 |
| Live catalog (founding product `pro_01mans8rb70vf5h0y9tz33fnt0` + price `pri_01mans8reytvz2917z2p49224q`, pro/agency-hub/client-site-licence archived) | created 2026-12-24, active | `.agent/docs/business/billing-catalog.json` driving `scripts/stripe.mjs catalog`; founding product/price active, future tiers archived via `metadata.vexcmsKey` + `lookup_key` idempotency | Step 2 |
| `PADDLE_ENV` / mode flag | env var | implicit: `STRIPE_SECRET_KEY` prefix (`sk_test_`/`sk_live_`, or `rk_test_`/`rk_live_`) is the only mode signal | Step 0 §2, Step 4 env.ts |
| `PADDLE_API_KEY` (runtime) | prod env, unset until go-live | `STRIPE_SECRET_KEY` | Step 0 §2, Step 4 |
| `PADDLE_WEBHOOK_SECRET` | prod env, unset (destination never created) | `STRIPE_WEBHOOK_SECRET` | Step 0 §3, Step 4 |
| `PADDLE_FOUNDING_PRODUCT_ID` / `PADDLE_FOUNDING_PRICE_ID` | prod env, unset | `STRIPE_FOUNDING_PRICE_ID` (Stripe prices carry their product inline; no separate product env var needed) | Step 0 § live, Step 2, Step 4 |
| `FOUNDING_SEAT_CAP` | prod env, unset (value `30` planned) | `FOUNDING_SEAT_CAP` — unchanged name and value | Step 4 (carried over as-is) |
| Webhook destination (never created; would point at `/paddle/webhook`) | not created | Dashboard endpoint at `https://trustworthy-dog-995.convex.site/stripe/webhook`, registered via `@convex-dev/stripe`'s `registerRoutes` at `/stripe/webhook` | Step 0 §3, Step 4 |
| Default payment link (`https://vexcms.dev/founding`) | planned, not created (needs approved checkout domain) | not needed — hosted Checkout session URLs are generated per-checkout by `createCheckoutSession`, no static payment link | — (superseded) |
| IP allowlist on the webhook route (fetched from Paddle's `/ips` endpoint) | implemented in `http.ts` | not needed — `registerRoutes` verifies the Stripe signature instead of source IP | Step 4 (removed, not ported) |
| `paddleEvents` ledger table | implemented in `apps/www/convex/founding/*` | `stripeEvents` ledger collection (component's claim table doesn't cover custom-handler re-runs after a crash) | Step 2 collections |
| Account tax mode `location` (prices set `internal` individually) | configured | Stripe Tax enabled, prices `tax_behavior: "inclusive"` | Step 0 §4, Step 2 |
| Sandbox vs live account split | two separate Paddle environments | test mode vs live mode, same account | Step 0 §1 |
