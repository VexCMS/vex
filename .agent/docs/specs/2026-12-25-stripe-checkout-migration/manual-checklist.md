# Stripe checkout migration — manual checklist

Verifies the founding checkout on Stripe end to end against dev: www on `next dev` :3030,
Convex dev `calm-kiwi-443`, Stripe sandbox `acct_1UqTwr3Yv2NEcoK9` (test mode), events
forwarded by `stripe listen --all-snapshot --forward-to https://calm-kiwi-443.convex.site/stripe/webhook`.
Every ✅ row was run live by the agent on 2026-12-25; rows the developer confirmed are marked so.

## Setup

- `apps/www/.env.local`: `STRIPE_SECRET_KEY` (runtime, `rk_test_…`), `STRIPE_CATALOG_KEY`.
- Convex dev env: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (the `stripe listen` CLI secret),
  `STRIPE_FOUNDING_PRICE_ID=price_1UqVQ33Yv2NEcoK9cOvoHigJ`, `FOUNDING_SEAT_CAP=30`,
  `DISCORD_WEBHOOK_SALES`.
- Stripe test-mode dashboard: Tax head-office address set (checkout fails without it).

## Rows

- ✅ Purchase (card 4242…): /founding → redirect to checkout.stripe.com (product name, $795,
  vex icon) → pay → return to `/founding?session_id=…` → success panel settles; member row
  `active` with buyer email + GitHub username; `stripeEvents` ledger row written.
- ✅ Discord 💰 sale card in #sales — **developer confirmed**.
- ✅ Stripe Tax: calculated at checkout (GA address → $0.00, no registration); buyer pays flat $795.
- ✅ No third-party request before the buy click; CSP carries no paddle/stripe origins.
- ✅ Refund (`scripts/stripe.mjs refund <pi_…> --env test`): member flips `refunded`, listing
  deleted, `charge.refunded` in ledger; ↩️ Discord card — **developer confirmed**. Note: the
  catalog key's refund hit the sandbox "Refund created" approval rule once; developer approved
  and it auto-executed. The runtime key's over-cap refund was NOT gated.
- ✅ Declined card (4000…0002): "Your card was declined" on Stripe's page; buyer stays there;
  no webhook, no member row.
- ✅ Dispute (card 4000…0259): member ends `disputed`. Found+fixed live: Stripe delivered
  `charge.dispute.created` before `checkout.session.completed`; the reducer no longer resets an
  existing row's status on checkoutCompleted (regression pinned in reducer + webhook tests).
- ✅ Over-cap: checkout opened under cap, cap lowered, paid → member `overCap`, automatic full
  refund succeeded immediately via the runtime key, buyer sees the over-cap refund notice.
- ✅ Sold-out pre-check: with seats ≥ cap the page shows the sold-out state and
  `createCheckoutSession` refuses.
- ✅ Out-of-order + duplicate delivery: ledger dedupes by eventId (webhook tests; duplicate
  dashboard-endpoint deliveries with a foreign secret were rejected 400 — endpoint since disabled).
- ✅ /services back on vexcms.dev routing (dev): footer Services link restored after
  `seed:reinit`; `agency.vexcms.dev` redirects removed; sitemap/canonical reverted.
- ✅ Policies: terms/refunds/privacy name VexCMS LLC as seller and Stripe as processor; zero
  "Paddle"/"merchant of record" matches in `seed.ts`; rendered pages verified on dev after reseed.
- ☐ Production go-live (`stripe-setup.md` § live): live keys, live catalog run, dashboard
  webhook endpoint re-created for `trustworthy-dog-995` + its `whsec_` on prod, branding
  icon/logo set by hand (API cannot set own-account branding), payouts/bank, then one real
  purchase + refund. Blocked until the dev→master merge deploys the Stripe code to prod.
- ☐ Dev data cleanup before any public dev demo: 4 test member rows (active/refunded/disputed/
  overCap) + test users remain in `calm-kiwi-443`.
- ☐ Developer: visually confirm the ⚠️ dispute card and the second 💰/↩️ over-cap cards in #sales
  (sale + refund cards confirmed; dispute/over-cap cards posted during the walk, unconfirmed).

## Known limitations

- `scripts/stripe.mjs brand` uploads files but Stripe forbids setting your own account's
  branding by API — dashboard-only (Settings → Branding).
- Sandbox approval rules can gate refunds; check Settings → Approvals in live before launch.
