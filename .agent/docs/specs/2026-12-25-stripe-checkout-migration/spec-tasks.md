---
status: draft
spec_id: 2026-12-25-stripe-checkout-migration
touches:
  - "packages/stripe/**"
  - "scripts/stripe.mjs"
  - "apps/www/convex/convex.config.ts"
  - "apps/www/convex/http.ts"
  - "apps/www/convex/founding/**"
  - "apps/www/convex/seed.ts"
  - "apps/www/src/vex/blocks/FoundingCheckout/**"
  - "apps/www/src/env.mjs"
  - "apps/www/src/lib/csp.ts"
  - "apps/www/src/lib/metadata.ts"
  - "apps/www/src/app/sitemap.ts"
  - "apps/www/src/db/constants/**"
  - "apps/www/next.config.ts"
  - "apps/www/.env.example"
  - "turbo.json"
  - "pnpm-workspace.yaml"
prompt_version: 1
---

# 2026-12-25-stripe-checkout-migration — Tasks

Move the founding checkout from Paddle to Stripe: new `@vexcms/stripe` package beside
`@vexcms/paddle` (which stays in the tree, unused, for the later free-plugin extraction),
`@convex-dev/stripe` component for webhooks/sync, hosted Stripe Checkout, same
fulfillment pipeline (`foundingMembers`, seat cap, over-cap auto-refund, README listing,
Discord cards), Stripe Tax enabled, legal copy rewritten for VexCMS-as-seller, and the
`agency.vexcms.dev` split reverted.

## Step 0 — Developer: Stripe account + dashboard setup [dev]
Why: everything else needs keys, and the agent can't create a Stripe account. One-time,
documented in `stripe-setup.md` so it's repeatable for live.
Verify: `node --env-file=apps/www/.env.local scripts/stripe.mjs whoami --env test` prints the account (after Step 2 lands).
- [x] Create the Stripe account (or use the existing one that invoices services); activate test mode
- [x] Create test + live restricted API keys per `stripe-setup.md`; test secret key into `apps/www/.env.local`
- [x] Enable Stripe Tax in the dashboard (free until registered anywhere)

## Step 1 — Package scaffold: @vexcms/stripe [agent]
Why: environment first — after this, build/test/typecheck run clean across the workspace.
Verify: `pnpm --filter @vexcms/stripe build && pnpm --filter @vexcms/stripe test` green (zero tests OK); `pnpm -w typecheck` green.
- [x] `packages/stripe/package.json` (exports `./collections`, `./server`; catalog deps; mirrors `packages/paddle`)
- [x] tsup/tsconfig/vitest configs mirroring `packages/paddle`
- [x] `pnpm-workspace.yaml` catalog entries: `stripe`, `@convex-dev/stripe`

## Step 2 — Catalog tooling + collections [agent]
Why: the catalog script is how the developer sees Stripe working (visual feedback early),
and collections are leaves every later step imports.
Verify: `scripts/stripe.mjs catalog --env test` creates founding active + future products archived; rerun prints "no drift"; `catalog --check` exits 1 on a hand-edited amount.
- [x] `.agent/docs/business/billing-catalog.json` (git-ignored; extend paddle-catalog.json shape with per-provider ids)
- [x] `scripts/stripe.mjs` (whoami, catalog, payment-link, refund, audit — REST, no SDK, mirrors paddle.mjs; idempotent via price `lookup_key`)
- [x] `packages/stripe/src/collections/` — re-export founding collections from a provider-neutral home; `stripeCheckoutData` helpers (port of `foundingCheckoutData` with Stripe metadata limits)

## Step 3 — Server: domain logic + Stripe API client [agent]
Why: dependencies before dependents — the webhook wiring (Step 4) consumes these.
Verify: `pnpm --filter @vexcms/stripe test` — reducer tests port green; api client test proves refund posts to `/v1/refunds` with idempotency key.
- [x] `packages/stripe/src/server/types.ts` (StripeEvent union: checkoutCompleted, refund, dispute…)
- [x] `packages/stripe/src/server/parseStripeEvent.ts` + test (component-verified `Stripe.Event` → domain event)
- [x] `packages/stripe/src/server/reduceFoundingMember.ts` + test (port from paddle package; same states/effects)
- [x] `packages/stripe/src/server/createStripeApiClient.ts` + test (fetch, no SDK: refunds + customer email)

## Step 4 — Convex wiring: component, webhook handlers, ingest [agent]
Why: the pipeline end: component registration, custom event handlers, exactly-once ingest.
Verify: `pnpm --filter www exec vitest run convex/founding` — webhook tests port green, incl. duplicate-delivery, over-cap refund, dispute paths; wrong-signature test covered by component (deleted, not re-pinned).
- [x] `apps/www/convex/convex.config.ts` — `app.use(stripe)`
- [x] `apps/www/convex/http.ts` — `registerRoutes` with custom handlers (`checkout.session.completed`, `charge.refunded`, `charge.dispute.*`); Paddle route + IP allowlist wiring removed
- [x] `apps/www/convex/founding/ingest.ts` — `applyStripeEvent` (keeps own eventId ledger: component claim table doesn't cover handler re-runs)
- [x] `apps/www/convex/founding/env.ts` — Stripe env (`STRIPE_SECRET_KEY` implies mode; founding price lookup via env id)
- [x] `apps/www/convex/founding/checkout.ts` — action: sign-in gate + seat-cap pre-check + `createCheckoutSession` (hosted, `automatic_tax`, metadata = checkout data)

## Step 5 — Frontend: FoundingCheckout on hosted Checkout [agent]
Why: user-visible cutover; depends on Step 4's action.
Verify: `pnpm --filter www exec vitest run src/vex/blocks/FoundingCheckout` — tests assert redirect flow (no Paddle.js mock), pending→eligible success panel on return URL, unavailable label when env unset.
- [x] `apps/www/src/vex/blocks/FoundingCheckout/index.tsx` — redirect to session URL; success panel keyed on `?session_id=`; Paddle overlay path removed
- [x] `apps/www/src/env.mjs` + `.env.example` + `turbo.json` — `NEXT_PUBLIC_*` Paddle vars dropped from required wiring; no client Stripe var needed (hosted)
- [x] `apps/www/src/lib/csp.ts` + test — remove all four Paddle origins; no Stripe origins needed

## Step 6 — Discord notifications on Stripe [agent]
Why: keeps the #sales cards working; isolated from Step 5 so each verifies alone.
Verify: `pnpm --filter www exec vitest run convex/founding convex/notify` — notify tests assert Stripe dashboard links (`dashboard.stripe.com/payments/<pi_>`), test-mode footer, same card set.
- [x] `apps/www/convex/founding/notify.ts` — Paddle dashboard URLs/footer → Stripe; amounts from Stripe (integer minor units, not strings)
- [x] `apps/www/convex/founding/validators.ts` — notification validator keeps shape; transactionId → paymentIntentId naming

## Step 7 — Legal copy + seed: Stripe-era policies, /services restored [agent]
Why: the site must say who the seller is before a live sale; and the agency split exists
only because of Paddle's AUP, so it reverts here.
Verify: `pnpm --filter www exec vitest run convex/seed.test.ts src/lib/metadata.test.ts`; `rg -i "paddle|merchant of record" apps/www/convex/seed.ts` shows only the removal-pending LAWYER REVIEW tags.
- [x] `apps/www/convex/seed.ts` — terms/refunds/privacy rewritten (humanizer skill + researched comparable product policies; VexCMS LLC as seller, Stripe as processor, refunds via support@, LAWYER REVIEW tags); footer Services link restored; `/services` page unchanged
- [x] `apps/www/next.config.ts` — agency host redirects/rewrites removed
- [x] `apps/www/src/db/constants/agency.ts` removed; `src/lib/metadata.ts`, `src/app/sitemap.ts` references reverted
- [x] `.agent/docs/product/production-cutover.md` — agency.vexcms.dev step replaced with removal note

## Step 8 — Live in-browser verification [agent]
Why: the changed surface is a real checkout; tests can't prove the redirect round-trip.
Verify: full test-mode purchase on `next dev` with card 4242…: redirect out, pay, return, member `active`, Discord card posted, refund via `stripe.mjs refund` flips member to `refunded`.
- [x] Walk `/founding` purchase + refund + over-cap path in the browser against Stripe test mode (Stripe CLI forwarding events)

## Step 9 — Manual checklist [agent]
Why: required last group.
Verify: `manual-checklist.md` written from the code as built; ☐/❌ rows presented.
- [x] Write `manual-checklist.md` covering: test purchase end-to-end; declined card stays on Stripe's page; refund + listing removal; over-cap auto-refund; dispute card; /services back on vexcms.dev; policies name VexCMS LLC; no `paddle.com` request anywhere; sitemap/canonical for /services; live-mode go-live steps (stripe-setup.md § live)
