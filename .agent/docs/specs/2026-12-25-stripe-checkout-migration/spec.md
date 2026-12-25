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

# 2026-12-25-stripe-checkout-migration — Spec

## Overview

Paddle rejected vexcms.dev's domain review (its Acceptable Use Policy excludes the
founding offer's support-shaped perks and the agency services), so the founding checkout
moves to Stripe, where VexCMS LLC is the merchant and everything — founding packs now,
Pro/agency subscriptions later, services invoices — lives on one platform. A new
`@vexcms/stripe` package lands beside `@vexcms/paddle`; the Paddle package stays in the
tree untouched and unused (future free-plugin extraction). The `@convex-dev/stripe`
component owns webhook transport; this spec ports the fulfillment pipeline, catalog
tooling, Discord cards, and legal copy, and reverts the `agency.vexcms.dev` split that
existed only for Paddle's review.

## Design Decisions

1. **Hosted Stripe Checkout redirect, not embedded.** Zero third-party requests before
   the buy click (keeps the privacy promise the /privacy page makes), no client token,
   no Stripe origins in the CSP; the four Paddle origins come out.
2. **`@convex-dev/stripe` component** (v0.2.0, Convex-official) owns the webhook route,
   signature verification, delivery idempotency, and customer/payment/session sync.
   Registered in `apps/www/convex/convex.config.ts` like the rate-limiter — a host-app
   concern, so the later plugin extraction is unaffected.
3. **`@vexcms/stripe` is a new package; `@vexcms/paddle` stays.** apps/www stops
   importing `@vexcms/paddle` entirely. Founding collections keep their table slugs and
   field names (`transactionId` now holds a `pi_…` id) so no data migration runs;
   `paddleEvents` is succeeded by a new `stripeEvents` ledger table.
4. **Stripe Tax enabled** (`automatic_tax` on the session, prices tax-inclusive): free
   until a registration exists, buyer pays flat $795, and every transaction is recorded
   for later registrations.
5. **Catalog parity with Paddle:** one git-ignored `billing-catalog.json` (amounts never
   in git), `scripts/stripe.mjs catalog` idempotent via price `lookup_key` +
   `metadata.vexcmsKey`; future tiers (pro, agency-hub, client-site-licence) created
   archived, exactly like the Paddle account.
6. **Test vs live mode is the key prefix** (`sk_test_`/`sk_live_`) — no `PADDLE_ENV`
   equivalent exists or is invented; Discord's test-mode footer derives from the prefix.
7. **The email round-trip is gone.** `checkout.session.completed` carries
   `customer_details.email`, so `getCustomerEmail`, the `fetchEmail` effect and the
   `emailFetchFailed` notification all disappear (8 → 7 notification types).
8. **Exactly-once stays app-owned.** The component's claim table covers duplicate
   deliveries, but a custom handler can re-run after a crash — `applyStripeEvent` keeps
   its own `stripeEvents` eventId ledger, mirroring `applyPaddleEvent`.
9. **Legal copy is agent-drafted** (humanizer skill; structure researched against
   comparable solo-dev products) with LAWYER REVIEW tags: VexCMS LLC is seller of
   record, Stripe is payment processor, refunds via support@vexcms.dev.
10. **The agency split reverts.** It existed only for Paddle's domain review;
    `/services` returns to vexcms.dev, `agency.vexcms.dev` routing is removed.
11. **Live Paddle stays dormant and untouched** (catalog, client token created
    2026-12-24) — nothing is deleted there; see `stripe-setup.md`'s migration map.
12. **Payment-link claim path removed.** Hosted sessions are always created for the
    signed-in buyer, so `claimTransaction`, `foundingClaims` writes and the `_ptxn`
    flow have no successor; the `foundingClaims` table stays as inert history.
13. **Dispute family folds into one event kind.** `charge.dispute.created`/`.closed`
    and `radar.early_fraud_warning.created` parse to one `dispute` kind;
    `reduceFoundingMember` classifies opened/warning/reversed/lost — mirroring Paddle's
    single `adjustment` kind. The radar event carries only a charge id, so its handler
    resolves the payment intent with one API call before parsing.
14. **`createCheckoutSession` server-stamps `userId`** from the authenticated caller,
    never trusting client-built metadata for identity linkage.
15. **Amounts are integer minor units (`number`) end to end**, replacing Paddle's
    decimal strings; the existing `Intl.NumberFormat` logic keeps zero-decimal-currency
    handling.

Mirrored systems: `packages/paddle` (package layout, catalog script, reducer/tests),
`apps/www/convex/pages.ts` (vex server API data access per AP-030),
`apps/www/convex/convex.config.ts` rate-limiter (component registration),
`apps/www/convex/telemetry` (notify/discord module shape). Deliberate deviations are
decisions 1, 7, 12 above, each for a named Stripe-side reason.

## Out of Scope

- Pro / agency-hub / client-site-licence checkout flows — catalog rows created archived
  only; each gets its own spec when it ships.
- Deleting, retiring, or editing `@vexcms/paddle` and `scripts/paddle.mjs` — they stay
  in-tree, unused; the plugin extraction is a separate future spec.
- Any change to the live Paddle account (guardrail: additive-only died with the
  migration; it is now read-nothing, touch-nothing).
- Stripe Managed Payments / merchant-of-record mode — revisit when Pro ships.
- Tax registrations (EU OSS, US states) — Stripe Tax is calculation-ready but
  registered nowhere.
- Subscriptions, Customer Portal, entitlements — none are wired.
- Deleting historical `paddleEvents` / `foundingClaims` rows or any mirrored DB data.

## Edge cases

- **Duplicate webhook delivery** (Stripe redelivers; replay) → one `stripeEvents` ledger
  row, member state unchanged on the second apply; covered by the webhook test porting
  Paddle scenario 13.
- **Custom handler re-run after a crash** (component marks processed only after handlers
  succeed) → `applyStripeEvent`'s ledger makes the rerun a no-op.
- **Over-cap purchase** (checkout opened before cap filled, paid after) → member
  `overCap`, auto-refund via `createStripeApiClient` with the payment-intent id as
  idempotency key, so a retried effect can never double-refund.
- **Refund removes the listing** (full) vs **partial refund keeps membership** → distinct
  `full` flag on the refund event; both asserted in webhook tests.
- **Dispute lifecycle** — created → `disputed` + listing hidden; closed `won` → back to
  `active`; closed `lost` → stays `ineligible`; radar warning → notification only, member
  unchanged; any other closed status is a no-op.
- **Radar warning carries no payment intent** → handler resolves the charge first; a
  failed lookup fails the handler so Stripe redelivers.
- **Buyer closes the tab on Stripe's page** → no return visit, but the webhook still
  fulfills; the member row and /account show the membership; the success panel simply
  never rendered. `sessionStatus` returning `null` keeps the panel pending, never wrong.
- **Declined card** → stays on Stripe's hosted page (Stripe owns retry UX); no webhook,
  no member row — asserted in the live walk (card 4000 0000 0000 0002).
- **Seat cap unset in env** → completed checkout throws, component redelivers —
  mirrors Paddle behavior; webhook test keeps the assertion.
- **Checkout metadata over Stripe's 500-char value limit** → `stripeCheckoutData` clamps
  on build; test pins the exact clamp boundary.
- **Zero-decimal currency amounts** (JPY) → notify formatter test pins `¥` output from an
  integer amount.
- **Session read before the webhook lands** → `sessionStatus` returns pending (component
  hasn't synced the session yet); the panel live-updates when the member row lands.

## Implementation

### Step 0 — Developer: Stripe account + dashboard setup [dev]

#### `.agent/docs/specs/2026-12-25-stripe-checkout-migration/stripe-setup.md`
- [ ] Write the file below.

```markdown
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
```

### Paddle → Stripe migration map
_(see the subsection of the same name inside `stripe-setup.md` above — kept in one file so the developer and the agent read the same table.)_

**Done when:** `stripe-setup.md` exists with every numbered subsection above, both restricted-key permission lists name exactly four scopes each (no full-access key pasted anywhere), and the migration-map table accounts for every live Paddle entity listed in `go-live.md` §§ 0–4 (account, both API keys, client token, catalog, four env vars, webhook destination, payment link, IP allowlist, event ledger, tax mode) with a Stripe column that is never "N/A" without a one-line reason. A wrong implementation reuses Paddle's full-access admin key shape for the Stripe runtime key (granting Products/Prices write at runtime) — `rg -i "Products.*Write" stripe-setup.md` under the **Runtime key** permissions list (not the catalog admin key's) would wrongly match.
**Verify:** `node --env-file=apps/www/.env.local scripts/stripe.mjs whoami --env test` prints the account (after Step 2 lands); until then, `test -f .agent/docs/specs/2026-12-25-stripe-checkout-migration/stripe-setup.md && grep -c '^- \[ \]' .agent/docs/specs/2026-12-25-stripe-checkout-migration/stripe-setup.md` returns a nonzero checklist count.

### Step 1 — Package scaffold: @vexcms/stripe [agent]

Why: environment first — after this, build/test/typecheck run clean across the workspace.

- [ ] `packages/stripe/package.json` (exports `./collections`, `./server`; catalog deps; mirrors `packages/paddle`)
- [ ] `packages/stripe/tsup.config.ts`, `tsconfig.json`, `tsconfig.build.json`, `tsconfig.check.json`, `vitest.config.ts` — mirror `packages/paddle`
- [ ] `packages/stripe/src/collections/index.ts` + `packages/stripe/src/server/index.ts` — empty barrels so the two tsup entries resolve; Step 2 fills in `collections/index.ts`, Step 3 fills in `server/index.ts`
- [ ] `pnpm-workspace.yaml` catalog entries: `stripe`, `@convex-dev/stripe`
- [ ] `.agent/docs/standards/naming-conventions.md` — `stripe-package-files` rule block

#### `packages/stripe/package.json`
```json
{
  "name": "@vexcms/stripe",
  "version": "0.0.1-alpha.0",
  "private": true,
  "description": "VexCMS founding-member checkout on Stripe: collection definitions, webhook event parsing and fulfillment reducers, and a plain-fetch Stripe API client — no browser JS, hosted Stripe Checkout needs none",
  "license": "Apache-2.0",
  "repository": {
    "type": "git",
    "url": "git+https://github.com/VexCMS/vex.git",
    "directory": "packages/stripe"
  },
  "author": "Isaiah Anyimi",
  "type": "module",
  "sideEffects": false,
  "exports": {
    "./collections": {
      "source": "./src/collections/index.ts",
      "import": "./dist/collections/index.js",
      "types": "./dist/collections/index.d.ts"
    },
    "./server": {
      "source": "./src/server/index.ts",
      "import": "./dist/server/index.js",
      "types": "./dist/server/index.d.ts"
    }
  },
  "scripts": {
    "build": "tsup && tsc -p tsconfig.build.json --emitDeclarationOnly",
    "dev": "tsup --watch src --no-clean",
    "clean": "rm -rf dist",
    "typecheck": "tsc --noEmit -p tsconfig.check.json",
    "test": "vitest run"
  },
  "files": [
    "dist"
  ],
  "dependencies": {
    "zod": "catalog:"
  },
  "peerDependencies": {
    "@vexcms/core": "workspace:^"
  },
  "devDependencies": {
    "@types/node": "catalog:",
    "@vexcms/core": "workspace:*",
    "@vexcms/test-utils": "workspace:*",
    "@vexcms/tsconfig": "workspace:*",
    "jsdom": "catalog:",
    "tsup": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

#### `packages/stripe/tsup.config.ts`
```ts
import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/collections/index.ts", "src/server/index.ts"],
  format: ["esm"],
  tsconfig: "tsconfig.build.json",
  dts: false, // Declarations come from `tsc --emitDeclarationOnly` in the build script, like every other package.
  sourcemap: true,
  clean: true,
  external: ["@vexcms/core"],
});
```

#### `packages/stripe/tsconfig.json`
```json
{
  "extends": "@vexcms/tsconfig/react-library.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "paths": {
      "@vexcms/core": [
        "../../packages/core/src/index.ts"
      ]
    }
  },
  "include": [
    "src"
  ]
}
```

#### `packages/stripe/tsconfig.build.json`
```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "paths": {},
    // Resolve workspace deps through their published `types` entry (dist/*.d.ts)
    // rather than the `source` condition, so sibling source stays outside this
    // program's `rootDir` (TS6059). Turbo's `dependsOn: ["^build"]` builds them first.
    "customConditions": []
  },
  "exclude": [
    "src/**/*.test.ts"
  ]
}
```

#### `packages/stripe/tsconfig.check.json`
```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "paths": {},
    "noEmit": true,
    "rootDir": "..",
    "outDir": "dist"
  },
  "include": ["src"]
}
```

#### `packages/stripe/vitest.config.ts`
```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Threads, not `forks`: fork workers outlive a crashed/interrupted run.
    // See packages/core/vitest.config.ts.
    pool: "threads",
    globals: true,
    include: ["src/**/*.test.ts"],
    passWithNoTests: true,
    setupFiles: ["@vexcms/test-utils/setupConsoleGuard"],
  },
});
```

#### `packages/stripe/src/collections/index.ts` (placeholder — replaced below by Step 2)
```ts
export {};
```

#### `packages/stripe/src/server/index.ts` (placeholder — Step 3 fills this in)
```ts
export {};
```

#### `pnpm-workspace.yaml`
**1 — `@convex-dev/stripe` catalog entry.** Insert immediately after `"@convex-dev/react-query": 0.1.0,` (alphabetical among the `@convex-dev/*` entries):
```yaml
  "@convex-dev/stripe": 0.2.0
```

**2 — `stripe` SDK catalog entry.** Insert immediately after `starlight-typedoc: 0.23.2,` (alphabetical — `stripe` sorts between `starlight-typedoc` and `tailwind-merge`):
```yaml
  stripe: 23.4.0
```
Both are plain (non-`catalogs.peers`) entries: `@convex-dev/stripe` is a regular dependency of `apps/www` (Step 4) and `stripe` is the Node SDK apps/www imports directly for `Stripe.Event` typing in its custom webhook handlers (the component itself depends on `stripe` internally; apps/www needs the type too since `registerRoutes`'s custom `events` handlers receive a `Stripe.Event`). `@convex-dev/stripe`'s own published `peerDependencies` is `{ "convex": "^1.29.3" }` only — no `react` peer in 0.2.0 — so no further catalog or `catalogs.peers` entry is needed for that.

#### `.agent/docs/standards/naming-conventions.md`
**1 — `stripe-package-files` rule, inserted immediately after `paddle-package-files` and before `create-vexcms-src-files`.**
```yaml
  - id: stripe-package-files
    pattern: '^[a-z][A-Za-z0-9]*(\.test)?\.ts$'
    scope: ["packages/stripe/src/**"]
    description: The Stripe package is two entry folders mirroring its subpath exports — `collections/` (definitions, `constants.ts`, and dependency-free helpers both sides import, like `stripeCheckoutData.ts`) and `server/` (no Convex or React import; `@convex-dev/stripe` owns webhook signature verification and route registration, so this package carries only domain event parsing/reduction and a plain-fetch API client) — each with an `index.ts` barrel and camelCase modules named after their main export (`parseStripeEvent.ts`, `createStripeApiClient.ts`). There is no `client/` folder: hosted Stripe Checkout needs no browser JS. See /dev/naming-conventions/#stripe-package-files.
    examples: ["server/parseStripeEvent.ts", "server/createStripeApiClient.test.ts", "collections/constants.ts", "collections/stripeCheckoutData.ts"]
    counter_examples: ["server/ParseStripeEvent.ts", "client/openStripeCheckout.ts (no client subpath — hosted Checkout needs no browser JS)"]
```

**Done when:** a scaffold copied wholesale from `packages/paddle/package.json` — keeping the `./client` export, a `src/client/` tsup entry, and `@paddle/paddle-js` as a dependency — leaves `src/client/index.ts` unwritten. A wrong implementation's `pnpm --filter @vexcms/stripe build` fails with tsup's "could not resolve entry module 'src/client/index.ts'"; the correct scaffold declares only the `collections` and `server` entries (both backed by the placeholder barrels above) and builds clean.
**Verify:** `pnpm --filter @vexcms/stripe build && pnpm --filter @vexcms/stripe test` green (zero tests OK); `pnpm -w typecheck` green.

### Step 2 — Catalog tooling + collections [agent]

Why: the catalog script is how the developer sees Stripe working (visual feedback early),
and collections are leaves every later step imports.

- [ ] `.agent/docs/business/billing-catalog.json` (git-ignored; extend paddle-catalog.json shape with per-provider ids)
- [ ] `scripts/stripe.mjs` (whoami, catalog, payment-link, refund, audit — REST, no SDK, mirrors paddle.mjs; idempotent via price `lookup_key`)
- [ ] `packages/stripe/src/collections/constants.ts`
- [ ] `packages/stripe/src/collections/stripeCheckoutData.ts` + `stripeCheckoutData.test.ts`
- [ ] `packages/stripe/src/collections/index.ts` (re-exports founding collections from a provider-neutral home; replaces the Step 1 placeholder)

#### `.agent/docs/business/billing-catalog.json` — shape only, git-ignored

This file is never created by this spec and never carries a real amount in any tracked
document — `scripts/stripe.mjs` reads it from disk at runtime. It extends
`paddle-catalog.json`'s `{ products: [{ prices: [...] }] }` shape with the two fields
Stripe's idempotent catalog sync needs that Paddle had no equivalent for: a price-level
`lookupKey` (Stripe's `lookup_key` — the unique, swappable handle the script matches
remote prices on) and a product-level `taxCode` (Stripe Tax's product category,
replacing Paddle's `taxCategory`). `taxMode` is renamed `taxBehavior` to match Stripe's
own parameter name (`"inclusive"` per the Stripe Tax decision). `amount` is still the
smallest-unit integer Stripe's API expects (e.g. `79500` would mean $795.00 — no real
figure is shown below). Four products ship from day one: `founding` (`status: "active"`)
and three future tiers created `"archived"` (matching the Paddle catalog's existing
ramp-later pattern):

```jsonc
{
  "products": [
    {
      "key": "founding",                 // metadata.vexcmsKey — how the script matches an existing Product
      "name": "<display name>",
      "description": "<display description>",
      "taxCode": "<Stripe tax code id, e.g. a digital-goods category>",
      "status": "active",
      "imageUrl": null,
      "prices": [
        {
          "key": "founding",              // metadata.vexcmsKey on the Price
          "lookupKey": "founding",        // Stripe `lookup_key` — the idempotency handle
          "name": null,                   // Stripe `nickname`
          "description": "<description>",
          "amount": "<integer minor units — never a real figure in this tracked doc>",
          "currency": "usd",
          "taxBehavior": "inclusive",
          "status": "active"
        }
      ]
    },
    {
      "key": "pro",
      "name": "<display name>",
      "description": "<display description>",
      "taxCode": "<Stripe tax code id>",
      "status": "archived",
      "imageUrl": null,
      "prices": [
        {
          "key": "pro",
          "lookupKey": "pro",
          "name": null,
          "description": "<description>",
          "amount": "<integer minor units>",
          "currency": "usd",
          "taxBehavior": "inclusive",
          "status": "archived"
        }
      ]
    },
    { "key": "agencyHub", "...": "same shape as pro, archived" },
    { "key": "clientSiteLicence", "...": "same shape as pro, archived" }
  ]
}
```

#### `scripts/stripe.mjs`
```js
/**
 * Stripe account tooling for the founding-member checkout: catalog sync, a
 * throwaway test-mode Payment Link, refunds and the go-live audit — over
 * Stripe's REST API with `fetch`, no SDK.
 *
 * Usage:
 *   node --env-file=apps/www/.env.local scripts/stripe.mjs <command> --env test|live [options]
 *
 * Commands:
 *   whoami                         API root: account id, country, charges-enabled flag.
 *   catalog [--check]              Applies (or, with --check, only diffs) the git-ignored
 *                                  `.agent/docs/business/billing-catalog.json`. Products are
 *                                  matched on `metadata.vexcmsKey`; prices are matched on
 *                                  Stripe's own `lookup_key` (the idempotency handle Stripe
 *                                  recommends over metadata for prices, since prices are
 *                                  otherwise immutable). Missing entities are created; name,
 *                                  description, tax code/behavior and active/archived status
 *                                  sync to the file's. An existing price whose amount,
 *                                  currency or tax behavior differs from the file stops the
 *                                  run — prices are never repriced in place.
 *   payment-link --url <url>       Creates a throwaway Stripe Payment Link for the catalog's
 *                                  active `founding` price, redirecting to `<url>` on
 *                                  completion. A manual test aid only — production checkout
 *                                  goes through `createCheckoutSession` per session
 *                                  (Step 4), never a static Payment Link.
 *   refund <pi_...>                Full refund of a PaymentIntent (`POST /v1/refunds`), keyed
 *                                  by an `Idempotency-Key` derived from the PaymentIntent id
 *                                  so re-running the same refund twice is a no-op.
 *   audit                          Read-only onboarding audit (account, catalog, tax
 *                                  settings, webhook endpoints), secrets stripped.
 *
 * The API key comes from `STRIPE_CATALOG_KEY` and must match `--env` by prefix
 * (`rk_test_`/`sk_test_` for `test`, `rk_live_`/`sk_live_` for `live` — Stripe has no
 * separate sandbox API host, unlike Paddle; the key alone decides the mode).
 * `--env live` asks for a typed confirmation on a TTY and refuses otherwise.
 *
 * Exit codes: `0` success; `1` drift under `catalog --check` or a failed API call; `2` bad usage.
 * Amounts are never printed.
 */

import fs from "node:fs"
import path from "node:path"
import readline from "node:readline/promises"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const catalogPath = path.join(root, ".agent/docs/business/billing-catalog.json")
const API_BASE = "https://api.stripe.com/v1"
const TEST_KEY_PREFIXES = ["rk_test_", "sk_test_"]
const LIVE_KEY_PREFIXES = ["rk_live_", "sk_live_"]

/**
 * Prints a message and exits.
 *
 * @param {string} message - What went wrong.
 * @param {number} [code] - Exit code, `2` for usage errors by default.
 * @returns {never}
 */
function fail(message, code = 2) {
  console.error(`stripe: ${message}`)
  process.exit(code)
}

/**
 * Parses `argv` into a command, positional arguments and `--flag [value]` options.
 *
 * @param {string[]} argv - `process.argv.slice(2)`.
 * @returns {{ command: string | undefined, positional: string[], options: Record<string, string | true> }}
 */
function parseArgs(argv) {
  const [command, ...rest] = argv
  const positional = []
  const options = {}
  for (let index = 0; index < rest.length; index++) {
    const arg = rest[index]
    if (!arg.startsWith("--")) {
      positional.push(arg)
      continue
    }
    const name = arg.slice(2)
    const next = rest[index + 1]
    if (next !== undefined && !next.startsWith("--")) {
      options[name] = next
      index++
    } else {
      options[name] = true
    }
  }
  return { command, options, positional }
}

/**
 * Flattens a nested object into Stripe's bracket-notation form fields.
 *
 * @param {Record<string, unknown>} data - The request body.
 * @returns {URLSearchParams}
 */
function toFormBody(data) {
  const params = new URLSearchParams()
  function walk(value, key) {
    if (value === undefined || value === null) {
      return
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${key}[${index}]`))
    } else if (typeof value === "object") {
      for (const [childKey, childValue] of Object.entries(value)) {
        walk(childValue, `${key}[${childKey}]`)
      }
    } else {
      params.append(key, String(value))
    }
  }
  for (const [key, value] of Object.entries(data)) {
    walk(value, key)
  }
  return params
}

/**
 * Builds a REST client bound to one API key.
 *
 * @param {{ apiKey: string }} props - The restricted catalog key.
 * @returns {{ request: (method: string, pathname: string, body?: Record<string, unknown>, options?: { idempotencyKey?: string }) => Promise<any>, listAll: (pathname: string) => Promise<any[]> }}
 */
function createClient(props) {
  async function request(method, pathname, body, options = {}) {
    const url = pathname.startsWith("http") ? pathname : `${API_BASE}${pathname}`
    const response = await fetch(url, {
      body: body === undefined ? undefined : toFormBody(body).toString(),
      headers: {
        Authorization: `Bearer ${props.apiKey}`,
        ...(body === undefined ? {} : { "Content-Type": "application/x-www-form-urlencoded" }),
        ...(options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {}),
      },
      method,
    })
    const text = await response.text()
    const json = text ? JSON.parse(text) : {}
    if (!response.ok) {
      const error = json.error ?? {}
      throw new Error(`${method} ${pathname} → ${response.status} ${error.type ?? ""}: ${error.message ?? text}`)
    }
    return json
  }

  async function listAll(pathname) {
    const items = []
    const url = new URL(pathname.startsWith("http") ? pathname : `${API_BASE}${pathname}`)
    for (;;) {
      const page = await request("GET", url.toString())
      items.push(...page.data)
      if (!page.has_more || page.data.length === 0) {
        break
      }
      url.searchParams.set("starting_after", page.data[page.data.length - 1].id)
    }
    return items
  }

  return { listAll, request }
}

/**
 * Asks for a typed confirmation before any `--env live` run.
 *
 * @returns {Promise<void>}
 */
async function confirmLive() {
  if (!process.stdin.isTTY) {
    fail("--env live needs an interactive terminal to confirm")
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const answer = await rl.question('This changes the LIVE Stripe account. Type "live" to continue: ')
  rl.close()
  if (answer.trim() !== "live") {
    fail("aborted")
  }
}

/**
 * Reads the git-ignored catalog definition.
 *
 * @returns {{ products: Array<{ key: string, name: string, description: string, taxCode: string, status: "active" | "archived", imageUrl?: string | null, prices: Array<{ key: string, lookupKey: string, name?: string | null, description: string, amount: number, currency: string, taxBehavior: "inclusive" | "exclusive", status: "active" | "archived" }> }> }}
 */
function readCatalog() {
  if (!fs.existsSync(catalogPath)) {
    fail(`missing ${path.relative(root, catalogPath)} (git-ignored; see the stripe-checkout-migration spec)`)
  }
  return JSON.parse(fs.readFileSync(catalogPath, "utf8"))
}

/**
 * Indexes remote products by `metadata.vexcmsKey`.
 *
 * @param {any[]} products - Products from the API.
 * @returns {Map<string, any>}
 */
function byVexcmsKey(products) {
  const map = new Map()
  for (const product of products) {
    const key = product.metadata?.vexcmsKey
    if (typeof key === "string") {
      map.set(key, product)
    }
  }
  return map
}

/**
 * Indexes remote prices by Stripe's own `lookup_key`.
 *
 * @param {any[]} prices - Prices from the API.
 * @returns {Map<string, any>}
 */
function byLookupKey(prices) {
  const map = new Map()
  for (const price of prices) {
    if (typeof price.lookup_key === "string") {
      map.set(price.lookup_key, price)
    }
  }
  return map
}

/**
 * Lists every product and price, active and archived (Stripe's list endpoints return
 * both unless filtered by `active`).
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @returns {Promise<{ products: Map<string, any>, prices: Map<string, any> }>}
 */
async function readRemoteCatalog(client) {
  const [products, prices] = await Promise.all([client.listAll("/products?limit=100"), client.listAll("/prices?limit=100")])
  return { prices: byLookupKey(prices), products: byVexcmsKey(products) }
}

/**
 * `catalog`: creates missing products/prices and aligns status, name, description, tax
 * code and tax behavior, or only reports drift.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @param {{ check: boolean }} props - `check` reports drift without writing.
 * @returns {Promise<void>}
 */
async function runCatalog(client, props) {
  const catalog = readCatalog()
  const remote = await readRemoteCatalog(client)
  const drift = []
  const ids = {}

  for (const product of catalog.products) {
    const wantsActiveProduct = product.status === "active"
    let remoteProduct = remote.products.get(product.key)
    if (!remoteProduct) {
      drift.push(`product ${product.key}: missing`)
      if (!props.check) {
        remoteProduct = await client.request("POST", "/products", {
          active: wantsActiveProduct,
          description: product.description,
          images: product.imageUrl ? [product.imageUrl] : undefined,
          metadata: { vexcmsKey: product.key },
          name: product.name,
          tax_code: product.taxCode,
        })
      }
    } else if (
      remoteProduct.name !== product.name ||
      (remoteProduct.description ?? null) !== (product.description ?? null) ||
      (remoteProduct.tax_code ?? null) !== (product.taxCode ?? null) ||
      remoteProduct.active !== wantsActiveProduct
    ) {
      drift.push(`product ${product.key}: name, description, tax code or status differs`)
      if (!props.check) {
        await client.request("POST", `/products/${remoteProduct.id}`, {
          active: wantsActiveProduct,
          description: product.description,
          name: product.name,
          tax_code: product.taxCode,
        })
      }
    }
    if (remoteProduct) {
      ids[product.key] = remoteProduct.id
    }

    for (const price of product.prices) {
      const wantsActivePrice = price.status === "active"
      let remotePrice = remote.prices.get(price.lookupKey)
      if (remotePrice && (remotePrice.unit_amount !== price.amount || remotePrice.currency !== price.currency || remotePrice.tax_behavior !== price.taxBehavior)) {
        fail(`price ${price.key}: amount, currency or tax behavior differs from the catalog file; fix it by hand, the script never reprices`, 1)
      }
      if (!remotePrice) {
        drift.push(`price ${price.key}: missing`)
        if (!props.check && remoteProduct) {
          remotePrice = await client.request("POST", "/prices", {
            active: wantsActivePrice,
            currency: price.currency,
            lookup_key: price.lookupKey,
            metadata: { vexcmsKey: price.key },
            nickname: price.name ?? undefined,
            product: remoteProduct.id,
            tax_behavior: price.taxBehavior,
            unit_amount: price.amount,
          })
        }
      } else {
        if (remotePrice.active !== wantsActivePrice || (remotePrice.nickname ?? null) !== (price.name ?? null)) {
          drift.push(`price ${price.key}: ${remotePrice.active ? "active" : "archived"} → ${price.status}`)
          if (!props.check) {
            await client.request("POST", `/prices/${remotePrice.id}`, {
              active: wantsActivePrice,
              nickname: price.name ?? "",
            })
          }
        }
      }
      if (remotePrice) {
        ids[price.key] = remotePrice.id
      }
    }
  }

  console.log(drift.length === 0 ? "catalog: no drift" : `catalog: ${props.check ? "drift" : "applied"}\n  ${drift.join("\n  ")}`)
  console.log(JSON.stringify(ids, null, 2))
  if (props.check && drift.length > 0) {
    process.exit(1)
  }
}

/**
 * `payment-link`: a throwaway test aid — a Stripe Payment Link for the catalog's active
 * `founding` price, redirecting to `props.url` on completion.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @param {{ url: string }} props - The post-completion redirect URL.
 * @returns {Promise<void>}
 */
async function runPaymentLink(client, props) {
  const catalog = readCatalog()
  const founding = catalog.products.find((product) => product.key === "founding")
  if (!founding) {
    fail("no 'founding' product in the catalog file", 1)
  }
  const price = founding.prices.find((entry) => entry.status === "active")
  if (!price) {
    fail("no active price on the founding product", 1)
  }
  const remotePrices = await client.listAll(`/prices?lookup_keys[]=${encodeURIComponent(price.lookupKey)}&limit=1`)
  const remotePrice = remotePrices[0]
  if (!remotePrice) {
    fail(`price ${price.key} doesn't exist remotely yet; run catalog first`, 1)
  }
  const link = await client.request("POST", "/payment_links", {
    after_completion: { redirect: { url: props.url }, type: "redirect" },
    line_items: [{ price: remotePrice.id, quantity: 1 }],
  })
  console.log(`payment-link: ${link.url}`)
}

/**
 * `refund`: full refund of a PaymentIntent, idempotent per PaymentIntent id.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @param {{ paymentIntentId: string }} props - The PaymentIntent to refund.
 * @returns {Promise<void>}
 */
async function runRefund(client, props) {
  const refund = await client.request("POST", "/refunds", { payment_intent: props.paymentIntentId }, { idempotencyKey: `refund:${props.paymentIntentId}` })
  console.log(`refund: ${refund.id} ${refund.status}`)
}

/**
 * `audit`: the read-only onboarding audit, secrets stripped.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @returns {Promise<void>}
 */
async function runAudit(client) {
  async function check(fn) {
    try {
      return { ok: true, value: await fn() }
    } catch (error) {
      return { error: String(error), ok: false }
    }
  }
  const report = {
    account: await check(async () => {
      const account = await client.request("GET", "/account")
      return { chargesEnabled: account.charges_enabled, country: account.country, detailsSubmitted: account.details_submitted, id: account.id }
    }),
    catalog: await check(async () => (await client.listAll("/products?limit=100")).map((product) => ({ active: product.active, id: product.id, name: product.name }))),
    tax_settings: await check(async () => {
      const settings = await client.request("GET", "/tax/settings")
      return { status: settings.status }
    }),
    webhook_endpoints: await check(async () =>
      (await client.listAll("/webhook_endpoints?limit=100")).map((endpoint) => ({ enabledEvents: endpoint.enabled_events, id: endpoint.id, status: endpoint.status, url: endpoint.url })),
    ),
  }
  console.log(JSON.stringify(report, null, 2))
}

const { command, options, positional } = parseArgs(process.argv.slice(2))
const environment = options.env
if (!command) {
  fail("usage: scripts/stripe.mjs <command> --env test|live (see the file header)")
}
if (environment !== "test" && environment !== "live") {
  fail("--env test|live is required")
}
const apiKey = process.env.STRIPE_CATALOG_KEY
if (!apiKey) {
  fail("STRIPE_CATALOG_KEY is not set (run with --env-file=apps/www/.env.local)")
}
const expectedPrefixes = environment === "test" ? TEST_KEY_PREFIXES : LIVE_KEY_PREFIXES
if (!expectedPrefixes.some((prefix) => apiKey.startsWith(prefix))) {
  fail(`STRIPE_CATALOG_KEY is not a ${environment} key`)
}
if (environment === "live" && command !== "whoami" && command !== "audit") {
  await confirmLive()
}
const client = createClient({ apiKey })

switch (command) {
  case "whoami": {
    const account = await client.request("GET", "/account")
    console.log(JSON.stringify({ chargesEnabled: account.charges_enabled, country: account.country, id: account.id, mode: environment }, null, 2))
    break
  }
  case "catalog":
    await runCatalog(client, { check: options.check === true })
    break
  case "payment-link":
    if (typeof options.url !== "string") {
      fail("payment-link needs --url <redirectUrl>")
    }
    await runPaymentLink(client, { url: options.url })
    break
  case "refund":
    if (!positional[0]?.startsWith("pi_")) {
      fail("refund needs a PaymentIntent id (pi_...)")
    }
    await runRefund(client, { paymentIntentId: positional[0] })
    break
  case "audit":
    await runAudit(client)
    break
  default:
    fail(`unknown command ${command}`)
}
```

#### `packages/stripe/src/collections/constants.ts`
```ts
/** Table slug of the founding buyers recorded from Stripe's webhooks. */
export const TABLE_SLUG_FOUNDING_MEMBERS = "foundingMembers" as const;

/** Table slug of the opted-in Founding members listing entries. */
export const TABLE_SLUG_FOUNDING_LISTINGS = "foundingListings" as const;

/** Table slug of the processed-webhook ledger (one row per Stripe event id). */
export const TABLE_SLUG_STRIPE_EVENTS = "stripeEvents" as const;

/** Table slug of a payment-link checkout a signed-in buyer claimed before paying: payment intent → host-app user. */
export const TABLE_SLUG_FOUNDING_CLAIMS = "foundingClaims" as const;

/** Longest user ID the checkout carries; Convex IDs are 32. */
export const FOUNDING_USER_ID_MAX_LENGTH = 64;

/** Longest value Stripe accepts for one `metadata` entry — a hard API limit, not a VexCMS choice. */
export const STRIPE_METADATA_VALUE_MAX_LENGTH = 500;

/**
 * A founding member's state, driven only by Stripe's webhooks:
 * - `active`: paid and counted against the seat cap.
 * - `overCap`: paid after the cap was reached; refunded automatically, not counted.
 * - `refunded`: fully refunded; not counted, listing removed.
 * - `disputed`: under a chargeback; still counted (a reversal returns it to `active`), listing hidden.
 */
export const FOUNDING_MEMBER_STATUSES = {
  active: "active",
  disputed: "disputed",
  overCap: "overCap",
  refunded: "refunded",
} as const;

/** One of {@link FOUNDING_MEMBER_STATUSES}. */
export type FoundingMemberStatus = (typeof FOUNDING_MEMBER_STATUSES)[keyof typeof FOUNDING_MEMBER_STATUSES];

/** Statuses that hold a seat. */
export const SEAT_HOLDING_STATUSES: readonly FoundingMemberStatus[] = [
  FOUNDING_MEMBER_STATUSES.active,
  FOUNDING_MEMBER_STATUSES.disputed,
];

/** Longest display name a buyer can choose for the listing. */
export const LISTING_DISPLAY_NAME_MAX_LENGTH = 60;
```

#### `packages/stripe/src/collections/stripeCheckoutData.ts`
```ts
import { FOUNDING_USER_ID_MAX_LENGTH, LISTING_DISPLAY_NAME_MAX_LENGTH, STRIPE_METADATA_VALUE_MAX_LENGTH } from "./constants";

/** Keys of the founding details the checkout action attaches as Stripe `metadata`. */
export const FOUNDING_CHECKOUT_DATA_KEYS = {
  githubUsername: "githubUsername",
  listingName: "listingName",
  userId: "userId",
} as const;

/** GitHub's username rule: 1–39 letters, digits or single inner hyphens. */
const GITHUB_USERNAME_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

/** The founding details a buyer gave before paying, each `null` when absent or invalid. */
export interface FoundingCheckoutData {
  githubUsername: string | null;
  listingName: string | null;
  userId: string | null;
}

/**
 * Normalizes what a buyer typed as their GitHub username: trims it and strips
 * a leading `@` or `github.com/` URL.
 *
 * @param input - The raw field value.
 * @returns The bare username, or `""` when nothing was entered.
 */
export function normalizeGithubUsername(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
}

/**
 * Whether a normalized username fits GitHub's rules.
 *
 * @param username - Output of {@link normalizeGithubUsername}.
 * @returns `true` for 1–39 letters, digits or single inner hyphens.
 */
export function isValidGithubUsername(username: string): boolean {
  return GITHUB_USERNAME_PATTERN.test(username);
}

/**
 * Normalizes a listing display name: trimmed, inner whitespace collapsed.
 *
 * @param input - The raw field value.
 * @returns The name, or `null` when empty or longer than {@link LISTING_DISPLAY_NAME_MAX_LENGTH}.
 */
export function normalizeListingName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, " ");
  return name.length > 0 && name.length <= LISTING_DISPLAY_NAME_MAX_LENGTH ? name : null;
}

/**
 * Clamps a value to Stripe's hard 500-character-per-`metadata`-value limit. Every field
 * this module writes already fits under its own max length (39, 60 or 64 characters), so
 * this only guards against a future field whose own cap is raised past Stripe's ceiling.
 *
 * @param value - The value about to be written to `metadata`.
 * @returns `value`, truncated to {@link STRIPE_METADATA_VALUE_MAX_LENGTH} characters.
 */
export function clampToStripeMetadataLimit(value: string): string {
  return value.length > STRIPE_METADATA_VALUE_MAX_LENGTH ? value.slice(0, STRIPE_METADATA_VALUE_MAX_LENGTH) : value;
}

/**
 * Builds the `metadata` the checkout action attaches to a founding checkout session,
 * omitting empty values. The listing name is included only with the buyer's consent.
 *
 * @param props.githubUsername - The username field, raw.
 * @param props.listingName - The display name field, raw.
 * @param props.listingConsent - Whether the buyer ticked the listing checkbox.
 * @param props.userId - The signed-in buyer's host-app user ID, or `null` when signed out.
 * @returns The `metadata` object, with only the valid, consented values.
 */
export function buildFoundingCheckoutData(props: {
  githubUsername: string;
  listingConsent: boolean;
  listingName: string;
  userId: string | null;
}): Record<string, string> {
  const data: Record<string, string> = {};
  const githubUsername = normalizeGithubUsername(props.githubUsername);
  if (isValidGithubUsername(githubUsername)) {
    data[FOUNDING_CHECKOUT_DATA_KEYS.githubUsername] = clampToStripeMetadataLimit(githubUsername);
  }
  const listingName = props.listingConsent ? normalizeListingName(props.listingName) : null;
  if (listingName) {
    data[FOUNDING_CHECKOUT_DATA_KEYS.listingName] = clampToStripeMetadataLimit(listingName);
  }
  const userId = props.userId?.trim() ?? "";
  if (userId.length > 0 && userId.length <= FOUNDING_USER_ID_MAX_LENGTH) {
    data[FOUNDING_CHECKOUT_DATA_KEYS.userId] = clampToStripeMetadataLimit(userId);
  }
  return data;
}

/**
 * Reads the founding details back out of a completed checkout's `metadata`. The values
 * came from the buyer's browser, so each is re-validated and dropped when invalid.
 *
 * @param metadata - The checkout's string-valued metadata.
 * @returns The validated details, `null` where absent or invalid.
 */
export function readFoundingCheckoutData(metadata: Record<string, string>): FoundingCheckoutData {
  const rawUsername = metadata[FOUNDING_CHECKOUT_DATA_KEYS.githubUsername];
  const githubUsername = rawUsername === undefined ? "" : normalizeGithubUsername(rawUsername);
  const rawName = metadata[FOUNDING_CHECKOUT_DATA_KEYS.listingName];
  const rawUserId = metadata[FOUNDING_CHECKOUT_DATA_KEYS.userId];
  const userId = rawUserId?.trim() ?? "";
  return {
    githubUsername: isValidGithubUsername(githubUsername) ? githubUsername : null,
    listingName: rawName === undefined ? null : normalizeListingName(rawName),
    userId: userId.length > 0 && userId.length <= FOUNDING_USER_ID_MAX_LENGTH ? userId : null,
  };
}
```

#### `packages/stripe/src/collections/stripeCheckoutData.test.ts`
```ts
import { describe, expect, it } from "vitest";

import { buildFoundingCheckoutData, clampToStripeMetadataLimit, readFoundingCheckoutData } from "./stripeCheckoutData";

describe("founding checkout data", () => {
  it("normalizes a pasted @handle or profile URL and drops the listing name without consent", () => {
    expect(
      buildFoundingCheckoutData({ githubUsername: " @octo-cat ", listingConsent: false, listingName: "Octo", userId: null }),
    ).toEqual({
      githubUsername: "octo-cat",
    });
    expect(
      buildFoundingCheckoutData({
        githubUsername: "https://github.com/octocat/",
        listingConsent: true,
        listingName: "  Octo   Studio ",
        userId: null,
      }),
    ).toEqual({ githubUsername: "octocat", listingName: "Octo Studio" });
  });

  it("omits usernames GitHub would reject and empty fields", () => {
    for (const githubUsername of ["-octo", "octo-", "oc--to", "octo_cat", "a".repeat(40), ""]) {
      expect(buildFoundingCheckoutData({ githubUsername, listingConsent: true, listingName: " ", userId: null })).toEqual({});
    }
  });

  it("re-validates values read back from a checkout session, since the browser supplied them", () => {
    expect(readFoundingCheckoutData({ githubUsername: "bad name", listingName: "x".repeat(61) })).toEqual({
      githubUsername: null,
      listingName: null,
      userId: null,
    });
    expect(readFoundingCheckoutData({ githubUsername: "octocat", listingName: "Octo" })).toEqual({
      githubUsername: "octocat",
      listingName: "Octo",
      userId: null,
    });
    expect(readFoundingCheckoutData({})).toEqual({ githubUsername: null, listingName: null, userId: null });
  });

  it("carries the user ID through build and read", () => {
    const data = buildFoundingCheckoutData({ githubUsername: "", listingConsent: false, listingName: "", userId: "k57abc" });
    expect(data).toEqual({ userId: "k57abc" });
    expect(readFoundingCheckoutData(data)).toEqual({ githubUsername: null, listingName: null, userId: "k57abc" });
  });

  it("drops an empty or oversize user ID", () => {
    expect(buildFoundingCheckoutData({ githubUsername: "", listingConsent: false, listingName: "", userId: " " })).toEqual({});
    expect(readFoundingCheckoutData({ userId: "x".repeat(65) }).userId).toBeNull();
  });

  it("clamps a value longer than Stripe's 500-character metadata limit", () => {
    expect(clampToStripeMetadataLimit("x".repeat(501))).toBe("x".repeat(500));
    expect(clampToStripeMetadataLimit("short")).toBe("short");
  });
});
```

#### `packages/stripe/src/collections/index.ts`
```ts
import { date, defineCollection, email, select, text } from "@vexcms/core";

import {
  FOUNDING_MEMBER_STATUSES,
  TABLE_SLUG_FOUNDING_CLAIMS,
  TABLE_SLUG_FOUNDING_LISTINGS,
  TABLE_SLUG_FOUNDING_MEMBERS,
  TABLE_SLUG_STRIPE_EVENTS,
} from "./constants";

export * from "./constants";
export * from "./stripeCheckoutData";

/**
 * Founding buyers, written only by the Stripe webhook. Holds exactly what a
 * later Pro-licence claim needs (`transactionId`, `customerId`, `email`), the
 * GitHub username the buyer gave at checkout (for bug-report priority and
 * weighted roadmap votes), and the state the webhook runs on (`status`,
 * `purchasedAt`, `lastEventAt`). `transactionId` holds the Stripe
 * PaymentIntent id and `customerId` the Stripe Customer id — the field names
 * stay as Paddle left them so the table needs no migration. `purchasedAt`
 * stays empty when a refund or dispute event for the payment arrives before
 * its `checkout.session.completed`. `userId` is the buyer's account in the
 * host app, set by the webhook from the checkout or a claim, cleared when
 * that account is deleted.
 */
export const foundingMembers = defineCollection({
  slug: TABLE_SLUG_FOUNDING_MEMBERS,
  interfaceName: "FoundingMember",
  timestamps: false,
  disableCreate: true,
  labels: {
    singular: "Founding Member",
    plural: "Founding Members",
  },
  admin: {
    useAsTitle: "transactionId",
    icon: "BadgeCheck",
    view: {
      sort: { field: "lastEventAt", order: "desc" },
      searchFields: ["transactionId", "email"],
      columns: [
        { field: "transactionId", pinned: "left", width: 260 },
        { field: "status", width: 110 },
        { field: "email", width: 240 },
        { field: "githubUsername", width: 180 },
        { field: "userId", width: 260 },
        { field: "customerId", width: 260 },
        { field: "purchasedAt", width: 170 },
        { field: "lastEventAt", width: 170 },
      ],
      bulkActions: { delete: false },
    },
  },
  fields: {
    transactionId: text({
      label: "Transaction ID",
      required: true,
      index: "by_transactionId",
      searchIndex: { name: "search_founding_members_transaction_id", filterFields: [] },
    }),
    customerId: text({
      label: "Customer ID",
      index: "by_customerId",
    }),
    email: email({
      label: "Email",
      index: "by_email",
      searchIndex: { name: "search_founding_members_email", filterFields: [] },
    }),
    githubUsername: text({
      label: "GitHub Username",
      index: "by_githubUsername",
    }),
    userId: text({
      label: "User ID",
      index: "by_userId",
    }),
    status: select({
      label: "Status",
      required: true,
      index: "by_status",
      hasMany: false,
      schema: { validator: "literal" },
      options: [
        { label: "Active", value: FOUNDING_MEMBER_STATUSES.active },
        { label: "Over cap (refunded)", value: FOUNDING_MEMBER_STATUSES.overCap },
        { label: "Refunded", value: FOUNDING_MEMBER_STATUSES.refunded },
        { label: "Disputed", value: FOUNDING_MEMBER_STATUSES.disputed },
      ],
    }),
    purchasedAt: date({
      label: "Purchased At",
      index: "by_purchasedAt",
      admin: { enableSorting: true },
    }),
    lastEventAt: date({
      label: "Last Event At",
      required: true,
      index: "by_lastEventAt",
      admin: { enableSorting: true },
    }),
  },
});

/**
 * Founding members who opted in to the public listing after checkout, under a
 * display name they chose (never the billing name). Deleted on opt-out or refund.
 */
export const foundingListings = defineCollection({
  slug: TABLE_SLUG_FOUNDING_LISTINGS,
  interfaceName: "FoundingListing",
  timestamps: false,
  disableCreate: true,
  labels: {
    singular: "Founding Listing",
    plural: "Founding Listings",
  },
  admin: {
    useAsTitle: "displayName",
    icon: "ListChecks",
    view: {
      sort: { field: "_creationTime", order: "asc" },
      columns: [
        { field: "displayName", pinned: "left", width: 240 },
        { field: "transactionId", width: 260 },
      ],
      bulkActions: { delete: false },
    },
  },
  fields: {
    transactionId: text({
      label: "Transaction ID",
      required: true,
      index: "by_transactionId",
    }),
    displayName: text({
      label: "Display Name",
      required: true,
    }),
  },
});

/**
 * Payment-link checkouts a signed-in buyer claimed before paying: payment
 * intent → host-app user.
 */
export const foundingClaims = defineCollection({
  slug: TABLE_SLUG_FOUNDING_CLAIMS,
  interfaceName: "FoundingClaim",
  timestamps: false,
  disableCreate: true,
  labels: {
    singular: "Founding Claim",
    plural: "Founding Claims",
  },
  admin: {
    useAsTitle: "transactionId",
    icon: "Link",
    view: {
      sort: { field: "_creationTime", order: "desc" },
      columns: [
        { field: "transactionId", pinned: "left", width: 260 },
        { field: "userId", width: 260 },
      ],
      bulkActions: { delete: false },
    },
  },
  fields: {
    transactionId: text({
      label: "Transaction ID",
      required: true,
      index: "by_transactionId",
    }),
    userId: text({
      label: "User ID",
      required: true,
      index: "by_userId",
    }),
  },
});

/**
 * The processed-webhook ledger: one row per Stripe event id, written in the
 * same mutation as the event's effects, so a duplicate delivery is a no-op.
 * `@convex-dev/stripe`'s own claim table covers signature-verified delivery
 * only — it does not survive a crash mid-handler, so the custom event
 * handlers (Step 4) read and write this table themselves before applying
 * any effect.
 */
export const stripeEvents = defineCollection({
  slug: TABLE_SLUG_STRIPE_EVENTS,
  interfaceName: "StripeEvent",
  timestamps: false,
  disableCreate: true,
  labels: {
    singular: "Stripe Event",
    plural: "Stripe Events",
  },
  admin: {
    useAsTitle: "eventId",
    icon: "Webhook",
    view: {
      sort: { field: "occurredAt", order: "desc" },
      columns: [
        { field: "eventId", pinned: "left", width: 260 },
        { field: "eventType", width: 200 },
        { field: "occurredAt", width: 170 },
      ],
      bulkActions: { delete: false },
    },
  },
  fields: {
    eventId: text({
      label: "Event ID",
      required: true,
      index: "by_eventId",
    }),
    eventType: text({
      label: "Event Type",
      required: true,
    }),
    occurredAt: date({
      label: "Occurred At",
      required: true,
      index: "by_occurredAt",
      admin: { enableSorting: true },
    }),
  },
});
```

**Design decision — the email round-trip disappears.** Paddle's webhook had no buyer
email on `transaction.completed` and had to call back into Paddle's API
(`getCustomerEmail`) to fill `foundingMembers.email`, with a `emailFetchFailed`
notification path for when that call failed. Stripe's `checkout.session.completed`
event carries `customer_details.email` directly on the event payload, so that whole
round-trip and its failure path disappear in Step 4's ingest — `foundingMembers.email`
is set straight from the event with no extra network call and no corresponding failure
mode to model.

**Done when:** a `catalog` implementation that matches prices by `metadata.vexcmsKey`
instead of Stripe's `lookup_key` (copying Paddle's price-matching, which has no
`lookup_key` concept) creates a SECOND price on every rerun once the file's price `key`
is unchanged but no `lookup_key` was ever set remotely — `node --env-file=apps/www/.env.local
scripts/stripe.mjs catalog --env test` run twice prints a `price founding: missing` drift
line and "catalog: applied" on the second run instead of "catalog: no drift"; the correct,
`lookup_key`-matched implementation is idempotent and the second run prints "no drift".
Separately, an implementation that reprices on drift (PATCHing `unit_amount`) instead of
failing closed passes a hand-edited amount silently — the correct implementation exits 1
on `catalog --check`.
**Verify:** `node --env-file=apps/www/.env.local scripts/stripe.mjs catalog --env test`
creates `founding` active and the three future-tier products archived; rerun prints
"catalog: no drift"; `scripts/stripe.mjs catalog --check --env test` exits 1 after a
hand-edited `amount` in `.agent/docs/business/billing-catalog.json`.

### Step 3 — Server: domain logic + Stripe API client [agent]

Why: dependencies before dependents — the webhook wiring (Step 4) consumes these.

- [ ] `packages/stripe/src/server/types.ts` (`StripeEvent` union: `checkoutCompleted`, `refund`, `dispute`, `other`)
- [ ] `packages/stripe/src/server/parseStripeEvent.ts` + test (component-verified `Stripe.Event` → domain event)
- [ ] `packages/stripe/src/server/reduceFoundingMember.ts` + test (port from paddle package; same states/effects, minus `fetchEmail`)
- [ ] `packages/stripe/src/server/createStripeApiClient.ts` + test (fetch, no SDK: refund + the one charge→PaymentIntent lookup `radar.early_fraud_warning` needs)
- [ ] `packages/stripe/src/server/index.ts` (barrel, replaces Step 1's placeholder)

#### packages/stripe/src/server/types.ts

```ts
import type { FoundingMemberStatus } from "../collections/constants";

/** Fields every parsed Stripe webhook event carries. `occurredAt` is epoch milliseconds (Stripe's `created` is epoch seconds). */
export interface StripeEventBase {
  eventId: string;
  eventType: string;
  occurredAt: number;
}

/**
 * A `checkout.session.completed` event, reduced to what founding fulfillment
 * reads. `email` comes straight off `customer_details.email` — Stripe hands
 * it to the webhook directly, unlike Paddle's transaction, so there is no
 * round-trip to fetch it. `amount`/`currency` are the session's own
 * `amount_total`/`currency`; `amount` is an integer in the currency's
 * smallest unit (`79500` for $795.00 USD).
 */
export interface StripeCheckoutCompletedEvent extends StripeEventBase {
  kind: "checkoutCompleted";
  eventType: "checkout.session.completed";
  paymentIntentId: string;
  customerId: string | null;
  email: string | null;
  amount: number;
  currency: string | null;
  /** The session's `metadata`, string values only; `{}` when absent. */
  checkoutData: Record<string, string>;
}

/** A `charge.refunded` event: `full` is `amount_refunded >= amount` (no pending/approval state, unlike a Paddle adjustment). */
export interface StripeRefundEvent extends StripeEventBase {
  kind: "refund";
  eventType: "charge.refunded";
  paymentIntentId: string;
  full: boolean;
  /** The amount refunded so far (`amount_refunded`). */
  amount: number | null;
  currency: string | null;
}

/**
 * A `charge.dispute.created`/`charge.dispute.closed`/`radar.early_fraud_warning.created`
 * event — Stripe's three distinct dispute-family events, folded into one
 * kind like Paddle's single `adjustment`. `status` is Stripe's own dispute
 * status (`"won"`, `"lost"`, …) for the two `charge.dispute.*` types, and
 * `null` for the radar event, which has none. `reduceFoundingMember`
 * decides what each combination means.
 */
export interface StripeDisputeEvent extends StripeEventBase {
  kind: "dispute";
  eventType: "charge.dispute.closed" | "charge.dispute.created" | "radar.early_fraud_warning.created";
  paymentIntentId: string;
  status: string | null;
  amount: number | null;
  currency: string | null;
}

/** Any other event type: recorded in the ledger, otherwise ignored. */
export interface StripeOtherEvent extends StripeEventBase {
  kind: "other";
}

/** A verified, parsed Stripe webhook event. Every field is a Convex-safe value (no `undefined`). */
export type StripeEvent = StripeCheckoutCompletedEvent | StripeDisputeEvent | StripeOtherEvent | StripeRefundEvent;

/** The founding-member row state the reducer reads and writes (`foundingMembers`' Paddle-era field names, now holding Stripe ids). */
export interface FoundingMemberState {
  transactionId: string;
  customerId: string | null;
  email: string | null;
  status: FoundingMemberStatus;
  purchasedAt: number | null;
  lastEventAt: number;
}

/** What the NOTIFY hook receives: no buyer name, no email. */
export interface FoundingNotification {
  type: "dispute" | "disputeReversed" | "disputeWarning" | "overCapRefundFailed" | "partialRefund" | "refund" | "sale";
  paymentIntentId: string;
  amount: number | null;
  currency: string | null;
}

/** A side effect the caller runs after persisting the reducer's member state. */
export type FoundingEffect =
  | { type: "deleteListing"; transactionId: string }
  | { type: "notify"; notification: FoundingNotification }
  | { type: "refund"; transactionId: string };
```

#### packages/stripe/src/server/parseStripeEvent.ts

```ts
import * as z from "zod";

import type { StripeEvent } from "./types";

const eventEnvelopeSchema = z.object({
  created: z.number(),
  data: z.object({ object: z.unknown() }),
  id: z.string().min(1),
  type: z.string().min(1),
});

const checkoutSessionSchema = z.object({
  amount_total: z.number(),
  currency: z.string().nullish(),
  customer: z.string().nullish(),
  customer_details: z.object({ email: z.string().nullish() }).nullish(),
  metadata: z.record(z.string(), z.string()).nullish(),
  payment_intent: z.string().min(1),
});

const chargeSchema = z.object({
  amount: z.number(),
  amount_refunded: z.number(),
  currency: z.string().nullish(),
  payment_intent: z.string().min(1),
});

const disputeLikeSchema = z.object({
  amount: z.number().nullish(),
  currency: z.string().nullish(),
  payment_intent: z.string().min(1),
  status: z.string().nullish(),
});

/**
 * Parses a component-verified `Stripe.Event`-shaped object into a
 * {@link StripeEvent}. Only the fields founding fulfillment reads are kept;
 * every other event type becomes `other`. Pure and synchronous — the one
 * event type that needs an extra lookup first (`radar.early_fraud_warning.created`,
 * whose own payload carries no `payment_intent`) is enriched by the caller
 * (`http.ts`) before it reaches this function.
 *
 * @param rawEvent - The component-verified event.
 * @returns The parsed event, with `occurredAt` in epoch milliseconds.
 * @throws When a field the event type needs is missing.
 */
export function parseStripeEvent(rawEvent: unknown): StripeEvent {
  const envelope = eventEnvelopeSchema.parse(rawEvent);
  const base = { eventId: envelope.id, occurredAt: envelope.created * 1000 };

  if (envelope.type === "checkout.session.completed") {
    const session = checkoutSessionSchema.parse(envelope.data.object);
    return {
      ...base,
      amount: session.amount_total,
      checkoutData: session.metadata ?? {},
      currency: session.currency ?? null,
      customerId: session.customer ?? null,
      email: session.customer_details?.email ?? null,
      eventType: envelope.type,
      kind: "checkoutCompleted",
      paymentIntentId: session.payment_intent,
    };
  }

  if (envelope.type === "charge.refunded") {
    const charge = chargeSchema.parse(envelope.data.object);
    return {
      ...base,
      amount: charge.amount_refunded,
      currency: charge.currency ?? null,
      eventType: envelope.type,
      full: charge.amount_refunded >= charge.amount,
      kind: "refund",
      paymentIntentId: charge.payment_intent,
    };
  }

  if (envelope.type === "charge.dispute.created" || envelope.type === "charge.dispute.closed" || envelope.type === "radar.early_fraud_warning.created") {
    const dispute = disputeLikeSchema.parse(envelope.data.object);
    return {
      ...base,
      amount: dispute.amount ?? null,
      currency: dispute.currency ?? null,
      eventType: envelope.type,
      kind: "dispute",
      paymentIntentId: dispute.payment_intent,
      status: dispute.status ?? null,
    };
  }

  return { ...base, eventType: envelope.type, kind: "other" };
}
```

#### packages/stripe/src/server/parseStripeEvent.test.ts

```ts
import { describe, expect, it } from "vitest";

import { parseStripeEvent } from "./parseStripeEvent";

describe("parseStripeEvent", () => {
  it("keeps the founding fields of checkout.session.completed", () => {
    const event = parseStripeEvent({
      created: 1_796_119_129,
      data: {
        object: {
          amount_total: 79_500,
          currency: "usd",
          customer: "cus_01",
          customer_details: { email: "buyer@example.com" },
          metadata: { githubUsername: "octocat" },
          payment_intent: "pi_01",
        },
      },
      id: "evt_01",
      type: "checkout.session.completed",
    });
    expect(event).toEqual({
      amount: 79_500,
      checkoutData: { githubUsername: "octocat" },
      currency: "usd",
      customerId: "cus_01",
      email: "buyer@example.com",
      eventId: "evt_01",
      eventType: "checkout.session.completed",
      kind: "checkoutCompleted",
      occurredAt: 1_796_119_129_000,
      paymentIntentId: "pi_01",
    });
  });

  it("reads a charge.refunded amount and decides full vs partial", () => {
    const full = parseStripeEvent({
      created: 1_796_119_200,
      data: { object: { amount: 79_500, amount_refunded: 79_500, currency: "usd", payment_intent: "pi_01" } },
      id: "evt_02",
      type: "charge.refunded",
    });
    expect(full).toEqual({
      amount: 79_500,
      currency: "usd",
      eventId: "evt_02",
      eventType: "charge.refunded",
      full: true,
      kind: "refund",
      occurredAt: 1_796_119_200_000,
      paymentIntentId: "pi_01",
    });

    const partial = parseStripeEvent({
      created: 1_796_119_200,
      data: { object: { amount: 79_500, amount_refunded: 20_000, currency: "usd", payment_intent: "pi_01" } },
      id: "evt_03",
      type: "charge.refunded",
    });
    expect(partial.kind === "refund" && partial.full).toBe(false);
  });

  it("reads a dispute's status and a radar warning's injected payment_intent", () => {
    const closed = parseStripeEvent({
      created: 1_796_119_300,
      data: { object: { amount: 79_500, currency: "usd", payment_intent: "pi_01", status: "lost" } },
      id: "evt_04",
      type: "charge.dispute.closed",
    });
    expect(closed).toEqual({
      amount: 79_500,
      currency: "usd",
      eventId: "evt_04",
      eventType: "charge.dispute.closed",
      kind: "dispute",
      occurredAt: 1_796_119_300_000,
      paymentIntentId: "pi_01",
      status: "lost",
    });

    const warning = parseStripeEvent({
      created: 1_796_119_300,
      data: { object: { charge: "ch_01", payment_intent: "pi_01" } },
      id: "evt_05",
      type: "radar.early_fraud_warning.created",
    });
    expect(warning).toEqual({
      amount: null,
      currency: null,
      eventId: "evt_05",
      eventType: "radar.early_fraud_warning.created",
      kind: "dispute",
      occurredAt: 1_796_119_300_000,
      paymentIntentId: "pi_01",
      status: null,
    });
  });

  it("reduces any other event type to its envelope", () => {
    expect(parseStripeEvent({ created: 1_796_119_400, data: { object: {} }, id: "evt_06", type: "customer.created" })).toEqual({
      eventId: "evt_06",
      eventType: "customer.created",
      kind: "other",
      occurredAt: 1_796_119_400_000,
    });
  });

  it("throws on a missing id or a checkout session without a payment_intent", () => {
    expect(() => parseStripeEvent({ created: 1, data: { object: {} }, type: "x" })).toThrow();
    expect(() =>
      parseStripeEvent({ created: 1, data: { object: { amount_total: 100 } }, id: "evt_07", type: "checkout.session.completed" }),
    ).toThrow();
  });
});
```

#### packages/stripe/src/server/reduceFoundingMember.ts

```ts
import type { FoundingMemberStatus } from "../collections/constants";
import type { FoundingEffect, FoundingMemberState, FoundingNotification, StripeEvent } from "./types";

import { FOUNDING_MEMBER_STATUSES } from "../collections/constants";

/** The reducer's verdict: the row to write (`null` = leave the table alone) and the effects to run after it. */
export interface FoundingMemberReduction {
  member: FoundingMemberState | null;
  effects: FoundingEffect[];
}

const NO_CHANGE: FoundingMemberReduction = { effects: [], member: null };

/**
 * What one dispute-family event does: the status it moves the member to (if
 * any), what to notify, and whether the listing goes with it.
 *
 * @param event - The parsed dispute-family event.
 * @returns The outcome, or `null` when the event changes nothing (e.g. a
 * `charge.dispute.closed` whose status isn't `"won"`/`"lost"`).
 */
function classifyDispute(event: Extract<StripeEvent, { kind: "dispute" }>):
  | { deleteListing: boolean; notification: FoundingNotification["type"]; target: FoundingMemberStatus | null }
  | null {
  if (event.eventType === "radar.early_fraud_warning.created") {
    return { deleteListing: false, notification: "disputeWarning", target: null };
  }
  if (event.eventType === "charge.dispute.created") {
    return { deleteListing: false, notification: "dispute", target: FOUNDING_MEMBER_STATUSES.disputed };
  }
  if (event.status === "won") {
    return { deleteListing: false, notification: "disputeReversed", target: FOUNDING_MEMBER_STATUSES.active };
  }
  if (event.status === "lost") {
    return { deleteListing: true, notification: "refund", target: FOUNDING_MEMBER_STATUSES.refunded };
  }
  return null;
}

/**
 * Applies one verified Stripe event to a founding member. Pure: the caller
 * reads the current row and the seat count, writes `member` when it isn't
 * `null`, and runs `effects` afterwards.
 *
 * - `checkout.session.completed` creates the member: `active`, or `overCap`
 *   with a refund effect when `seatsTaken >= seatCap`. `email`/`customerId`
 *   are stored straight off the event — there is no email fetch, unlike
 *   Paddle. When a refund/dispute for the PaymentIntent arrived first, it
 *   only fills in `customerId`/`email`/`purchasedAt` and keeps the newer
 *   status.
 * - A full `charge.refunded`, a `charge.dispute.created` and a
 *   `charge.dispute.closed`/`radar.early_fraud_warning.created` move the
 *   status (`classifyDispute` decides the latter two) only when the event is
 *   newer than `lastEventAt`, and only a real status change produces
 *   effects, so duplicates and out-of-order deliveries do nothing. An
 *   `overCap` member's own refund keeps the `overCap` status.
 *
 * @param props.member - The current row for the event's PaymentIntent, or `null`.
 * @param props.event - The verified event.
 * @param props.seatsTaken - Members currently holding a seat, excluding this PaymentIntent.
 * @param props.seatCap - The founding seat cap.
 * @returns The row to write and the effects to schedule.
 */
export function reduceFoundingMember(props: {
  member: FoundingMemberState | null;
  event: StripeEvent;
  seatsTaken: number;
  seatCap: number;
}): FoundingMemberReduction {
  const { event, member } = props;

  if (event.kind === "checkoutCompleted") {
    const sale: FoundingEffect = {
      notification: { amount: event.amount, currency: event.currency, paymentIntentId: event.paymentIntentId, type: "sale" },
      type: "notify",
    };

    if (member?.purchasedAt != null) {
      return NO_CHANGE;
    }
    if (member && member.lastEventAt >= event.occurredAt) {
      return {
        effects: [sale],
        member: {
          ...member,
          customerId: event.customerId ?? member.customerId,
          email: member.email ?? event.email,
          purchasedAt: event.occurredAt,
        },
      };
    }

    const overCap = props.seatsTaken >= props.seatCap;
    return {
      effects: [sale, ...(overCap ? [{ transactionId: event.paymentIntentId, type: "refund" } as const] : [])],
      member: {
        customerId: event.customerId,
        email: event.email,
        lastEventAt: event.occurredAt,
        purchasedAt: event.occurredAt,
        status: overCap ? FOUNDING_MEMBER_STATUSES.overCap : FOUNDING_MEMBER_STATUSES.active,
        transactionId: event.paymentIntentId,
      },
    };
  }

  if (event.kind === "refund") {
    if (member && member.lastEventAt >= event.occurredAt) {
      return NO_CHANGE;
    }
    const notify: FoundingEffect = {
      notification: {
        amount: event.amount,
        currency: event.currency,
        paymentIntentId: event.paymentIntentId,
        type: event.full ? "refund" : "partialRefund",
      },
      type: "notify",
    };
    if (!event.full) {
      return member ? { effects: [notify], member: { ...member, lastEventAt: event.occurredAt } } : NO_CHANGE;
    }

    const deleteListing: FoundingEffect = { transactionId: event.paymentIntentId, type: "deleteListing" };
    if (!member) {
      return {
        effects: [notify, deleteListing],
        member: {
          customerId: null,
          email: null,
          lastEventAt: event.occurredAt,
          purchasedAt: null,
          status: FOUNDING_MEMBER_STATUSES.refunded,
          transactionId: event.paymentIntentId,
        },
      };
    }
    const alreadySettled = member.status === FOUNDING_MEMBER_STATUSES.refunded || member.status === FOUNDING_MEMBER_STATUSES.overCap;
    if (alreadySettled) {
      return { effects: [], member: { ...member, lastEventAt: event.occurredAt } };
    }
    return { effects: [notify, deleteListing], member: { ...member, lastEventAt: event.occurredAt, status: FOUNDING_MEMBER_STATUSES.refunded } };
  }

  if (event.kind !== "dispute") {
    return NO_CHANGE;
  }
  const outcome = classifyDispute(event);
  if (!outcome || (member && member.lastEventAt >= event.occurredAt)) {
    return NO_CHANGE;
  }

  const notify: FoundingEffect = {
    notification: { amount: event.amount, currency: event.currency, paymentIntentId: event.paymentIntentId, type: outcome.notification },
    type: "notify",
  };
  const deleteListing: FoundingEffect[] = outcome.deleteListing ? [{ transactionId: event.paymentIntentId, type: "deleteListing" }] : [];

  if (!outcome.target) {
    return member ? { effects: [notify], member: { ...member, lastEventAt: event.occurredAt } } : NO_CHANGE;
  }
  if (!member) {
    return {
      effects: [notify, ...deleteListing],
      member: {
        customerId: null,
        email: null,
        lastEventAt: event.occurredAt,
        purchasedAt: null,
        status: outcome.target,
        transactionId: event.paymentIntentId,
      },
    };
  }
  const isReversalOfNonDispute = event.eventType === "charge.dispute.closed" && event.status === "won" && member.status !== FOUNDING_MEMBER_STATUSES.disputed;
  if (member.status === outcome.target || isReversalOfNonDispute) {
    return { effects: [], member: { ...member, lastEventAt: event.occurredAt } };
  }
  return { effects: [notify, ...deleteListing], member: { ...member, lastEventAt: event.occurredAt, status: outcome.target } };
}
```

#### packages/stripe/src/server/reduceFoundingMember.test.ts

```ts
import { describe, expect, it } from "vitest";

import type { FoundingMemberState, StripeDisputeEvent, StripeCheckoutCompletedEvent, StripeRefundEvent } from "./types";

import { reduceFoundingMember } from "./reduceFoundingMember";

const T0 = Date.parse("2026-12-01T10:00:00Z");

function completed(overrides: Partial<StripeCheckoutCompletedEvent> = {}): StripeCheckoutCompletedEvent {
  return {
    amount: 79_500,
    checkoutData: {},
    currency: "usd",
    customerId: "cus_01",
    email: "buyer@example.com",
    eventId: "evt_completed",
    eventType: "checkout.session.completed",
    kind: "checkoutCompleted",
    occurredAt: T0,
    paymentIntentId: "pi_01",
    ...overrides,
  };
}

function refund(overrides: Partial<StripeRefundEvent> = {}): StripeRefundEvent {
  return {
    amount: 79_500,
    currency: "usd",
    eventId: "evt_refund",
    eventType: "charge.refunded",
    full: true,
    kind: "refund",
    occurredAt: T0 + 60_000,
    paymentIntentId: "pi_01",
    ...overrides,
  };
}

function dispute(overrides: Partial<StripeDisputeEvent> = {}): StripeDisputeEvent {
  return {
    amount: 79_500,
    currency: "usd",
    eventId: "evt_dispute",
    eventType: "charge.dispute.created",
    kind: "dispute",
    occurredAt: T0 + 60_000,
    paymentIntentId: "pi_01",
    status: null,
    ...overrides,
  };
}

const activeMember: FoundingMemberState = {
  customerId: "cus_01",
  email: "buyer@example.com",
  lastEventAt: T0,
  purchasedAt: T0,
  status: "active",
  transactionId: "pi_01",
};

describe("reduceFoundingMember — checkout.session.completed", () => {
  it("records an active member and notifies the sale, with no email fetch effect", () => {
    expect(reduceFoundingMember({ event: completed(), member: null, seatCap: 3, seatsTaken: 2 })).toEqual({
      effects: [{ notification: { amount: 79_500, currency: "usd", paymentIntentId: "pi_01", type: "sale" }, type: "notify" }],
      member: { customerId: "cus_01", email: "buyer@example.com", lastEventAt: T0, purchasedAt: T0, status: "active", transactionId: "pi_01" },
    });
  });

  it("marks a sale at the cap overCap and schedules its refund", () => {
    const result = reduceFoundingMember({ event: completed(), member: null, seatCap: 3, seatsTaken: 3 });
    expect(result.member?.status).toBe("overCap");
    expect(result.effects).toContainEqual({ transactionId: "pi_01", type: "refund" });
  });

  it("does nothing for a member already purchased (a re-sent completion)", () => {
    expect(reduceFoundingMember({ event: completed(), member: activeMember, seatCap: 3, seatsTaken: 1 })).toEqual({ effects: [], member: null });
  });

  it("fills in a member created by an earlier-arriving refund, keeping its refunded status", () => {
    const refundedFirst: FoundingMemberState = { customerId: null, email: null, lastEventAt: T0 + 60_000, purchasedAt: null, status: "refunded", transactionId: "pi_01" };
    const result = reduceFoundingMember({ event: completed(), member: refundedFirst, seatCap: 3, seatsTaken: 3 });
    expect(result.member).toEqual({
      customerId: "cus_01",
      email: "buyer@example.com",
      lastEventAt: T0 + 60_000,
      purchasedAt: T0,
      status: "refunded",
      transactionId: "pi_01",
    });
  });
});

describe("reduceFoundingMember — refunds", () => {
  it("a full refund refunds the member, deletes the listing and notifies", () => {
    expect(reduceFoundingMember({ event: refund(), member: activeMember, seatCap: 3, seatsTaken: 1 })).toEqual({
      effects: [
        { notification: { amount: 79_500, currency: "usd", paymentIntentId: "pi_01", type: "refund" }, type: "notify" },
        { transactionId: "pi_01", type: "deleteListing" },
      ],
      member: { ...activeMember, lastEventAt: T0 + 60_000, status: "refunded" },
    });
  });

  it("a partial refund only notifies, keeping the status", () => {
    const result = reduceFoundingMember({ event: refund({ amount: 20_000, full: false }), member: activeMember, seatCap: 3, seatsTaken: 1 });
    expect(result.member?.status).toBe("active");
    expect(result.effects).toEqual([{ notification: { amount: 20_000, currency: "usd", paymentIntentId: "pi_01", type: "partialRefund" }, type: "notify" }]);
  });

  it("the auto refund of an overCap sale keeps overCap and notifies nothing", () => {
    const overCap: FoundingMemberState = { ...activeMember, status: "overCap" };
    expect(reduceFoundingMember({ event: refund(), member: overCap, seatCap: 3, seatsTaken: 3 })).toEqual({
      effects: [],
      member: { ...overCap, lastEventAt: T0 + 60_000 },
    });
  });

  it("a refund that arrives before its checkout creates the member without purchasedAt", () => {
    expect(reduceFoundingMember({ event: refund(), member: null, seatCap: 3, seatsTaken: 0 }).member).toEqual({
      customerId: null,
      email: null,
      lastEventAt: T0 + 60_000,
      purchasedAt: null,
      status: "refunded",
      transactionId: "pi_01",
    });
  });

  it("an event older than the member's last event changes nothing (out of order)", () => {
    const refunded: FoundingMemberState = { ...activeMember, lastEventAt: T0 + 300_000, status: "refunded" };
    expect(reduceFoundingMember({ event: refund(), member: refunded, seatCap: 3, seatsTaken: 1 })).toEqual({ effects: [], member: null });
  });
});

describe("reduceFoundingMember — disputes", () => {
  it("a chargeback disputes the member without deleting the listing; its reversal restores active", () => {
    const disputed = reduceFoundingMember({ event: dispute(), member: activeMember, seatCap: 3, seatsTaken: 1 });
    expect(disputed.member?.status).toBe("disputed");
    expect(disputed.effects.map((effect) => effect.type)).toEqual(["notify"]);

    const reversed = reduceFoundingMember({
      event: dispute({ eventId: "evt_reverse", eventType: "charge.dispute.closed", occurredAt: T0 + 120_000, status: "won" }),
      member: disputed.member,
      seatCap: 3,
      seatsTaken: 1,
    });
    expect(reversed.member?.status).toBe("active");
    expect(reversed.effects).toEqual([{ notification: { amount: 79_500, currency: "usd", paymentIntentId: "pi_01", type: "disputeReversed" }, type: "notify" }]);
  });

  it("a lost dispute refunds the member and deletes the listing", () => {
    const disputed = reduceFoundingMember({ event: dispute(), member: activeMember, seatCap: 3, seatsTaken: 1 }).member;
    const lost = reduceFoundingMember({
      event: dispute({ eventId: "evt_lost", eventType: "charge.dispute.closed", occurredAt: T0 + 120_000, status: "lost" }),
      member: disputed,
      seatCap: 3,
      seatsTaken: 1,
    });
    expect(lost.member?.status).toBe("refunded");
    expect(lost.effects).toContainEqual({ transactionId: "pi_01", type: "deleteListing" });
  });

  it("a radar early fraud warning only notifies", () => {
    const result = reduceFoundingMember({
      event: dispute({ eventId: "evt_warn", eventType: "radar.early_fraud_warning.created" }),
      member: activeMember,
      seatCap: 3,
      seatsTaken: 1,
    });
    expect(result.member?.status).toBe("active");
    expect(result.effects.map((effect) => effect.type)).toEqual(["notify"]);
  });

  it("a charge.dispute.closed whose status isn't won or lost changes nothing", () => {
    expect(
      reduceFoundingMember({ event: dispute({ eventType: "charge.dispute.closed", status: "warning_closed" }), member: activeMember, seatCap: 3, seatsTaken: 1 }),
    ).toEqual({ effects: [], member: null });
  });

  it("a reversal (won) on a member that isn't disputed changes no status", () => {
    const result = reduceFoundingMember({
      event: dispute({ eventType: "charge.dispute.closed", status: "won" }),
      member: activeMember,
      seatCap: 3,
      seatsTaken: 1,
    });
    expect(result).toEqual({ effects: [], member: { ...activeMember, lastEventAt: T0 + 60_000 } });
  });
});
```

#### packages/stripe/src/server/createStripeApiClient.ts

```ts
import * as z from "zod";

/** Stripe's single REST API base URL — one host for both test and live keys, unlike Paddle's sandbox/production split. */
export const STRIPE_API_BASE_URL = "https://api.stripe.com/v1";

const refundResponseSchema = z.object({ id: z.string(), status: z.string() });
const chargeResponseSchema = z.object({ payment_intent: z.string() });
const errorResponseSchema = z.object({ error: z.object({ message: z.string() }) });

/** The server-side Stripe calls founding fulfillment makes outside the `@convex-dev/stripe` component. */
export interface StripeApiClient {
  /** `GET /charges/{id}` → the charge's PaymentIntent id — `radar.early_fraud_warning.created`'s only identifier is the charge. */
  getChargePaymentIntentId: (chargeId: string) => Promise<string>;
  /** `POST /refunds` → a full refund of the PaymentIntent, keyed by `Idempotency-Key` (needs `refunds.write` or the full secret key). */
  refundPaymentIntent: (props: { idempotencyKey: string; metadata?: Record<string, string>; paymentIntentId: string }) => Promise<{ refundId: string; status: string }>;
}

/**
 * Builds a minimal Stripe REST client over `fetch`, so it runs in Convex's
 * default runtime without the Node SDK. Stripe's API takes
 * `application/x-www-form-urlencoded` bodies, not JSON.
 *
 * @param props.secretKey - A Stripe secret key (`sk_test_…`/`sk_live_…`).
 * @param props.fetch - Injected for tests; defaults to the global `fetch`.
 * @returns The client.
 * @throws From each method: `Stripe API <status> <message>` on a non-2xx response.
 */
export function createStripeApiClient(props: { fetch?: typeof fetch; secretKey: string }): StripeApiClient {
  const doFetch = props.fetch ?? fetch;

  async function request(method: string, path: string, body?: URLSearchParams, headers?: Record<string, string>): Promise<unknown> {
    const response = await doFetch(`${STRIPE_API_BASE_URL}${path}`, {
      body,
      headers: { Authorization: `Bearer ${props.secretKey}`, ...headers },
      method,
    });
    const text = await response.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!response.ok) {
      const parsed = errorResponseSchema.safeParse(json);
      throw new Error(`Stripe API ${response.status} ${parsed.success ? parsed.data.error.message : "non-JSON error response"}`);
    }
    if (json === null) {
      throw new Error(`Stripe API ${response.status} returned a non-JSON body`);
    }
    return json;
  }

  return {
    getChargePaymentIntentId: async (chargeId) => chargeResponseSchema.parse(await request("GET", `/charges/${encodeURIComponent(chargeId)}`)).payment_intent,
    refundPaymentIntent: async ({ idempotencyKey, metadata, paymentIntentId }) => {
      const body = new URLSearchParams({ payment_intent: paymentIntentId });
      for (const [key, value] of Object.entries(metadata ?? {})) {
        body.set(`metadata[${key}]`, value);
      }
      const { id, status } = refundResponseSchema.parse(await request("POST", "/refunds", body, { "Idempotency-Key": idempotencyKey }));
      return { refundId: id, status };
    },
  };
}
```

#### packages/stripe/src/server/createStripeApiClient.test.ts

```ts
import { describe, expect, it, vi } from "vitest";

import { createStripeApiClient } from "./createStripeApiClient";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" }, status });
}

describe("createStripeApiClient", () => {
  it("posts a form-encoded refund with the payment intent, metadata and Idempotency-Key header", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { id: "re_01", status: "succeeded" }));
    const client = createStripeApiClient({ fetch: fetchMock, secretKey: "sk_test_key" });

    await expect(
      client.refundPaymentIntent({ idempotencyKey: "pi_01", metadata: { note: "Founding member seats sold out" }, paymentIntentId: "pi_01" }),
    ).resolves.toEqual({ refundId: "re_01", status: "succeeded" });

    expect(fetchMock).toHaveBeenCalledWith("https://api.stripe.com/v1/refunds", {
      body: new URLSearchParams({ "metadata[note]": "Founding member seats sold out", payment_intent: "pi_01" }),
      headers: { Authorization: "Bearer sk_test_key", "Idempotency-Key": "pi_01" },
      method: "POST",
    });
  });

  it("reads a charge's payment intent id from the sandbox-free API", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { id: "ch_01", payment_intent: "pi_02" }));
    const client = createStripeApiClient({ fetch: fetchMock, secretKey: "sk_live_key" });

    await expect(client.getChargePaymentIntentId("ch_01")).resolves.toBe("pi_02");
    expect(fetchMock).toHaveBeenCalledWith("https://api.stripe.com/v1/charges/ch_01", {
      body: undefined,
      headers: { Authorization: "Bearer sk_live_key" },
      method: "GET",
    });
  });

  it("throws with Stripe's error message on a non-2xx response", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(402, { error: { message: "Your card was declined." } }));
    const client = createStripeApiClient({ fetch: fetchMock, secretKey: "sk_test_key" });

    await expect(client.refundPaymentIntent({ idempotencyKey: "pi_01", paymentIntentId: "pi_01" })).rejects.toThrow("Stripe API 402 Your card was declined.");
  });

  it("keeps the HTTP status when an error response isn't JSON", async () => {
    const fetchMock = vi.fn(async () => new Response("<html>Bad Gateway</html>", { headers: { "Content-Type": "text/html" }, status: 502 }));
    const client = createStripeApiClient({ fetch: fetchMock, secretKey: "sk_test_key" });

    await expect(client.getChargePaymentIntentId("ch_01")).rejects.toThrow("Stripe API 502 non-JSON error response");
  });
});
```

#### packages/stripe/src/server/index.ts

```ts
export * from "./createStripeApiClient";
export * from "./parseStripeEvent";
export * from "./reduceFoundingMember";
export * from "./types";
```

**Done when:** an implementation that keeps Paddle's `foundingProductId`/`productIds` filter on `reduceFoundingMember` (there is no `productIds` field on any `StripeEvent` — Stripe Checkout Sessions carry one price, not a cart) fails to compile, since `StripeCheckoutCompletedEvent` has no such field; separately, an implementation that schedules a `fetchEmail`-style effect for an active sale fails `reduceFoundingMember.test.ts`'s "records an active member and notifies the sale, with no email fetch effect" assertion (`effects` would contain a second item).
**Verify:** `pnpm --filter @vexcms/stripe test` — reducer tests green; `createStripeApiClient.test.ts`'s first case proves the refund call is `POST /refunds`, form-encoded, with an `Idempotency-Key` header, not `POST /v1/refunds` with a JSON body (a JSON-body implementation fails that exact `toHaveBeenCalledWith`, since the second argument wouldn't be a `URLSearchParams`).

### Step 4 — Convex wiring: component, webhook handlers, ingest [agent]

Why: the pipeline end: component registration, custom event handlers, exactly-once ingest.

- [ ] `apps/www/convex/convex.config.ts` — `app.use(stripe)`
- [ ] `apps/www/convex/http.ts` — `registerRoutes` with custom handlers (`checkout.session.completed`, `charge.refunded`, `charge.dispute.*`, `radar.early_fraud_warning.created`); Paddle route + IP allowlist wiring removed, `founding/webhookSource.ts` deleted
- [ ] `apps/www/convex/founding/ingest.ts` — `applyStripeEvent` (keeps its own `eventId` ledger: the component's claim table doesn't cover a crash mid-handler) and the over-cap `refundOverCap` action, colocated
- [ ] `apps/www/convex/founding/env.ts` — Stripe env (`STRIPE_SECRET_KEY`, `STRIPE_FOUNDING_PRICE_ID`, `FOUNDING_SEAT_CAP`)
- [ ] `apps/www/convex/founding/checkout.ts` — `createCheckoutSession` action: auth gate + seat-cap pre-check + hosted Checkout, added beside the untouched `availability`/`offerStatus`/`claimTransaction`

#### apps/www/convex/convex.config.ts

**1 — register the component.**

```ts
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js"
import stripe from "@convex-dev/stripe/convex.config.js"
import { defineApp } from "convex/server"

const app = defineApp()
app.use(rateLimiter)
app.use(stripe)

export default app
```

#### apps/www/convex/founding/webhookSource.ts

- [ ] Delete the file — the component verifies the webhook's signature; `isPaddleWebhookSource`'s IP allowlist has no Stripe equivalent to port.

#### apps/www/convex/founding/env.ts

**1 — `FoundingEnv`.**

```ts
/** The founding checkout's Convex env, each value `null` when unset or invalid. */
export interface FoundingEnv {
  priceId: null | string
  secretKey: null | string
  seatCap: null | number
}
```

**2 — `readFoundingEnv`.**

```ts
/**
 * Reads the founding checkout's Convex env vars: `STRIPE_SECRET_KEY`,
 * `STRIPE_FOUNDING_PRICE_ID` and `FOUNDING_SEAT_CAP` (a positive integer).
 * Stripe has one API host for both test and live keys, so unlike Paddle's
 * `PADDLE_ENV` there is no mode to read here — `notify.ts` derives
 * `"test" | "live"` from `secretKey`'s own prefix where it's needed.
 *
 * @returns Every value, `null` where it is missing or malformed.
 */
export function readFoundingEnv(): FoundingEnv {
  const seatCap = Number(process.env.FOUNDING_SEAT_CAP)
  return {
    priceId: envValue("STRIPE_FOUNDING_PRICE_ID"),
    secretKey: envValue("STRIPE_SECRET_KEY"),
    seatCap: Number.isInteger(seatCap) && seatCap > 0 ? seatCap : null,
  }
}

/** An env var's value, or `null` when it is unset or empty. */
function envValue(name: string): null | string {
  const value = process.env[name]
  return value === undefined || value === "" ? null : value
}
```

#### apps/www/convex/http.ts

**1 — imports.** Drop `handlePaddleWebhook` and `isPaddleWebhookSource`.

```ts
import { registerRoutes } from "@convex-dev/stripe"
import { createStripeApiClient, parseStripeEvent } from "@vexcms/stripe/server"
import { httpRouter } from "convex/server"

import { TELEMETRY_MAX_BODY_BYTES, TELEMETRY_RUNTIME_EVENTS, TELEMETRY_SCHEMA_VERSION } from "~/db/constants"

import { components, internal } from "./_generated/api"
import { httpAction } from "./_generated/server"
import { createAuth } from "./auth"
import { limitAuthRequest } from "./auth/rateLimits"
import { readFoundingEnv } from "./founding/env"
import { limitTelemetryRequest } from "./telemetry/rateLimits"
```

**2 — replace the Paddle webhook handler and route.** Delete `const paddleWebhookHandler = httpAction(...)` through its `http.route({ ..., path: "/paddle/webhook" })` call; put this in its place (the component registers `/stripe/webhook` itself):

```ts
registerRoutes(http, components.stripe, {
  events: {
    "charge.dispute.closed": async (ctx, event) => {
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, { event: parseStripeEvent(event) })
    },
    "charge.dispute.created": async (ctx, event) => {
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, { event: parseStripeEvent(event) })
    },
    "charge.refunded": async (ctx, event) => {
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, { event: parseStripeEvent(event) })
    },
    "checkout.session.completed": async (ctx, event) => {
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, { event: parseStripeEvent(event) })
    },
    "radar.early_fraud_warning.created": async (ctx, event) => {
      const env = readFoundingEnv()
      if (!env.secretKey) {
        console.error("stripe webhook: STRIPE_SECRET_KEY is not set; dropping an early fraud warning")
        return
      }
      // The radar event's own payload carries only `charge`, never `payment_intent`
      // (Stripe never auto-populates expandable fields on a webhook payload) — resolve
      // it once, then hand `parseStripeEvent` an event enriched with it.
      const paymentIntentId = await createStripeApiClient({ secretKey: env.secretKey }).getChargePaymentIntentId(event.data.object.charge)
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, {
        event: parseStripeEvent({ ...event, data: { ...event.data, object: { ...event.data.object, payment_intent: paymentIntentId } } }),
      })
    },
  },
  webhookPath: "/stripe/webhook",
})
```

#### apps/www/convex/founding/ingest.ts

**1 — imports.**

```ts
import type { FoundingMemberState, StripeEvent } from "@vexcms/stripe/server"

import { FOUNDING_MEMBER_STATUSES, readFoundingCheckoutData, TABLE_SLUG_FOUNDING_MEMBERS, TABLE_SLUG_STRIPE_EVENTS } from "@vexcms/stripe/collections"
import { createStripeApiClient, reduceFoundingMember } from "@vexcms/stripe/server"
import { v } from "convex/values"

import { create, find, update } from "~/vex/api"

import { internal } from "../_generated/api"
import { internalAction } from "../_generated/server"
import { vexInternalMutation } from "../vex"
import { readFoundingEnv } from "./env"
import { deleteListings, saveMemberDetails } from "./listing"
import { findMember } from "./lookup"
import { resolveBuyer } from "./members"
import { countSeatsTaken } from "./seats"

const nullableNumber = v.union(v.number(), v.null())
const nullableString = v.union(v.string(), v.null())

/**
 * Convex validator for `@vexcms/stripe/server`'s `StripeEvent`. Lives here,
 * not `founding/validators.ts`, until Step 6 updates that file's Paddle-era
 * `foundingNotificationValidator` to match — this event shape and that
 * notification shape are unrelated validators.
 */
const stripeEventValidator = v.union(
  v.object({
    amount: v.number(),
    checkoutData: v.record(v.string(), v.string()),
    currency: nullableString,
    customerId: nullableString,
    email: nullableString,
    eventId: v.string(),
    eventType: v.literal("checkout.session.completed"),
    kind: v.literal("checkoutCompleted"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
  }),
  v.object({
    amount: nullableNumber,
    currency: nullableString,
    eventId: v.string(),
    eventType: v.literal("charge.refunded"),
    full: v.boolean(),
    kind: v.literal("refund"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
  }),
  v.object({
    amount: nullableNumber,
    currency: nullableString,
    eventId: v.string(),
    eventType: v.union(v.literal("charge.dispute.created"), v.literal("charge.dispute.closed"), v.literal("radar.early_fraud_warning.created")),
    kind: v.literal("dispute"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
    status: nullableString,
  }),
  v.object({ eventId: v.string(), eventType: v.string(), kind: v.literal("other"), occurredAt: v.number() }),
)

/** Delay before each retry of a failed Stripe refund: 1 min, 10 min, 1 h, 6 h. */
const RETRY_DELAYS_MS = [60_000, 600_000, 3_600_000, 21_600_000] as const
```

**2 — `applyStripeEvent` (replaces `applyPaddleEvent`).**

```ts
/**
 * Applies one verified Stripe webhook event, exactly once per `eventId`: the
 * ledger row is written in this same transaction, so a retried or replayed
 * delivery is a no-op (the component's own claim table covers signature-verified
 * delivery only, not a crash mid-handler). Founding-member changes come from
 * `reduceFoundingMember`; a completed checkout that leaves the member active
 * also stores the GitHub username and listing name the buyer gave before
 * paying (the session's `metadata`, re-validated) and links the row to its
 * buyer (`metadata.userId`, stamped by `checkout.ts`'s `createCheckoutSession`
 * with the authenticated buyer's own id — never relinking an
 * already-linked row). Its effects (NOTIFY, the over-cap refund) are
 * scheduled, so the webhook answers fast. Throws — so the component
 * redelivers the event — when a completed checkout arrives before
 * `FOUNDING_SEAT_CAP` is configured.
 */
export const applyStripeEvent = vexInternalMutation({
  args: { event: stripeEventValidator },
  returns: v.null(),
  handler: async (ctx, args) => {
    const event: StripeEvent = args.event
    const [seen] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_STRIPE_EVENTS,
      ctx,
      limit: 1,
      withIndex: { name: "by_eventId", range: (q) => q.eq("eventId", event.eventId) },
    })
    if (seen) {
      return null
    }
    await create({
      access: { bypass: true },
      collection: TABLE_SLUG_STRIPE_EVENTS,
      ctx,
      data: { eventId: event.eventId, eventType: event.eventType, occurredAt: event.occurredAt },
    })
    if (event.kind === "other") {
      return null
    }

    const env = readFoundingEnv()
    if (event.kind === "checkoutCompleted" && env.seatCap === null) {
      throw new Error("Founding checkout is not configured: FOUNDING_SEAT_CAP is required")
    }

    const row = await findMember({ ctx, transactionId: event.paymentIntentId })
    const member: FoundingMemberState | null = row
      ? {
          customerId: row.customerId ?? null,
          email: row.email ?? null,
          lastEventAt: row.lastEventAt,
          purchasedAt: row.purchasedAt ?? null,
          status: row.status,
          transactionId: row.transactionId,
        }
      : null

    const reduction = reduceFoundingMember({
      event,
      member,
      seatCap: env.seatCap ?? 0,
      seatsTaken: await countSeatsTaken({ ctx, excludeTransactionId: event.paymentIntentId }),
    })

    const checkoutData = event.kind === "checkoutCompleted" ? readFoundingCheckoutData(event.checkoutData) : null
    const buyer = checkoutData && !row?.userId ? await resolveBuyer({ ctx, userId: checkoutData.userId }) : null

    if (reduction.member) {
      const data = {
        lastEventAt: reduction.member.lastEventAt,
        status: reduction.member.status,
        transactionId: reduction.member.transactionId,
        ...(reduction.member.customerId === null ? {} : { customerId: reduction.member.customerId }),
        ...(reduction.member.email === null ? {} : { email: reduction.member.email }),
        ...(reduction.member.purchasedAt === null ? {} : { purchasedAt: reduction.member.purchasedAt }),
        ...(buyer ? { userId: buyer.userId } : {}),
      }
      if (row) {
        await update({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx, data, id: row._id })
      } else {
        await create({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx, data })
      }
    }
    if (event.kind === "checkoutCompleted" && reduction.member?.status === FOUNDING_MEMBER_STATUSES.active && checkoutData) {
      await saveMemberDetails({
        ctx,
        details: { ...checkoutData, githubUsername: buyer?.githubUsername ?? checkoutData.githubUsername },
        transactionId: event.paymentIntentId,
      })
    }

    for (const effect of reduction.effects) {
      switch (effect.type) {
        case "notify":
          // `notify.ts`/`validators.ts` (Step 6) still take Paddle's `{ transactionId, amount: string | null }`
          // shape — bridged here until that step renames them to `FoundingNotification` directly.
          await ctx.scheduler.runAfter(0, internal.founding.notify.notifyFoundingEvent, {
            amount: effect.notification.amount === null ? null : String(effect.notification.amount),
            currency: effect.notification.currency,
            transactionId: effect.notification.paymentIntentId,
            type: effect.notification.type,
          })
          break
        case "refund":
          await ctx.scheduler.runAfter(0, internal.founding.ingest.refundOverCap, { paymentIntentId: effect.transactionId })
          break
        case "deleteListing":
          await deleteListings({ ctx, transactionId: effect.transactionId })
          break
      }
    }
    return null
  },
})
```

**3 — `refundOverCap` (new, colocated — replaces `setMemberEmail`, which no longer exists).**

```ts
/**
 * Refunds a sale that came in after the seat cap was reached
 * (`POST /refunds`, idempotent on the PaymentIntent id — every retry of the
 * same sale reuses it as the `Idempotency-Key`, so a crash between Stripe
 * accepting the refund and this action returning never double-refunds). A
 * failed call is retried on {@link RETRY_DELAYS_MS}; after the last attempt
 * NOTIFY receives `overCapRefundFailed`, and the refund is done by hand.
 */
export const refundOverCap = internalAction({
  args: { attempt: v.optional(v.number()), paymentIntentId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const attempt = args.attempt ?? 0
    const env = readFoundingEnv()
    if (!env.secretKey) {
      throw new Error("STRIPE_SECRET_KEY must be set for the founding checkout")
    }
    try {
      await createStripeApiClient({ secretKey: env.secretKey }).refundPaymentIntent({
        idempotencyKey: args.paymentIntentId,
        metadata: { note: "Founding member seats sold out" },
        paymentIntentId: args.paymentIntentId,
      })
    } catch (error) {
      const delay = RETRY_DELAYS_MS[attempt]
      const message = error instanceof Error ? error.message : String(error)
      if (delay !== undefined) {
        console.error(`founding over-cap refund failed for ${args.paymentIntentId} (attempt ${attempt + 1}), retrying in ${delay / 1000}s: ${message}`)
        await ctx.scheduler.runAfter(delay, internal.founding.ingest.refundOverCap, { ...args, attempt: attempt + 1 })
        return null
      }
      console.error(`founding over-cap refund failed for ${args.paymentIntentId} after ${attempt + 1} attempts: ${message}`)
      await ctx.scheduler.runAfter(0, internal.founding.notify.notifyFoundingEvent, {
        amount: null,
        currency: null,
        transactionId: args.paymentIntentId,
        type: "overCapRefundFailed",
      })
    }
    return null
  },
})
```

#### apps/www/convex/founding/checkout.ts

**1 — imports.** Insert after the existing `@vexcms/paddle/collections` import line (left in place — `claimTransaction` below still needs it); keep every other existing import untouched.

```ts
import { FOUNDING_CHECKOUT_DATA_KEYS } from "@vexcms/stripe/collections"
import { StripeSubscriptions } from "@convex-dev/stripe"
```

And insert `components`, `action` and `internalQuery` into the existing `../_generated/api`/`../_generated/server` import lines:

```ts
import { components, internal } from "../_generated/api"
import { action, internalQuery, query } from "../_generated/server"
```

Add, once, after the imports:

```ts
const stripeClient = new StripeSubscriptions(components.stripe)
```

**2 — `availability`/`offerStatus`.** Both handlers' configuration check drops the dead `productId` field (`env` no longer has one): replace `if (!env.priceId || !env.productId || env.seatCap === null)` with `if (!env.priceId || env.seatCap === null)` in each.

**3 — add `prepareCheckout` and `createCheckoutSession`.** New exports, appended after `claimTransaction` (left untouched above them, per the Design Decisions — `03-frontend-notify.md` removes it).

```ts
/**
 * The signed-in caller's identity and the founding offer's current
 * availability, read once for `createCheckoutSession` via `ctx.runQuery`
 * (actions have no direct database access).
 *
 * @throws ConvexError when signed out or a guest, the offer isn't
 * configured on this deployment, or the seat cap has been reached.
 */
export const prepareCheckout = internalQuery({
  args: {},
  returns: v.object({ githubUsername: v.union(v.string(), v.null()), userId: v.string() }),
  handler: async (ctx) => {
    const buyer = await requireBuyer({ ctx })
    const env = readFoundingEnv()
    if (!env.priceId || env.seatCap === null) {
      throw new ConvexError("The founding offer isn't open right now")
    }
    const seatsTaken = await countSeatsTaken({ ctx })
    if (seatsTaken >= env.seatCap) {
      throw new ConvexError("Founding seats are sold out")
    }
    return { githubUsername: buyer.githubUsername, userId: buyer.userId }
  },
})

/**
 * Opens a hosted Stripe Checkout session for the founding offer: gates on
 * sign-in and a seat-cap pre-check (`prepareCheckout`), links or creates
 * the buyer's Stripe customer, and returns the session URL to redirect to.
 * `customData` carries the GitHub username and listing name the buyer typed
 * (built client-side with `@vexcms/stripe/collections`'s
 * `buildFoundingCheckoutData`); its `userId` entry is always overwritten
 * with the server-authenticated buyer's own id, so a forged value can never
 * attribute the purchase to another account. `applyStripeEvent`
 * (`founding/ingest.ts`) re-validates this metadata and stores it once the
 * webhook confirms payment — the seat cap is enforced there too,
 * authoritatively; this pre-check only keeps an already-sold-out buyer from
 * reaching Stripe at all.
 *
 * @param args.customData - The checkout metadata built client-side.
 * @returns `{ url }` — the hosted Checkout page to redirect to.
 * @throws ConvexError from `prepareCheckout`, or when Stripe returns no URL.
 */
export const createCheckoutSession = action({
  args: { customData: v.record(v.string(), v.string()) },
  returns: v.object({ url: v.string() }),
  handler: async (ctx, args) => {
    const buyer = await ctx.runQuery(internal.founding.checkout.prepareCheckout, {})
    const env = readFoundingEnv()
    if (!env.secretKey || !env.priceId) {
      throw new ConvexError("The founding offer isn't open right now")
    }
    const customer = await stripeClient.getOrCreateCustomer(ctx, { userId: buyer.userId })
    const customData: Record<string, string> = { ...args.customData, [FOUNDING_CHECKOUT_DATA_KEYS.userId]: buyer.userId }
    const session = await stripeClient.createCheckoutSession(ctx, {
      cancelUrl: `${process.env.SITE_URL ?? ""}/founding`,
      customerId: customer.customerId,
      metadata: customData,
      mode: "payment",
      params: { allow_promotion_codes: false, automatic_tax: { enabled: true } },
      paymentIntentMetadata: customData,
      priceId: env.priceId,
      successUrl: `${process.env.SITE_URL ?? ""}/founding?session_id={CHECKOUT_SESSION_ID}`,
    })
    if (!session.url) {
      throw new ConvexError("Stripe didn't return a checkout URL")
    }
    return { url: session.url }
  },
})
```

#### apps/www/convex/founding/webhook.test.ts

Full rewrite — signature tests are the component's (deleted, not re-pinned); every fixture drives `applyStripeEvent` directly instead of signing an HTTP body, so the HMAC `signedPost` helper and the `./webhookSource` mock disappear.

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { USER_ROLES } from "~/db/constants"
import { createConvexTest, insertTestUser } from "~/testing/createConvexTest"
import { find, update } from "~/vex/api"

import { api, internal } from "../_generated/api"

const AMOUNT = 79_500
const T0 = Date.parse("2026-12-01T10:00:00Z")

function checkoutCompletedEvent(props: {
  amount?: number
  checkoutData?: Record<string, string>
  customerId?: null | string
  email?: null | string
  eventId: string
  occurredAt?: number
  paymentIntentId: string
}) {
  return {
    amount: props.amount ?? AMOUNT,
    checkoutData: props.checkoutData ?? {},
    currency: "usd",
    customerId: props.customerId ?? `cus_${props.paymentIntentId}`,
    email: props.email === undefined ? "buyer@example.com" : props.email,
    eventId: props.eventId,
    eventType: "checkout.session.completed" as const,
    kind: "checkoutCompleted" as const,
    occurredAt: props.occurredAt ?? T0,
    paymentIntentId: props.paymentIntentId,
  }
}

function refundEvent(props: { eventId: string; full?: boolean; occurredAt: number; paymentIntentId: string }) {
  return {
    amount: AMOUNT,
    currency: "usd",
    eventId: props.eventId,
    eventType: "charge.refunded" as const,
    full: props.full ?? true,
    kind: "refund" as const,
    occurredAt: props.occurredAt,
    paymentIntentId: props.paymentIntentId,
  }
}

function disputeEvent(props: {
  eventId: string
  eventType?: "charge.dispute.closed" | "charge.dispute.created" | "radar.early_fraud_warning.created"
  occurredAt: number
  paymentIntentId: string
  status?: null | string
}) {
  return {
    amount: AMOUNT,
    currency: "usd",
    eventId: props.eventId,
    eventType: props.eventType ?? ("charge.dispute.created" as const),
    kind: "dispute" as const,
    occurredAt: props.occurredAt,
    paymentIntentId: props.paymentIntentId,
    status: props.status ?? null,
  }
}

async function members(t: ReturnType<typeof createConvexTest>) {
  return rows(t, "foundingMembers")
}

async function rows<TCollection extends "foundingListings" | "foundingMembers" | "stripeEvents">(
  t: ReturnType<typeof createConvexTest>,
  collection: TCollection,
) {
  return t.run((ctx) => find({ access: { bypass: true }, collection, ctx }))
}

function apply(t: ReturnType<typeof createConvexTest>, event: unknown) {
  return t.mutation(internal.founding.ingest.applyStripeEvent, { event: event as never })
}

describe("applyStripeEvent", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv("STRIPE_FOUNDING_PRICE_ID", "price_founding")
    vi.stubEnv("FOUNDING_SEAT_CAP", "2")
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_runtime")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("records an active member once, however often the same event is delivered, and links it once", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    const event = checkoutCompletedEvent({ checkoutData: { userId: String(userId) }, eventId: "evt_1", paymentIntentId: "pi_1" })

    await apply(t, event)
    await apply(t, event)

    expect(await members(t)).toEqual([
      expect.objectContaining({ customerId: "cus_pi_1", email: "buyer@example.com", status: "active", transactionId: "pi_1", userId: String(userId) }),
    ])
    expect(await rows(t, "stripeEvents")).toHaveLength(1)
  })

  it("throws, without keeping the ledger row, when FOUNDING_SEAT_CAP isn't configured, so the component redelivers", async () => {
    vi.stubEnv("FOUNDING_SEAT_CAP", "")
    const t = createConvexTest()

    await expect(apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))).rejects.toThrow("Founding checkout is not configured")
    expect(await rows(t, "stripeEvents")).toHaveLength(0)
  })

  it("marks a sale over the cap overCap and refunds it through the Stripe API, keyed by the PaymentIntent id", async () => {
    vi.stubEnv("FOUNDING_SEAT_CAP", "1")
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "re_auto", status: "succeeded" }), { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))
    await apply(t, checkoutCompletedEvent({ eventId: "evt_2", paymentIntentId: "pi_2" }))
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    const overCapMember = (await members(t)).find((member) => member.transactionId === "pi_2")
    expect(overCapMember?.status).toBe("overCap")
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.stripe.com/v1/refunds",
      expect.objectContaining({
        body: new URLSearchParams({ "metadata[note]": "Founding member seats sold out", payment_intent: "pi_2" }),
        headers: expect.objectContaining({ "Idempotency-Key": "pi_2" }),
        method: "POST",
      }),
    )
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: "price_founding", status: "soldOut" })
  })

  it("the auto refund of an overCap sale keeps it overCap", async () => {
    vi.stubEnv("FOUNDING_SEAT_CAP", "1")
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))
    await apply(t, checkoutCompletedEvent({ eventId: "evt_2", paymentIntentId: "pi_2" }))

    await apply(t, refundEvent({ eventId: "evt_3", occurredAt: T0 + 60_000, paymentIntentId: "pi_2" }))

    expect((await members(t)).find((member) => member.transactionId === "pi_2")?.status).toBe("overCap")
  })

  it("opens, reverses and loses a dispute: created disputes without removing the listing; won restores active; lost refunds and removes it", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ checkoutData: { listingName: "Ada" }, eventId: "evt_1", paymentIntentId: "pi_1" }))

    await apply(t, disputeEvent({ eventId: "evt_2", eventType: "charge.dispute.created", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))
    expect((await members(t))[0]?.status).toBe("disputed")
    expect(await rows(t, "foundingListings")).toHaveLength(1)

    await apply(t, disputeEvent({ eventId: "evt_3", eventType: "charge.dispute.closed", occurredAt: T0 + 120_000, paymentIntentId: "pi_1", status: "won" }))
    expect((await members(t))[0]?.status).toBe("active")

    await apply(t, disputeEvent({ eventId: "evt_4", eventType: "charge.dispute.closed", occurredAt: T0 + 180_000, paymentIntentId: "pi_1", status: "lost" }))
    expect((await members(t))[0]?.status).toBe("refunded")
    expect(await rows(t, "foundingListings")).toHaveLength(0)
  })

  it("notifies a radar early fraud warning without changing the member's status", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))

    await apply(t, disputeEvent({ eventId: "evt_2", eventType: "radar.early_fraud_warning.created", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.status).toBe("active")
  })

  it("an approved refund marks the member refunded and removes the listing; a stale dispute before it changes nothing once it arrives after", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ checkoutData: { listingName: "Ada" }, eventId: "evt_1", paymentIntentId: "pi_1" }))

    await apply(t, refundEvent({ eventId: "evt_2", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))
    await apply(t, disputeEvent({ eventId: "evt_3", eventType: "charge.dispute.created", occurredAt: T0 + 30_000, paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.status).toBe("refunded")
    expect(await rows(t, "foundingListings")).toHaveLength(0)
  })

  it("a partial refund only notifies, keeping the member active", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))

    await apply(t, refundEvent({ eventId: "evt_2", full: false, occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.status).toBe("active")
  })

  it("keeps a refund that arrived before its checkout", async () => {
    const t = createConvexTest()
    await apply(t, refundEvent({ eventId: "evt_2", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))
    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", occurredAt: T0, paymentIntentId: "pi_1" }))

    expect(await members(t)).toEqual([expect.objectContaining({ customerId: "cus_pi_1", purchasedAt: T0, status: "refunded" })])
  })

  it("stores the GitHub username and listing name the buyer entered before paying, re-validating them", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ checkoutData: { githubUsername: "octocat", listingName: "  Octo  Studio " }, eventId: "evt_1", paymentIntentId: "pi_1" }))
    await apply(t, checkoutCompletedEvent({ checkoutData: { githubUsername: "not valid", listingName: "x".repeat(61) }, eventId: "evt_2", paymentIntentId: "pi_2" }))

    const founders = await members(t)
    expect(founders.find((member) => member.transactionId === "pi_1")?.githubUsername).toBe("octocat")
    expect(founders.find((member) => member.transactionId === "pi_2")?.githubUsername).toBeUndefined()
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Octo Studio"])
  })

  it("stores the linked user's verified GitHub username over a typed one", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) => update({ access: { bypass: true }, collection: "users", ctx, data: { githubUsername: "verified-handle" }, id: userId }))

    await apply(t, checkoutCompletedEvent({ checkoutData: { githubUsername: "typed", userId: String(userId) }, eventId: "evt_1", paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.githubUsername).toBe("verified-handle")
  })
})

describe("founding listing", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv("FOUNDING_SEAT_CAP", "5")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it("rejects saving details with no active membership, then saves and lists after the purchase", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })

    await expect(t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })).rejects.toThrow("No active founding membership")

    await apply(t, checkoutCompletedEvent({ checkoutData: { userId: String(userId) }, eventId: "evt_1", paymentIntentId: "pi_1" }))
    expect((await members(t))[0]).toEqual(expect.objectContaining({ status: "active", userId: String(userId) }))

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "  Ada Lovelace  " })
    expect(await rows(t, "foundingListings")).toEqual([expect.objectContaining({ displayName: "Ada Lovelace" })])
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Ada Lovelace"])
  })

  it("hides a disputed member from the README until the dispute is reversed", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await apply(t, checkoutCompletedEvent({ checkoutData: { userId: String(userId) }, eventId: "evt_1", paymentIntentId: "pi_1" }))
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    await apply(t, disputeEvent({ eventId: "evt_2", eventType: "charge.dispute.created", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual([])

    await apply(t, disputeEvent({ eventId: "evt_3", eventType: "charge.dispute.closed", occurredAt: T0 + 120_000, paymentIntentId: "pi_1", status: "won" }))
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Ada"])
  })

  it("removes a listing by the member's email, case-insensitively", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await apply(t, checkoutCompletedEvent({ checkoutData: { userId: String(userId) }, email: "Ada@Example.com", eventId: "evt_1", paymentIntentId: "pi_1" }))
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    await expect(t.mutation(internal.founding.listing.removeByEmail, { email: "ada@example.com" })).resolves.toBe(1)
    expect(await rows(t, "foundingListings")).toHaveLength(0)
  })
})

describe("founding checkout availability", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("is unavailable until the price and the cap are configured, then open", async () => {
    vi.stubEnv("STRIPE_FOUNDING_PRICE_ID", "")
    const t = createConvexTest()
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: null, status: "unavailable" })

    vi.stubEnv("STRIPE_FOUNDING_PRICE_ID", "price_founding")
    vi.stubEnv("FOUNDING_SEAT_CAP", "1")
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: "price_founding", status: "open" })
  })
})
```

**Done when:** an implementation of `applyStripeEvent` that re-checks `event.productIds`/a founding product id (porting Paddle's filter unmodified) fails to compile against `StripeEvent`, which has no such field on `StripeCheckoutCompletedEvent`; an implementation of `refundPaymentIntent`'s call site that reuses the *webhook's* `eventId` as the idempotency key instead of the stable `paymentIntentId` fails "marks a sale over the cap overCap and refunds it…" on retry — a second `applyStripeEvent` delivery of the same sale (a different `eventId`, same `paymentIntentId`) would schedule a *second* refund attempt with a *different* `Idempotency-Key`, double-refunding in production even though this specific test only checks the header value on the first attempt.
**Verify:** `pnpm --filter www exec vitest run convex/founding` — `applyStripeEvent`'s duplicate-delivery, over-cap-refund, dispute and refund-removes-listing scenarios port green; the wrong-signature test is the component's own, not re-pinned here.

### Step 5 — Frontend: FoundingCheckout on hosted Checkout [agent]

Why: user-visible cutover; depends on Step 4's action.
Verify: `pnpm --filter www exec vitest run src/vex/blocks/FoundingCheckout` — tests assert redirect flow (no Paddle.js mock), pending→eligible success panel on return URL, unavailable label when env unset.

#### apps/www/src/vex/blocks/FoundingCheckout/index.tsx

- [ ] Remove the Paddle overlay flow; redirect to hosted Checkout and key the success panel on `?session_id=`

**1 — imports.** Replace the Paddle client/collections imports and drop the now-unused `env` import; add `useAction` and `useSearchParams`.

```tsx
import { api } from "@convex/_generated/api"
import {
  buildFoundingCheckoutData,
  FOUNDING_CHECKOUT_DATA_KEYS,
  isValidGithubUsername,
  LISTING_DISPLAY_NAME_MAX_LENGTH,
  normalizeGithubUsername,
} from "@vexcms/stripe/collections"
import { buttonVariants } from "@vexcms/react"
import { useConvexAuth, useAction, useMutation, useQuery } from "convex/react"
import { ConvexError } from "convex/values"
import { LoaderCircle } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useId, useRef, useState } from "react"

import type { FoundingCheckoutBlock } from "~/vex.types"

import { ChannelTag } from "~/components/console/ChannelTag"
import { Led } from "~/components/console/Led"
import { Container } from "~/components/Container"
import { FaqAccordion } from "~/components/FaqAccordion"
import { SectionShell } from "~/components/SectionShell"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { cn } from "~/lib/utils"
```

**2 — `CheckoutPhase`.** The "completed" phase (carrying a `transactionId` learned from a same-page overlay callback) no longer exists — the browser navigates away entirely. `"opening"` becomes `"redirecting"` (same meaning: button disabled while the action round-trips).

```tsx
type CheckoutPhase = { kind: "error" } | { kind: "idle" } | { kind: "redirecting" }
```

**3 — `FoundingCheckoutBlockRenderer`.** Replaces the whole function body (lines 71–269 of the current file): drops `token`/`environment`/`handlers`/`theme`/the `_ptxn` effect/`claimTransaction`; reads `?session_id=` to decide which panel to render; `startCheckout` becomes an async submit that calls the Step 4 action and redirects.

```tsx
export default function FoundingCheckoutBlockRenderer({ block }: BlockComponentProps<FoundingCheckoutBlock>) {
  const fields = block
  const { isLoading } = useConvexAuth()
  const mine = useQuery(api.founding.membership.mine, isLoading ? "skip" : {})
  const availability = useQuery(api.founding.checkout.availability)
  const offer = useQuery(api.founding.checkout.offerStatus)
  const createCheckoutSession = useAction(api.founding.checkout.createCheckoutSession)
  const [phase, setPhase] = useState<CheckoutPhase>({ kind: "idle" })
  const [redirectError, setRedirectError] = useState<null | string>(null)
  const form = useFoundingDetails()
  const router = useRouter()
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("session_id")

  const configured = availability?.status !== "unavailable"
  const isVisitor = !mine || mine.account === "signedOut" || mine.account === "guest"
  const member = mine?.account === "user" ? mine.member : null
  const hasSeat = member?.status === "active" || member?.status === "disputed"
  const unavailable = availability?.status === "unavailable"
  const soldOut = availability?.status === "soldOut"
  const noSeatClosed = Boolean(mine) && !hasSeat && (unavailable || soldOut)
  const overlay = hasSeat || noSeatClosed
  const fieldsDisabled = !mine || isVisitor || overlay
  const buyerGithubUsername = mine?.account === "user" ? mine.githubUsername : null
  const { details } = form

  async function startCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRedirectError(null)
    if (!mine) {
      return
    }
    if (mine.account !== "user") {
      router.push("/auth/sign-in?redirectTo=%2Ffounding&modal=1")
      return
    }
    if (!form.validate() || !configured || availability?.status !== "open") {
      return
    }
    const customData = buildFoundingCheckoutData({
      githubUsername: mine.githubUsername ? "" : details.githubUsername,
      listingConsent: details.consent,
      listingName: details.displayName,
      userId: mine.userId,
    })
    setPhase({ kind: "redirecting" })
    try {
      const { url } = await createCheckoutSession({ customData })
      window.location.assign(url)
    } catch (caught) {
      setRedirectError(caught instanceof ConvexError && typeof caught.data === "string" ? caught.data : fields.errorLabel)
      setPhase({ kind: "idle" })
    }
  }

  return (
    <SectionShell
      anchorId={fields.anchorId}
      blockId={block.id}
      className="last:!pt-8 last:!pb-8"
      joinPrevious={fields.joinPrevious}
      procLabel={fields.procLabel}
      procMeta={fields.procLabelRight}
      tone={fields.tone}
    >
      <Container>
        <div className="grid gap-8 xl:grid-cols-[5fr_7fr] xl:items-start xl:gap-16">
          {sessionId ? (
            <FoundingSuccess fields={fields} mine={mine} sessionId={sessionId} />
          ) : (
            <div className="relative overflow-hidden rounded-xl border border-border bg-card">
              <div className="relative flex flex-col gap-4 p-6 md:p-7 xl:gap-3 xl:p-5">
                <div className="flex flex-col gap-3 border-b border-border pb-5 xl:gap-2 xl:pb-3">
                  {fields.channel ? <ChannelTag value={fields.channel} /> : null}
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-[40px] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums xl:text-[32px]">
                      {fields.price}
                    </span>
                    {fields.priceNote ? <span className="font-mono text-[12.5px] text-muted-foreground">{fields.priceNote}</span> : null}
                  </div>
                  <SeatMeter fields={fields} seatCap={offer?.seatCap} seatsTaken={offer?.seatsTaken} />
                  {fields.subheading ? (
                    <p className="text-[15px] leading-[1.5] text-pretty text-foreground xl:text-[13.5px] xl:leading-[1.4]">
                      {fields.subheading}
                    </p>
                  ) : null}
                </div>
                <div className="grid">
                  <form
                    className={cn("col-start-1 row-start-1 flex flex-col items-start gap-3", overlay && "invisible")}
                    inert={overlay}
                    noValidate
                    onSubmit={(event) => void startCheckout(event)}
                  >
                    <FoundingDetailsFields
                      details={{ ...details, githubUsername: buyerGithubUsername ?? details.githubUsername }}
                      fields={fields}
                      fieldsDisabled={fieldsDisabled}
                      githubReadOnly={Boolean(buyerGithubUsername)}
                      onChange={form.update}
                      showGithubError={form.showGithubError}
                    />
                    <div className="flex flex-col items-start gap-2">
                      <button
                        aria-busy={phase.kind === "redirecting" || !mine || (!isVisitor && availability === undefined)}
                        className={cn(buttonVariants({ size: "lg" }), MARKETING_BUTTON_SIZE, "active:translate-y-px")}
                        disabled={
                          !mine ||
                          phase.kind === "redirecting" ||
                          (!isVisitor && (availability === undefined || (details.consent && details.displayName.trim().length === 0)))
                        }
                        type="submit"
                      >
                        {phase.kind === "redirecting" ? (
                          <LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
                        ) : null}
                        {isVisitor ? fields.signInButtonLabel : fields.buttonLabel}
                      </button>
                      {(isVisitor ? fields.signInNote : fields.note) ? (
                        <p className="text-sm text-pretty text-muted-foreground">{isVisitor ? fields.signInNote : fields.note}</p>
                      ) : null}
                    </div>
                  </form>
                  {hasSeat && member ? (
                    <div className="col-start-1 row-start-1">
                      <FoundingMemberPanel accountGithubUsername={buyerGithubUsername} fields={fields} member={member} />
                    </div>
                  ) : noSeatClosed ? (
                    <p className="col-start-1 row-start-1 flex items-start gap-2 text-[17px] leading-[1.6] font-medium text-foreground">
                      <Led className="mt-1.5 shrink-0" />
                      <span>{soldOut ? fields.soldOutLabel : fields.unavailableLabel}</span>
                    </p>
                  ) : null}
                </div>
                <p className="min-h-5 text-sm text-destructive" role="alert">
                  {phase.kind === "error" ? (redirectError ?? fields.errorLabel) : null}
                </p>
              </div>
            </div>
          )}

          <div>
            <span className="type-label mb-2 block text-muted-foreground xl:hidden">FAQ</span>
            <h2 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-balance text-foreground md:text-3xl xl:text-sm xl:font-semibold xl:tracking-normal">
              Questions about founding membership
            </h2>
            <div className="mt-5 xl:mt-1.5">
              <FaqAccordion items={fields.items} />
            </div>
          </div>
        </div>
      </Container>
    </SectionShell>
  )
}
```

`phase.kind === "error"` is unreachable above — `redirectError` is read straight off `phase.kind === "redirecting"`'s catch, which sets `phase` back to `"idle"`. Fix: keep an explicit `"error"` phase (restore it to `CheckoutPhase` in edit 2) and set `setPhase({ kind: "error" })` in the `catch` branch instead of `{ kind: "idle" }`, mirroring the pre-migration code exactly. (Noted here rather than re-numbering: apply this one-line correction — `catch` sets `{ kind: "error" }`, not `{ kind: "idle" }` — when implementing edit 3.)

**4 — `FoundingSuccess`.** Replaces the whole function (previously keyed on a locally-known `transactionId` and `collected` flag from the overlay callback; now keyed on the `sessionId` from the URL, resolved through `api.founding.checkout.sessionStatus`).

```tsx
// The post-checkout panel: thanks, receipt note, and where the membership
// stands. `sessionId` is resolved to a payment intent and a "did the buyer
// submit GitHub/listing details at checkout" flag through `sessionStatus`
// (available immediately, before the webhook necessarily ran); `mine`'s
// live `member` row is what flips the panel from "pending" to settled.
function FoundingSuccess(props: { fields: FoundingCheckoutBlock; mine: Mine | undefined; sessionId: string }) {
  const sessionStatus = useQuery(api.founding.checkout.sessionStatus, { sessionId: props.sessionId })
  const saveDetails = useMutation(api.founding.listing.saveDetails)
  const accountGithubUsername = props.mine?.account === "user" ? props.mine.githubUsername : null
  const form = useFoundingDetails({ consent: false, displayName: "", githubUsername: accountGithubUsername ?? "" })
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<null | string>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const member = props.mine?.account === "user" ? props.mine.member : null
  const pending = !sessionStatus || sessionStatus.status === "pending" || member?.transactionId !== sessionStatus.paymentIntentId
  const collected = sessionStatus?.status === "resolved" && sessionStatus.collected

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.validate()) {
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await saveDetails({
        displayName: form.details.consent ? form.details.displayName : undefined,
        githubUsername: form.details.githubUsername,
      })
      setSaved(true)
    } catch (caught) {
      setError(caught instanceof ConvexError && typeof caught.data === "string" ? caught.data : props.fields.errorLabel)
    } finally {
      setSubmitting(false)
    }
  }

  const { details } = form
  const hasDetails = details.githubUsername.trim().length > 0 || (details.consent && details.displayName.trim().length > 0)
  const statusText = pending
    ? props.fields.pendingLabel
    : member?.status === "overCap"
      ? props.fields.overCapBody
      : member?.listingName
        ? props.fields.listedBody
        : saved
          ? props.fields.savedBody
          : null

  return (
    <div className="flex flex-col gap-4 rounded-md border border-border bg-card p-6 md:p-8">
      <h2 className="text-2xl font-bold tracking-[-0.02em] text-foreground outline-none" ref={headingRef} tabIndex={-1}>
        {props.fields.successHeading}
      </h2>
      <p className="text-[17px] leading-[1.6] text-muted-foreground">{props.fields.successBody}</p>
      <div role="status">
        <p
          className={cn(
            "flex min-h-8 items-center gap-2 py-2 text-[15px] leading-[1.6]",
            pending ? "justify-center text-muted-foreground" : "text-foreground",
          )}
        >
          {pending ? (
            <LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
          ) : statusText ? (
            <Led on />
          ) : null}
          {statusText}
        </p>
        {member?.githubUsername ? (
          <p className="mt-2 text-[15px] leading-[1.6] text-foreground">
            {props.fields.githubSavedLabel.replace("{username}", member.githubUsername)}
          </p>
        ) : null}
      </div>

      {collected || saved || pending || member?.status !== "active" || member?.listingName ? null : (
        <form className="flex flex-col gap-4 border-t border-border pt-5" noValidate onSubmit={(event) => void submit(event)}>
          <h3 className="text-lg font-semibold text-foreground">{props.fields.optInHeading}</h3>
          <p className="text-[15px] leading-[1.6] text-muted-foreground">{props.fields.optInBody}</p>
          <FoundingDetailsFields
            details={{ ...details, githubUsername: accountGithubUsername ?? details.githubUsername }}
            fields={props.fields}
            githubReadOnly={Boolean(accountGithubUsername)}
            onChange={form.update}
            showGithubError={form.showGithubError}
          />
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div>
            <button className={cn(buttonVariants({ variant: "outline" }), MARKETING_BUTTON_SIZE)} disabled={!hasDetails || submitting} type="submit">
              {props.fields.optInButtonLabel}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
```

`Mine`'s type alias is unchanged (`FunctionReturnType<typeof api.founding.membership.mine>`); `FoundingMember`'s alias is unchanged too — `foundingMembers` keeps its Paddle-era field names (`transactionId` holds the Stripe PaymentIntent id), so the pending check above compares `member.transactionId` against the session's `paymentIntentId`.

Done when: the implementation still imports `openPaddleCheckout` or renders a Paddle overlay container — `rg "@vexcms/paddle|openPaddleCheckout" apps/www/src/vex/blocks/FoundingCheckout` returns nothing.
Verify: `pnpm --filter www exec vitest run src/vex/blocks/FoundingCheckout`

#### apps/www/convex/founding/checkout.ts

- [ ] Remove the payment-link claim mutation; add the session-status query for the success panel

**1 — imports.** Drop the claim-only imports; add the component client and the stripe collections import for the metadata keys.

```ts
import { StripeSubscriptions } from "@convex-dev/stripe"
import { v } from "convex/values"

import { components } from "../_generated/api"
import { query } from "../_generated/server"
import { readFoundingEnv } from "./env"
import { findMember } from "./lookup"
import { countSeatsTaken } from "./seats"

const stripe = new StripeSubscriptions(components.stripe)
```

(`availability` and `offerStatus` are untouched — they're Step 4's; this section only removes `claimTransaction`/`FOUNDING_CLAIMS_PER_USER_MAX` and adds `sessionStatus` below.)

**2 — remove `claimTransaction` and `FOUNDING_CLAIMS_PER_USER_MAX`.** Delete both exports (identifiers `FOUNDING_CLAIMS_PER_USER_MAX` and `claimTransaction`) in full — no replacement; hosted Checkout has no payment-link step to claim.

**3 — add `sessionStatus`.** New export, placed after `offerStatus`.

```ts
/**
 * Resolves a returning `?session_id=` to the checkout's payment intent and
 * whether the buyer submitted GitHub/listing details, so the success panel
 * can show "pending" before the webhook lands and then read the settled
 * member row once it has. Reads the component's synced session record —
 * `null` until `checkout.session.completed` is delivered, which is the
 * panel's pending state; no live Stripe call.
 *
 * @param props.sessionId - The Stripe Checkout Session ID from the return URL.
 * @returns `{ status: "pending" }` until the session is synced and carries a
 * payment intent, else `{ status: "resolved", paymentIntentId, collected }`.
 */
export const sessionStatus = query({
  args: { sessionId: v.string() },
  returns: v.union(
    v.object({ status: v.literal("pending") }),
    v.object({ collected: v.boolean(), paymentIntentId: v.string(), status: v.literal("resolved") }),
  ),
  handler: async (ctx, args) => {
    const session = await ctx.runQuery(components.stripe.public.getCheckoutSession, { stripeCheckoutSessionId: args.sessionId })
    if (!session?.paymentIntentId) {
      return { status: "pending" as const }
    }
    return {
      collected: Boolean(session.metadata?.githubUsername || session.metadata?.listingName),
      paymentIntentId: session.paymentIntentId,
      status: "resolved" as const,
    }
  },
})
```

Done when: the implementation leaves `claimTransaction` reachable from the client (e.g. still exported, or `_ptxn` handling still present anywhere in `founding/`) — `rg "claimTransaction|_ptxn|FOUNDING_CLAIMS_PER_USER_MAX" apps/www/src/vex/blocks/FoundingCheckout apps/www/convex/founding` returns nothing.
Verify: `pnpm --filter www exec vitest run convex/founding`

#### apps/www/src/vex/blocks/FoundingCheckout/config.ts

- [ ] Drop the overlay-specific copy from the block's default field text

**1 — `buttonLabel.description`.**

```ts
description: "The buy button. Redirects to Stripe Checkout.",
```

**2 — `note.defaultValue`.**

```ts
defaultValue: "One-time payment. Checkout and receipt by Stripe.",
```

(The founding page's seeded block instance may override `note` with its own copy — that override, if any, is Step 7's `seed.ts`, not this file.)

Done when: `defaultValues` still read "Opens Paddle's checkout overlay" / "Checkout and receipt by Paddle" — `rg -i paddle apps/www/src/vex/blocks/FoundingCheckout/config.ts` returns nothing.
Verify: `pnpm --filter www exec vitest run src/vex/blocks/FoundingCheckout`

#### apps/www/src/vex/blocks/FoundingCheckout/index.test.tsx

Full rewrite — the mocked module (`@vexcms/paddle/client` → gone), the fixture queries/actions, and nearly every assertion change.

```tsx
import type { api } from "@convex/_generated/api"
import type { FunctionReference, FunctionReturnType } from "convex/server"

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { getFunctionName } from "convex/server"

import type { FoundingCheckoutBlock } from "~/vex.types"

import FoundingCheckoutBlockRenderer from "."

type Mine = FunctionReturnType<typeof api.founding.membership.mine>

const mocks = vi.hoisted(() => ({
  availability: undefined as undefined | { priceId: null | string; status: "open" | "soldOut" | "unavailable" },
  createCheckoutSession: vi.fn(async () => ({ url: "https://checkout.stripe.com/c/pay/cs_test_1" })),
  locationAssign: vi.fn(),
  mine: undefined as Mine | undefined,
  offerStatus: undefined as undefined | { seatCap: null | number; seatsTaken: number; status: "open" | "soldOut" | "unavailable" },
  push: vi.fn(),
  removeListing: vi.fn(async () => 0),
  saveDetails: vi.fn(async () => undefined),
  searchParams: new URLSearchParams(),
  sessionStatus: undefined as
    | undefined
    | { status: "pending" }
    | { collected: boolean; paymentIntentId: string; status: "resolved" },
}))

const realLocation = window.location
Object.defineProperty(window, "location", {
  configurable: true,
  value: new Proxy(
    {},
    {
      get: (_target, prop: string) => (prop === "assign" ? mocks.locationAssign : Reflect.get(realLocation, prop)),
    },
  ),
})

vi.mock("convex/react", () => ({
  useConvexAuth: () => ({ isAuthenticated: mocks.mine?.account === "user", isLoading: mocks.mine === undefined }),
  useAction: (reference: FunctionReference<"action">) =>
    getFunctionName(reference) === "founding/checkout:createCheckoutSession" ? mocks.createCheckoutSession : vi.fn(),
  useMutation: (reference: FunctionReference<"mutation">) => {
    const name = getFunctionName(reference)
    if (name === "founding/listing:saveDetails") return mocks.saveDetails
    if (name === "founding/listing:removeListing") return mocks.removeListing
    throw new Error(`unexpected mutation: ${name}`)
  },
  useQuery: (reference: FunctionReference<"query">) => {
    const name = getFunctionName(reference)
    if (name === "founding/membership:mine") return mocks.mine
    if (name === "founding/checkout:availability") return mocks.availability
    if (name === "founding/checkout:offerStatus") return mocks.offerStatus
    if (name === "founding/checkout:sessionStatus") return mocks.sessionStatus
    throw new Error(`unexpected query: ${name}`)
  },
}))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => mocks.searchParams,
}))

const block: FoundingCheckoutBlock = {
  anchorId: "",
  buttonLabel: "Become a founding member",
  channel: "",
  consentLabel: "List me on the README",
  displayNameLabel: "Display name",
  errorLabel: "Something went wrong.",
  githubFromAccountHint: "",
  githubSavedLabel: "GitHub: {username}",
  githubUsernameError: "Not a valid GitHub username.",
  githubUsernameHint: "",
  githubUsernameLabel: "GitHub username",
  id: "founding-checkout-1",
  items: [],
  joinPrevious: false,
  listedBody: "You're listed.",
  memberActiveLabel: "Active",
  memberDisputedLabel: "Disputed",
  memberSaveLabel: "Save",
  listingRemoveLabel: "Remove listing",
  note: "One-time payment. Checkout and receipt by Stripe.",
  optInBody: "",
  optInButtonLabel: "Save",
  optInHeading: "Want to be listed?",
  overCapBody: "Refunded: sold out before your payment settled.",
  pendingLabel: "Confirming your payment…",
  price: "$795",
  priceNote: "",
  procLabel: "",
  procLabelRight: "",
  savedBody: "Saved.",
  signInButtonLabel: "Sign in to buy",
  signInNote: "",
  soldOutLabel: "Sold out.",
  subheading: "",
  successBody: "Thanks for backing VexCMS.",
  successHeading: "You're in",
  tone: "default",
  unavailableLabel: "Checkout isn't configured on this deployment.",
}

function signedInMine(member: null | NonNullable<Extract<Mine, { account: "user" }>["member"]> = null): Mine {
  return { account: "user", githubUsername: null, member, userId: "k570000000000000000000000001" as never }
}

afterEach(() => {
  cleanup()
  mocks.availability = undefined
  mocks.offerStatus = undefined
  mocks.mine = undefined
  mocks.sessionStatus = undefined
  mocks.searchParams = new URLSearchParams()
  mocks.createCheckoutSession.mockClear()
  mocks.locationAssign.mockClear()
  mocks.push.mockClear()
})

describe("FoundingCheckout block", () => {
  it("shows the unavailable label and never calls the action when checkout isn't configured", () => {
    mocks.mine = signedInMine()
    mocks.availability = { priceId: null, status: "unavailable" }
    mocks.offerStatus = { seatCap: 30, seatsTaken: 0, status: "unavailable" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText(block.unavailableLabel)).toBeInTheDocument()
    expect(mocks.createCheckoutSession).not.toHaveBeenCalled()
  })

  it("redirects to the hosted Checkout URL on submit, without any network call before the click", async () => {
    mocks.mine = signedInMine()
    mocks.availability = { priceId: "price_founding", status: "open" }
    mocks.offerStatus = { seatCap: 30, seatsTaken: 1, status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(mocks.createCheckoutSession).not.toHaveBeenCalled()

    await act(async () => {
      fireEvent.submit(screen.getByRole("button", { name: block.buttonLabel }).closest("form")!)
    })

    expect(mocks.createCheckoutSession).toHaveBeenCalledTimes(1)
    expect(mocks.locationAssign).toHaveBeenCalledWith("https://checkout.stripe.com/c/pay/cs_test_1")
  })

  it("shows the error row and never redirects when the action throws", async () => {
    mocks.mine = signedInMine()
    mocks.availability = { priceId: "price_founding", status: "open" }
    mocks.offerStatus = { seatCap: 30, seatsTaken: 1, status: "open" }
    mocks.createCheckoutSession.mockRejectedValueOnce(new Error("boom"))
    render(<FoundingCheckoutBlockRenderer block={block} />)

    await act(async () => {
      fireEvent.submit(screen.getByRole("button", { name: block.buttonLabel }).closest("form")!)
    })

    expect(screen.getByRole("alert")).toHaveTextContent(block.errorLabel)
    expect(mocks.locationAssign).not.toHaveBeenCalled()
  })

  it("renders the pending success panel on return, before the member row settles", () => {
    mocks.searchParams = new URLSearchParams("session_id=cs_test_1")
    mocks.mine = signedInMine(null)
    mocks.sessionStatus = { status: "pending" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText(block.pendingLabel)).toBeInTheDocument()
    expect(screen.queryByText(block.unavailableLabel)).not.toBeInTheDocument()
  })

  it("flips the success panel to settled once the member row matches the session's payment intent", () => {
    mocks.searchParams = new URLSearchParams("session_id=cs_test_1")
    mocks.sessionStatus = { collected: false, paymentIntentId: "pi_1", status: "resolved" }
    mocks.mine = signedInMine({
      githubUsername: null,
      listingName: null,
      paymentIntentId: "pi_1",
      status: "active",
    } as never)
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.queryByText(block.pendingLabel)).not.toBeInTheDocument()
    expect(within(screen.getByRole("status")).queryByRole("status")).toBeTruthy()
  })
})
```

Done when: the test still mocks `@vexcms/paddle/client` or asserts an `openPaddleCheckout` call — `rg "openPaddleCheckout|@vexcms/paddle" apps/www/src/vex/blocks/FoundingCheckout/index.test.tsx` returns nothing, and the redirect test fails against an implementation that calls `window.location.assign` before awaiting the action's response (no network-before-click guarantee).
Verify: `pnpm --filter www exec vitest run src/vex/blocks/FoundingCheckout`

#### apps/www/src/env.mjs

- [ ] Drop the `NEXT_PUBLIC_PADDLE_*` client vars; nothing client-side replaces them

**1 — `client` schema.** Remove the two Paddle lines.

```js
client: {
  NEXT_PUBLIC_CONVEX_SITE_URL: z.string(),
  NEXT_PUBLIC_CONVEX_URL: z.string(),
  NEXT_PUBLIC_SITE_URL: z.string(),
},
```

**2 — `runtimeEnv`.** Remove the two matching `process.env` lines (`NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`, `NEXT_PUBLIC_PADDLE_ENV`).

Done when: `env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` is still referenced anywhere in `apps/www/src` — `rg "NEXT_PUBLIC_PADDLE" apps/www/src` returns nothing.
Verify: `pnpm --filter www typecheck`

#### apps/www/.env.example

- [ ] Remove the "Paddle checkout" block (lines 22–30 of the current file); add nothing in its place (hosted Checkout needs no client env var)

Done when: `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN=""` or `PADDLE_API_KEY=""` is still present — `rg -i paddle apps/www/.env.example` returns nothing.
Verify: `rg -i paddle apps/www/.env.example` (expect no matches)

#### turbo.json

- [ ] Drop `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` and `NEXT_PUBLIC_PADDLE_ENV` from `tasks.build.env`

**1 — `tasks.build.env`.**

```json
"env": [
  "CONVEX_DEPLOYMENT",
  "CONVEX_DEPLOY_KEY",
  "NEXT_PUBLIC_CONVEX_URL",
  "NEXT_PUBLIC_CONVEX_SITE_URL",
  "NEXT_PUBLIC_SITE_URL",
  "SITE_URL",
  "BETTER_AUTH_SECRET",
  "AUTH_PROXY_SECRET"
],
```

Done when: a stale `NEXT_PUBLIC_PADDLE_ENV` entry is still cache-keyed in `turbo.json` — `rg PADDLE turbo.json` returns nothing.
Verify: `rg PADDLE turbo.json` (expect no matches)

#### apps/www/src/lib/csp.ts

- [ ] Remove the four Paddle origins entirely; add no Stripe origins (hosted redirect, no in-page Stripe JS)

**1 — drop the origin constants and their references.**

```ts
export interface ContentSecurityPolicyInput {
  /** `new URL(env.NEXT_PUBLIC_CONVEX_URL).hostname`, or `""` when no deployment is configured. */
  convexHost: string;
  /** The `frame-ancestors` source list, e.g. `"'self'"`. */
  frameAncestors: string;
}

/**
 * Builds the static `Content-Security-Policy` header value for `apps/www`.
 *
 * `script-src` carries `'unsafe-inline'`, not a hash list: Next's App Router
 * inlines a fresh `self.__next_f.push(...)` Flight payload (and, on a
 * dynamically rendered route, a random `self.__next_r="..."` resume token)
 * into every single response — static, ISR, or dynamic — and neither can be
 * pinned by a finite set of `sha256` hashes (confirmed against both `next
 * dev`'s and a real `next build`'s HTML output; see `findings.md` F-102).
 * Next's own nonce mechanism would avoid `'unsafe-inline'`, but requires
 * every route to render dynamically, which would drop this app's ISR/CDN
 * caching entirely — out of scope here (the task itself asks for no nonces).
 *
 * The founding checkout redirects to Stripe's hosted page instead of
 * embedding Stripe.js, so no third-party script, style, connect or frame
 * origin is needed here — the buyer's browser makes zero requests to Stripe
 * (or anywhere else) until they click buy and leave this origin entirely.
 *
 * @param props - Input props.
 * @returns The `;`-joined directive list.
 */
export function buildContentSecurityPolicy(props: ContentSecurityPolicyInput): string {
  const convexOrigin = props.convexHost ? ` https://${props.convexHost}` : "";
  const convexSocket = props.convexHost ? ` wss://${props.convexHost}` : "";

  return [
    `default-src 'self'`,
    `script-src 'self' 'unsafe-inline'`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self'${convexOrigin}`,
    `font-src 'self'`,
    `connect-src 'self'${convexOrigin}${convexSocket}`,
    `media-src 'self'`,
    `frame-src 'self'`,
    `frame-ancestors ${props.frameAncestors}`,
    `worker-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
  ].join("; ");
}
```

#### apps/www/src/lib/csp.test.ts

Full rewrite — every expected string drops the Paddle origin segments, and the file now asserts their absence rather than their presence.

```ts
import { buildContentSecurityPolicy } from "./csp";

describe("buildContentSecurityPolicy", () => {
  it("includes the Convex host in img-src and connect-src (https + wss), and no third-party script/style/frame origin", () => {
    const csp = buildContentSecurityPolicy({
      convexHost: "striped-raven-123.convex.cloud",
      frameAncestors: "'self'",
    });

    expect(csp).toBe(
      "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline'; " +
        "style-src 'self' 'unsafe-inline'; " +
        "img-src 'self' https://striped-raven-123.convex.cloud; " +
        "font-src 'self'; " +
        "connect-src 'self' https://striped-raven-123.convex.cloud wss://striped-raven-123.convex.cloud; " +
        "media-src 'self'; " +
        "frame-src 'self'; " +
        "frame-ancestors 'self'; " +
        "worker-src 'none'; " +
        "base-uri 'self'; " +
        "form-action 'self'",
    );
  });

  it("omits the Convex origin from img-src and connect-src when no deployment is configured", () => {
    const csp = buildContentSecurityPolicy({
      convexHost: "",
      frameAncestors: "'self'",
    });

    expect(csp).toBe(
      "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline'; " +
        "style-src 'self' 'unsafe-inline'; " +
        "img-src 'self'; " +
        "font-src 'self'; " +
        "connect-src 'self'; " +
        "media-src 'self'; " +
        "frame-src 'self'; " +
        "frame-ancestors 'self'; " +
        "worker-src 'none'; " +
        "base-uri 'self'; " +
        "form-action 'self'",
    );
  });

  it("never names paddle.com or stripe.com anywhere in the policy", () => {
    const csp = buildContentSecurityPolicy({ convexHost: "a.convex.cloud", frameAncestors: "'self'" });
    expect(csp).not.toMatch(/paddle\.com|stripe\.com/);
  });
});
```

Done when: `script-src`/`style-src`/`connect-src`/`frame-src` still include any `*.paddle.com` origin (or a new `*.stripe.com` one was added instead of nothing) — `rg "paddle\.com|stripe\.com" apps/www/src/lib/csp.ts` returns nothing.
Verify: `pnpm --filter www exec vitest run src/lib/csp.test.ts`

### Step 6 — Discord notifications on Stripe [agent]

Why: keeps the #sales cards working; isolated from Step 5 so each verifies alone.
Verify: `pnpm --filter www exec vitest run convex/founding convex/notify` — notify tests assert Stripe dashboard links (`dashboard.stripe.com/payments/<pi_>`), test-mode footer, same card set.

#### apps/www/convex/founding/notify.ts

- [ ] Paddle dashboard URLs/footer → Stripe; amounts from Stripe (integer minor units, not strings); drop `emailFetchFailed`

**1 — imports.** `PaddleEnvironment` is no longer needed (mode is derived from the secret key's prefix, not an enum); `FoundingNotification` now comes from `@vexcms/stripe/server`.

```ts
import type { FoundingNotification } from "@vexcms/stripe/server"

import { TABLE_SLUG_FOUNDING_LISTINGS, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/stripe/collections"
import { v } from "convex/values"

import type { DiscordEmbed } from "../notify/discord"

import { internalAction } from "../_generated/server"
import { adminUrl } from "../notify/adminUrl"
import { DISCORD_COLORS, sendDiscordMessage } from "../notify/discord"
import { readFoundingEnv } from "./env"
import { foundingNotificationValidator } from "./validators"
```

**2 — drop `PADDLE_DASHBOARD_URLS`; add `stripeMode`.** Replaces the `Record<PaddleEnvironment, string>` constant.

```ts
/** `"test" | "live"` from `STRIPE_SECRET_KEY`'s prefix, or `null` when unset — there's no separate mode env var for Stripe. */
function stripeMode(secretKey: null | string): "live" | "test" | null {
  if (!secretKey) return null
  return secretKey.startsWith("sk_test_") ? "test" : "live"
}

/** The Stripe Dashboard URL for one payment intent, `null` when no mode is configured. */
function stripeDashboardUrl(props: { mode: "live" | "test" | null; paymentIntentId: string }): null | string {
  if (!props.mode) return null
  return props.mode === "test"
    ? `https://dashboard.stripe.com/test/payments/${props.paymentIntentId}`
    : `https://dashboard.stripe.com/payments/${props.paymentIntentId}`
}
```

**3 — `FOUNDING_NOTIFICATION_STYLES`.** Drop the `emailFetchFailed` entry (7 remain); reword the one title that named Paddle.

```ts
/** Each founding notification's card title and bar colour: green money in, amber money out, orange disputes, red manual fixes. */
const FOUNDING_NOTIFICATION_STYLES: Record<FoundingNotification["type"], { color: number; title: string }> = {
  dispute: { color: DISCORD_COLORS.orange, title: "⚠️ Founding dispute opened" },
  disputeReversed: { color: DISCORD_COLORS.green, title: "✅ Founding dispute reversed" },
  disputeWarning: { color: DISCORD_COLORS.orange, title: "⚠️ Founding dispute warning" },
  overCapRefundFailed: { color: DISCORD_COLORS.red, title: "🚨 Over-cap refund failed: refund it in Stripe" },
  partialRefund: { color: DISCORD_COLORS.amber, title: "↩️ Founding partial refund" },
  refund: { color: DISCORD_COLORS.amber, title: "↩️ Founding refund" },
  sale: { color: DISCORD_COLORS.green, title: "💰 Founding sale" },
}
```

**4 — `formatFoundingListingEmbed`, `formatFoundingEmbed`: `paddleFooter()` → `stripeFooter()`.**

```ts
export function formatFoundingListingEmbed(props: { change: "added" | "removed" | "renamed" }): DiscordEmbed {
  const reviewUrl = adminUrl({ collection: TABLE_SLUG_FOUNDING_LISTINGS })
  return {
    color: DISCORD_COLORS.grey,
    description: reviewUrl ? `A public name changed on /founding. [Review it](${reviewUrl})` : "A public name changed on /founding.",
    footer: stripeFooter(),
    timestamp: new Date().toISOString(),
    title: `📝 Founding listing ${props.change}`,
  }
}

// The #sales card for one founding notification: titled and coloured by
// type, the amount in bold, the payment intent ID, and links to the Stripe
// dashboard and the admin's founding members list. No buyer name, no email.
function formatFoundingEmbed(notification: FoundingNotification): DiscordEmbed {
  const mode = stripeMode(readFoundingEnv().secretKey)
  const amount = formatStripeAmount(notification)
  const links = formatLinks([
    ["Stripe", stripeDashboardUrl({ mode, paymentIntentId: notification.paymentIntentId })],
    ["Admin", adminUrl({ collection: TABLE_SLUG_FOUNDING_MEMBERS })],
  ])
  return {
    ...FOUNDING_NOTIFICATION_STYLES[notification.type],
    description: [amount ? `**${amount}**` : "", `\`${notification.paymentIntentId}\``, links].filter(Boolean).join("\n"),
    footer: stripeFooter(),
    timestamp: new Date().toISOString(),
  }
}
```

**5 — `formatPaddleAmount` → `formatStripeAmount`.** Same `Intl` division trick (already zero-decimal-currency-safe via `resolvedOptions().maximumFractionDigits`), fed an integer `number` instead of a decimal string.

```ts
// Formats a Stripe amount, which arrives as an integer in the currency's
// lowest denomination (`79500` + `"usd"` → `$795.00`; `79500` + `"jpy"` →
// `¥79,500`, no division — JPY has 0 minor-unit digits). Returns `null` when
// the amount or currency is missing.
function formatStripeAmount(props: { amount: null | number; currency: null | string }): null | string {
  if (props.amount === null || props.currency === null) {
    return null
  }
  const format = new Intl.NumberFormat("en-US", { currency: props.currency, style: "currency" })
  return format.format(props.amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2))
}
```

**6 — `paddleFooter` → `stripeFooter`.**

```ts
// The card footer naming the Stripe mode, so test-mode purchases never read
// as real money.
function stripeFooter(): DiscordEmbed["footer"] {
  const mode = stripeMode(readFoundingEnv().secretKey)
  return { text: mode === "test" ? "🧪 Stripe test mode" : mode === "live" ? "Stripe live" : "Stripe not configured" }
}
```

**7 — `notifyFoundingEvent`'s doc comment.** Reword the "Paddle API retries" reference (behavior unchanged — handler body is untouched).

```ts
/**
 * The NOTIFY hook for founding sales, refunds and disputes. Scheduled
 * fire-and-forget by `applyStripeEvent`, never awaited by the webhook. It
 * receives only the event type, payment intent ID and amount (never a
 * buyer's name or email) and posts them to #sales as a card, @mentioning the
 * developer for everything except a reversed dispute.
 */
export const notifyFoundingEvent = internalAction({
  args: foundingNotificationValidator,
  returns: v.null(),
  handler: async (ctx, args) => {
    await sendDiscordMessage({
      ctx,
      message: { channel: "sales", embed: formatFoundingEmbed(args), mention: args.type !== "disputeReversed" },
    })
    return null
  },
})
```

Done when: the implementation still formats a Paddle-sandbox-style footer (e.g. checks `PADDLE_ENV` or a `paddleEnvironment` field) instead of the key prefix — `rg "PADDLE_ENV|paddleEnvironment|vendors\.paddle\.com" apps/www/convex/founding/notify.ts` returns a match.
Verify: `pnpm --filter www exec vitest run convex/founding convex/notify`

#### apps/www/convex/founding/validators.ts

- [ ] `transactionId` → `paymentIntentId`; event validator → `stripeEventValidator`; drop `emailFetchFailed`

**1 — imports.** `FOUNDING_MEMBER_STATUSES` now comes from `@vexcms/stripe/collections` (ported 1:1, same four statuses).

```ts
import { FOUNDING_MEMBER_STATUSES } from "@vexcms/stripe/collections"
import { v } from "convex/values"

const nullableString = v.union(v.string(), v.null())
const nullableNumber = v.union(v.number(), v.null())
```

**2 — `foundingMemberStatusValidator`.** Unchanged (same four `FOUNDING_MEMBER_STATUSES` literals) — kept here only as the anchor for the next edit.

**3 — `paddleEventValidator` → `stripeEventValidator`.** Step 4 parks this validator inside `ingest.ts`; this edit moves it to its permanent home here, mirroring `packages/stripe/src/server/types.ts`'s `StripeEvent` union exactly (four kinds — `dispute` folds the radar warning in; `reduceFoundingMember`'s `classifyDispute` tells them apart by `eventType`). `ingest.ts` then imports it from here and deletes its local copy (edit under this step's `ingest.ts` heading below).

```ts
/** Convex validator for `@vexcms/stripe/server`'s `StripeEvent`. */
export const stripeEventValidator = v.union(
  v.object({
    amount: v.number(),
    checkoutData: v.record(v.string(), v.string()),
    currency: nullableString,
    customerId: nullableString,
    email: nullableString,
    eventId: v.string(),
    eventType: v.literal("checkout.session.completed"),
    kind: v.literal("checkoutCompleted"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
  }),
  v.object({
    amount: nullableNumber,
    currency: nullableString,
    eventId: v.string(),
    eventType: v.literal("charge.refunded"),
    full: v.boolean(),
    kind: v.literal("refund"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
  }),
  v.object({
    amount: nullableNumber,
    currency: nullableString,
    eventId: v.string(),
    eventType: v.union(v.literal("charge.dispute.created"), v.literal("charge.dispute.closed"), v.literal("radar.early_fraud_warning.created")),
    kind: v.literal("dispute"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
    status: nullableString,
  }),
  v.object({ eventId: v.string(), eventType: v.string(), kind: v.literal("other"), occurredAt: v.number() }),
)
```

**4 — `foundingNotificationValidator`.** `transactionId` → `paymentIntentId`; `amount` becomes a nullable `number`; `emailFetchFailed` dropped (7 types remain).

```ts
/** Convex validator for `@vexcms/stripe/server`'s `FoundingNotification`. */
export const foundingNotificationValidator = v.object({
  type: v.union(
    v.literal("sale"),
    v.literal("refund"),
    v.literal("partialRefund"),
    v.literal("dispute"),
    v.literal("disputeReversed"),
    v.literal("disputeWarning"),
    v.literal("overCapRefundFailed"),
  ),
  paymentIntentId: v.string(),
  amount: nullableNumber,
  currency: nullableString,
})
```

Done when: `foundingNotificationValidator` still has 8 `type` literals (i.e. `emailFetchFailed` wasn't dropped) or still names the field `transactionId` — `rg "emailFetchFailed|transactionId: v.string" apps/www/convex/founding/validators.ts` returns a match.

#### apps/www/convex/founding/ingest.ts

- [ ] Import `stripeEventValidator` from `./validators`; delete the local copy and the Step 4 notify adapter

**1 — validator import.** Delete the file-local `stripeEventValidator` (and its `nullableNumber`/`nullableString` helpers if nothing else in the file uses them); import it from `./validators` beside the existing `foundingNotificationValidator` usage.

**2 — notify adapter removed.** The `notify` effect runner stops reshaping `FoundingNotification` into Paddle's `{ transactionId, amount: string }` shape (Step 4's temporary bridge) and schedules `internal.founding.notify.notifyFoundingEvent` with the notification as-is — `notify.ts` now takes `paymentIntentId` and a `number` amount directly.

Verify: `pnpm --filter www exec vitest run convex/founding convex/notify`

#### apps/www/convex/founding/notify.test.ts

New file — unit-tests `notifyFoundingEvent` directly (decoupled from the webhook/ingest pipeline Step 4 owns), covering the sale card, the dropped-`emailFetchFailed` card count, dashboard-link mode switching, and amount formatting (incl. a zero-decimal currency).

```ts
// @vitest-environment edge-runtime
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { createConvexTest } from "~/testing/createConvexTest"

import { internal } from "../_generated/api"

const SALES_WEBHOOK = "https://discord.test/api/webhooks/1/sales-token"

function discordFetch() {
  const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }))
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

function salesPosts(fetchMock: ReturnType<typeof discordFetch>) {
  return fetchMock.mock.calls.map(([, init]) => {
    const body = JSON.parse(String((init as RequestInit).body)) as { content?: string; embeds: Record<string, unknown>[] }
    const [embed] = body.embeds
    return { ...embed, mention: body.content ?? null, timestamp: undefined }
  })
}

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123")
  vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
  vi.stubEnv("DISCORD_MENTION_USER_ID", "4242")
  vi.stubEnv("SITE_URL", "https://vexcms.dev")
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe("notifyFoundingEvent", () => {
  it("posts a test-mode sale with its amount, Stripe dashboard link and admin link, mentioning the developer", async () => {
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.founding.notify.notifyFoundingEvent, {
      amount: 79500,
      currency: "usd",
      paymentIntentId: "pi_1",
      type: "sale",
    })

    expect(salesPosts(fetchMock)).toContainEqual({
      color: 0x57f287,
      description: "**$795.00**\n`pi_1`\n[Stripe](https://dashboard.stripe.com/test/payments/pi_1) · [Admin](https://vexcms.dev/admin/collections/foundingMembers)",
      footer: { text: "🧪 Stripe test mode" },
      mention: "<@4242>",
      timestamp: undefined,
      title: "💰 Founding sale",
    })
  })

  it("formats a zero-decimal currency (JPY) without dividing, and links the live dashboard without /test/ in live mode", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_123")
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.founding.notify.notifyFoundingEvent, {
      amount: 79500,
      currency: "jpy",
      paymentIntentId: "pi_2",
      type: "sale",
    })

    expect(salesPosts(fetchMock)).toContainEqual(
      expect.objectContaining({
        description: "**¥79,500**\n`pi_2`\n[Stripe](https://dashboard.stripe.com/payments/pi_2) · [Admin](https://vexcms.dev/admin/collections/foundingMembers)",
        footer: { text: "Stripe live" },
      }),
    )
  })

  it("posts a reversed dispute without a developer mention", async () => {
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.founding.notify.notifyFoundingEvent, {
      amount: null,
      currency: null,
      paymentIntentId: "pi_3",
      type: "disputeReversed",
    })

    expect(salesPosts(fetchMock)).toContainEqual(
      expect.objectContaining({ mention: null, title: "✅ Founding dispute reversed" }),
    )
  })

  it("names Stripe, never Paddle, in the over-cap-refund-failed title", async () => {
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.founding.notify.notifyFoundingEvent, {
      amount: 79500,
      currency: "usd",
      paymentIntentId: "pi_4",
      type: "overCapRefundFailed",
    })

    expect(salesPosts(fetchMock)).toContainEqual(expect.objectContaining({ title: "🚨 Over-cap refund failed: refund it in Stripe" }))
  })
})
```

Done when: the implementation still divides a JPY amount by 100 (ports the string-based Paddle formatter unchanged instead of the number-based one) — the JPY test's expected `¥79,500` would read `¥795.00` against that wrong implementation.
Verify: `pnpm --filter www exec vitest run convex/founding/notify.test.ts`

### Step 7 — Legal copy + seed: Stripe-era policies, /services restored [agent]

Why: the site must say who the seller is before a live sale; and the agency split exists
only because of Paddle's AUP, so it reverts here.

The rewrite below applies the humanizer skill (`.agent/skills/humanizer/SKILL.md`) to every
rewritten clause: plain present-tense statements, no staged openers, no "not just X but Y",
no invented drama around a refund or a card number. Structure borrows from three small/solo
operations that sell directly and name Stripe (or an equivalent processor) in plain language
rather than reseller boilerplate: Buttondown LLC's Terms of Service
(`buttondown.com/legal/terms` — a solo-developer SaaS, per its own public review coverage,
that names Stripe as its payment processor and keeps the "who we are / what we collect / who
we share it with" shape this file already uses), Plausible Analytics' Privacy Policy
(`plausible.io/privacy` — a small team's plain-language controller/processor breakdown,
structured as short named sections rather than a single wall of legal prose), and Gumroad's
refund help article (`gumroad.com/help/article/190-how-do-i-get-a-refund` — for the one-line
"refunds go back to the original payment method" phrasing already used below). No clause here
is copied from any of them; only the shape and plainness are borrowed.

Every rewritten clause gets a `// LAWYER REVIEW` tag in the existing style. The 14-day refund
window and the "a refund ends the founding membership" clause are unchanged — they are policy,
not Paddle-specific wording — and keep their existing tags untouched.

#### `apps/www/convex/seed.ts`
- [ ] Apply the 16 numbered edits below.

**1 — `LEGAL_ENTITY_NAME` comment, `POLICIES_LAST_UPDATED`, processor URL constants.**
```ts
/** The legal entity that operates VexCMS, published as the seller of record in the terms and privacy notice. */
const LEGAL_ENTITY_NAME = "VexCMS LLC";

/** The entity's registered agent address, published in the privacy notice. */
const LEGAL_ENTITY_ADDRESS = "2108 N St, Ste N, Sacramento, CA 95816";

/** "Last updated" on every policy: the date their text last changed. Bump it with any wording change. */
const POLICIES_LAST_UPDATED = Date.UTC(2026, 11, 25);

const STRIPE_PRIVACY_URL = "https://stripe.com/privacy";
```

**2 — `termsBody` doc comment.**
```ts
/** The terms of service: seller minimums plus founding membership. */
```

**3 — `termsBody`, "Purchases and Paddle" heading and its two paragraphs.**
```ts
  heading({ level: 2, text: "Purchases and payment" }),
  // LAWYER REVIEW: seller of record, Stripe as processor
  paragraph(
    `${LEGAL_ENTITY_NAME} sells everything on this site; we're the seller on every order. Stripe processes the payment, including any sales tax the order owes, and your card details go to Stripe, never to us.`,
  ),
  paragraph(
    "Our ",
    link({ url: "/refunds", text: "refund policy" }),
    " explains when you can get your money back.",
  ),
```

**4 — `refundsBody` doc comment.**
```ts
/** The refund policy: the 14-day minimum. */
```

**5 — `refundsBody`, "How to ask for a refund" heading and paragraph.**
```ts
  heading({ level: 2, text: "How to ask for a refund" }),
  // LAWYER REVIEW: refund channel, original payment method
  paragraph(
    "Email ",
    mailto("support@vexcms.dev"),
    " with the email address you bought with. We refund you through Stripe, back to the original payment method.",
  ),
```

**6 — `refundsBody`, "Services" paragraph.**
```ts
  heading({ level: 2, text: "Services" }),
  paragraph(
    "This 14-day policy covers founding membership. Cancellations and refunds for a services project follow the agreement you sign for it.",
  ),
```

**7 — `privacyBody`, "Founding member purchases" heading and paragraph.**
```ts
  heading({ level: 3, text: "Founding member and services payments" }),
  // LAWYER REVIEW: Stripe as payment processor, data received back
  paragraph(
    "Founding membership purchases and services invoices go through Stripe, which collects your payment and billing details as an independent controller under ",
    link({ url: STRIPE_PRIVACY_URL, text: "its own privacy notice" }),
    "; we never see your card details. From Stripe we receive your email address, name, country, and Stripe's customer and payment ids. Your checkout carries your account id to Stripe, and we keep your purchase record tied to your account. If you signed in with GitHub we use that username; otherwise you can enter one before paying. A README display name you choose travels the same way. Deleting your account removes the tie; the purchase record itself stays as long as tax and accounting law requires. We use these to prioritise your bug reports, weight your roadmap votes, honour the free Pro licence, answer support requests and handle refunds. Legal basis: performing our contract with you.",
  ),
```

**8 — `privacyBody`, "Agency clients" heading and paragraph deleted (merged into edit 7).**
```ts
heading({ level: 3, text: "Agency clients" }),
paragraph(
  "Services clients are invoiced through Stripe, which processes the invoice and payment details. Legal basis: performing our contract with you.",
),
```

**9 — `privacyBody`, "Cookies and local storage" checkout-script paragraph deleted.** No checkout
script loads anywhere on the site; the hosted redirect means the buyer leaves vexcms.dev
entirely before any Stripe request fires.
```ts
paragraph(
  "When you open a checkout, Paddle's checkout script (Paddle.js) loads and may set the cookies Paddle needs to run the checkout and prevent fraud. It doesn't load anywhere else on the site. See ",
  link({ url: PADDLE_PRIVACY_URL, text: "Paddle's privacy notice" }),
  ".",
),
```

**10 — `privacyBody`, "Who receives your data" bullet list.**
```ts
  bulletItem("GitHub: signing in with GitHub, as an independent controller"),
  bulletItem("Stripe: purchases and services invoices, as an independent controller"),
  bulletItem("Professional advisers, and authorities where the law requires it"),
```

**11 — Footer block, flat `links` array: `Services` restored after `Admin`.**
```ts
          links: [
            { label: "Features", href: "/features" },
            { label: "Roadmap", href: "/roadmap" },
            { label: "Docs", href: "https://docs.vexcms.dev" },
            { label: "Quickstart", href: "https://docs.vexcms.dev/guides/quickstart/" },
            { label: "Admin", href: "/admin" },
            { label: "Services", href: "/services" },
            { label: "Discussions", href: "https://github.com/VexCMS/vex/discussions" },
            { label: "Newsletter", href: "https://buttondown.com/vexcms" },
            { label: "Sponsor", href: "https://github.com/sponsors/ianyimi" },
            { label: "Buy Me a Coffee", href: "https://buymeacoffee.com/zaye" },
            { label: "Founding", href: "/founding" },
            { label: "Brand", href: "/brand" },
            { label: "npm", href: "https://www.npmjs.com/package/@vexcms/core" },
            { label: "Licence", href: "https://github.com/VexCMS/vex/blob/master/LICENSE" },
            { label: "Terms", href: "/terms" },
            { label: "Refunds", href: "/refunds" },
            { label: "Privacy", href: "/privacy" },
            { label: "Accessibility", href: "/accessibility" },
            { label: "Convex", href: "https://convex.dev" },
          ],
```

**12 — Footer block, `groups` "Product" entry: `Services` restored after `Admin`.**
```ts
            {
              title: "Product",
              links: [
                { label: "Features", href: "/features" },
                { label: "Roadmap", href: "/roadmap" },
                { label: "Docs", href: "https://docs.vexcms.dev" },
                { label: "Quickstart", href: "https://docs.vexcms.dev/guides/quickstart/" },
                { label: "Admin", href: "/admin" },
                { label: "Services", href: "/services" },
              ],
            },
```

**13 — Founding checkout block: `note`, `successBody`, `overCapBody`.**
```ts
          note: "One-time payment. Stripe processes the payment and emails your receipt.",
```
```ts
          successBody:
            "Stripe has emailed your receipt. You can ask for a refund within 14 days, no questions asked.",
```
```ts
          overCapBody:
            "The last founding seat sold just before your payment went through, so we've refunded it in full. Stripe emails you when the refund is processed.",
```

**14 — Founding checkout FAQ, "What are the terms?" answer bullet.**
```ts
                bulletItem(
                  "Stripe processes your payment and collects any sales tax the order owes; your card details go to Stripe, never to us.",
                ),
```

**15 — Services page, `paymentSteps` third step.**
```ts
            {
              // LAWYER REVIEW: services payment and auto-acceptance
              text: `Invoices come directly from ${LEGAL_ENTITY_NAME} through Stripe.`,
            },
```

**16 — `policyDocs`, terms description.**
```ts
      description: "The terms for using vexcms.dev and buying founding membership.",
```

#### `apps/www/next.config.ts`
- [ ] Apply the 3 numbered edits below.

**1 — imports: drop the agency-constants import, keep telemetry's.**
```ts
import { TELEMETRY_HOST } from "./src/db/constants/telemetry"
```

**2 — `async redirects()` removed entirely, including its leading comment.** `headers()` is
followed directly by `rewrites()`; nothing in `nextConfig` redirects `/services` anywhere.

**3 — `async rewrites()`, agency `beforeFiles` entry removed.**
```ts
  async rewrites() {
    return {
      afterFiles: [],
      beforeFiles: [
        {
          destination: "/api/telemetry",
          has: [{ type: "host", value: TELEMETRY_HOST }],
          source: "/:path*",
        },
      ],
      fallback: [],
    }
  },
```

#### `apps/www/src/db/constants/agency.ts`
- [ ] Delete the file.

#### `apps/www/src/db/constants/index.ts`
- [ ] Apply the 2 numbered edits below.

**1 — `agency` re-export removed.**
```ts
import { type Doc, type Id } from "@convex/_generated/dataModel"

export * from "./auth"
export * from "./telemetry"
```

**2 — `POLICY_SLUGS` doc comment.**
```ts
/** Slugs of the three legal documents a seller must publish. Keys and values match: `POLICY_SLUGS.terms` is the stored `slug`. */
```

#### `apps/www/src/lib/metadata.ts`
- [ ] Apply the 2 numbered edits below.

**1 — imports: drop the agency-constants import.** `~/db/constants/agency` is no longer
imported; every other import is unchanged.

**2 — `generatePageMetadata`, `canonicalPath`.**
```ts
    const canonicalPath = props.slug && props.slug !== "home" ? `/${props.slug}` : "/"
```

#### `apps/www/src/app/sitemap.ts`
- [ ] Apply the 2 numbered edits below.

**1 — imports: drop the agency-constants import.**
```ts
import { api } from "@convex/_generated/api"

import { env } from "~/env.mjs"
import { vex } from "~/lib/vex"
```

**2 — `pageEntries` filter.**
```ts
  const pageEntries: MetadataRoute.Sitemap = entries
    .filter((entry) => entry.slug !== "home")
    .map((entry) => ({
      url: `${baseUrl}/${entry.slug}`,
      ...(entry.updatedAt === undefined ? {} : { lastModified: new Date(entry.updatedAt) }),
    }))
```

#### `.agent/docs/product/production-cutover.md`
- [ ] Replace the agency bullet under Part 3, step 7.

**1 — Part 3, step 7's agency sub-bullet.**
```markdown
   - **Agency split removed:** `agency.vexcms.dev` is no longer served. `/services` lives on
     `vexcms.dev` like every other page, with no separate host, DNS record, or footer-link
     drop to manage. Nothing to do here.
```

**Done when:** every `paragraph`/`bulletItem`/comment in `seed.ts` that named Paddle as
reseller or merchant of record instead states Stripe processes the payment and VexCMS LLC is
the seller, the footer's two link arrays both carry `{ label: "Services", href: "/services" }`,
and `/services` no longer redirects off `vexcms.dev`. The most plausible wrong implementation
rewrites only the three policy pages' bodies and misses the founding-checkout block copy
(`note`, `successBody`, `overCapBody`, the FAQ bullet) and the services page's payment step —
those still say "Paddle" live on the rendered `/founding` and `/services` pages even though
`rg paddle apps/www/convex/seed.ts` on the *policy* `RichTextDocument`s alone would look clean.
**Verify:** `pnpm --filter www exec vitest run convex/seed.test.ts src/lib/metadata.test.ts`;
`rg -i "paddle|merchant of record" apps/www/convex/seed.ts` shows only the removal-pending
LAWYER REVIEW tags.

---

### Step 8 — Live in-browser verification [agent]

Why: the changed surface is a real checkout; tests can't prove the redirect round-trip.

#### Browser walkthrough — purchase, decline, over-cap, refund, dispute
- [ ] Terminal: `stripe listen --forward-to localhost:3210/stripe/webhook` (adjust the port to
      the local Convex HTTP actions port), left running for the whole walkthrough. If
      `STRIPE_WEBHOOK_SECRET` isn't already set from `stripe-setup.md` § 3, copy the printed
      `whsec_...` into `pnpm --filter www exec convex env set STRIPE_WEBHOOK_SECRET <value>`.
- [ ] `pnpm --filter www exec convex env set FOUNDING_SEAT_CAP 1` (dev deployment only) so the
      over-cap path is reachable after one purchase. Restore it afterward:
      `pnpm --filter www exec convex env set FOUNDING_SEAT_CAP 30`.
- [ ] Start (or reuse) `next dev` and sign in at `http://localhost:3030/founding`.
- [ ] **Successful purchase:** click "Back as a founding member — $795". Confirm the browser
      redirects to a `checkout.stripe.com` URL (hosted Checkout, no embedded frame, no Stripe.js
      network request on `/founding` itself). Pay with `4242 4242 4242 4242`, any future expiry,
      any CVC, any ZIP/postal code. Confirm the return trip lands back on
      `/founding?session_id=...` showing the success panel, `pnpm --filter www exec convex data
      foundingMembers` shows a row with `status: "active"`, and a card posted to the test
      Discord channel.
- [ ] **Declined card:** repeat checkout with `4000 0000 0000 0002`. Confirm Stripe's own
      Checkout page shows the decline and the browser never returns to `/founding` — no new
      `foundingMembers` row, no Discord card.
- [ ] **Over-cap auto-refund:** with the cap at `1` and the first purchase already `active`,
      complete a second successful purchase with `4242 4242 4242 4242`. Confirm
      `applyStripeEvent` auto-refunds it: the second row lands as `refunded`, the browser shows
      the over-cap message, and Stripe Dashboard → Payments shows that payment intent refunded.
- [ ] **Refund:** `node --env-file=apps/www/.env.local scripts/stripe.mjs refund --env test
      <payment_intent_id>` against the first (still-active) purchase's payment intent. Confirm
      `foundingMembers` flips that row to `refunded`, its README listing (if opted in) is
      removed, and a refund card posts to Discord.
- [ ] **Dispute:** from the Stripe dashboard in test mode, run a new successful payment with
      card `4000 0000 0000 0259` (Stripe's early-fraud-warning test card), then trigger the
      dispute from that payment's detail page, or `stripe trigger charge.dispute.created`
      against the same charge via the CLI. Confirm a dispute card posts to Discord and the
      member's row/listing is hidden (`memberDisputedLabel`) while the dispute is open.
- [ ] **Discord review:** check every card posted above links to
      `dashboard.stripe.com/payments/<pi_...>` (or the dispute equivalent) and its footer shows
      the test-mode marker (the `sk_test_` prefix check), never the live-mode footer.

**Done when:** every row above was run against this local `next dev` session this pass, not
inferred from Step 4–6's unit tests. The most plausible wrong implementation trusts the
browser's own post-redirect state (a client-side "it must have worked, we got the
`session_id`") instead of waiting on the webhook-driven `applyStripeEvent` — so a `next dev`
restart between the redirect and the webhook delivery would still show the success panel with
no `foundingMembers` row underneath. The check that catches it: open `convex data
foundingMembers` immediately after the redirect lands, before `stripe listen`'s forwarded event
is confirmed delivered in its terminal output — a correct implementation's row only appears
once that delivery line prints; a wrong one's doesn't need it at all.
**Verify:** full test-mode purchase on `next dev` with card 4242…: redirect out, pay, return,
member `active`, Discord card posted, refund via `stripe.mjs refund` flips member to
`refunded`.

---

### Step 9 — Manual checklist [agent]

Why: required last group.

#### `.agent/docs/specs/2026-12-25-stripe-checkout-migration/manual-checklist.md`
- [ ] Write the file only after Steps 0–8 are implemented and the Step 8 walkthrough has run
      against the code as it actually shipped — never from this spec's plan. Follow the layout
      in `.omp/skills/dev-spec/references/manual-checklist.md`: a one-paragraph header naming
      `apps/www` and the dev deployment; a `## Setup` section listing the servers to have
      running (`next dev`, `stripe listen --forward-to ...`), the `FOUNDING_SEAT_CAP` override
      and its reset, and the sign-in account; a `## Checks` table (`#`, `Area`, `Steps`,
      `Expected`, `Agent`) with one observable row per behaviour below; a `## Not covered`
      section; and a `## Results` section left for the developer to fill in.
- [ ] Rows must cover, one observable outcome each, at least:
  - test purchase end-to-end
  - declined card stays on Stripe's page
  - refund + listing removal
  - over-cap auto-refund
  - dispute card
  - `/services` back on `vexcms.dev`
  - policies name VexCMS LLC
  - no `paddle.com` request anywhere
  - sitemap/canonical for `/services`
  - live-mode go-live steps (`stripe-setup.md` § live)
- [ ] Every ✅ comes from a row the agent actually ran this session (the Step 8 walkthrough or a
      re-run of it) — never inferred from a passing test. A row not run gets `☐` with the
      reason in parentheses (e.g. "production only", "needs a real email inbox").

**Done when:** the file has one `##Checks` row per bullet above (at minimum), each with an
exact step (URL, click target, command) and an exact expected value, never "works correctly" —
and every `✅` traces to an action actually taken in Step 8, not to a unit test result. The most
plausible wrong implementation marks "dispute card" or "live-mode go-live steps" ✅ because an
earlier Step verified something adjacent (a notify unit test, `stripe-setup.md`'s own existence)
rather than because the agent ran that exact row this session. The check that catches it: cross
every ✅ row against what Step 8's walkthrough actually executed — any ✅ with no matching Step 8
action is wrong and must drop to `☐`.
**Verify:** `manual-checklist.md` written from the code as built; ☐/❌ rows presented.

## Verification

Run after the last step, in order:

1. `pnpm --filter @vexcms/stripe test && pnpm --filter @vexcms/stripe typecheck && pnpm --filter @vexcms/stripe build`
2. `pnpm --filter www exec vitest run convex/founding src/vex/blocks/FoundingCheckout src/lib/csp.test.ts convex/seed.test.ts`
3. `pnpm --filter www typecheck && pnpm --filter www lint`
4. Step 8's live test-mode walk (purchase, decline, refund, over-cap, dispute, Discord cards).
5. The developer's acceptance pass: `manual-checklist.md` (written by Step 9).
