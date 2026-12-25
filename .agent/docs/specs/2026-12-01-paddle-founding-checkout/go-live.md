# PAY-8: Go-live runbook (Paddle live account)

Everything so far ran on **sandbox** (see `sandbox-tests.md`). The live account was never touched.
This runbook takes the founding checkout live and follows Paddle's go-live checklist
(developer.paddle.com/build/onboarding/go-live-checklist, fetched 2026-11-30). The developer runs
every step. All `--env live` commands ask for a typed confirmation on a TTY.

Inputs:
- the Convex production deployment `trustworthy-dog-995`, site `https://trustworthy-dog-995.convex.site`.
  Until local dev moves to the new Convex account, every `--prod` command here needs
  `CONVEX_DEPLOY_KEY=<prod key>` in front (`production-cutover.md` Part 2, Convex step 2);
- the Vercel production project for `apps/www`.

## 0. Sandbox audit snapshot (2026-12-02, `scripts/paddle.mjs audit --env sandbox`)

| Check | Sandbox state |
| --- | --- |
| Checkout domain | `vexcms.dev`: approved |
| Default payment link | `https://vexcms.dev/founding` |
| Client tokens | 1 active |
| Destination | `ntfset_01m8t5qq9wd23k138ccz8wh3j4` → dev Convex, 3 events, traffic `all` |
| Catalog | "Founding member" product with 1 active price (founding-1); pro, agency-hub and client-site-licence archived |
| Account default tax mode | `location` (each founding price sets `internal` itself, so tax is included) |
| Onboarding verification | `pending` (sandbox only; the **live** account's verification is what gates go-live) |

## 0b. Phase E first: production on the **sandbox** (final sprint § 7)

Production runs on the sandbox through the review, then switches to live by env at Release (§ 11).

- [ ] Prod Convex env (`--prod`):
  - `PADDLE_ENV sandbox`;
  - the sandbox IDs `PADDLE_FOUNDING_PRODUCT_ID pro_01m8t5n1enc7qbepteea5jdeq4` and
    `PADDLE_FOUNDING_PRICE_ID pri_01m8t5n1jfs3xz417n5f7e7w54`;
  - `FOUNDING_SEAT_CAP 30`;
  - the sandbox runtime key `PADDLE_API_KEY`.
- [ ] Vercel production env: the sandbox `test_…` token and `NEXT_PUBLIC_PADDLE_ENV=sandbox`.
- [ ] `… destination --env sandbox --url https://trustworthy-dog-995.convex.site/paddle/webhook --prod`.
      The script keeps **one** destination per account (it matches on its description), so this
      moves the sandbox destination from dev to prod. To point it back at dev, rerun it without
      `--url`/`--prod`. The secret is the same, so the env on both deployments stays valid.
- [ ] Make one sandbox purchase on vexcms.dev. Check that it reaches the prod webhook and the
      Founding members list, then refund it.

## 1. Live account readiness (Paddle dashboard, live)

- [ ] **Gate (LEGAL L1):** submit verification only after the state confirms the LLC-2 rename and
      Paddle's legal name of record says VexCMS LLC.
- [ ] **Gate (§ 11), reworded after the 2026-12-02 offer change (cross-spec P6):** what's sold is,
      until Pro launches, priority on the buyer's bug reports and 10× roadmap votes, delivered from
      day one; the free Pro licence is a stated thank-you, not the purchase. Confirm two things with
      Paddle in writing:
      - that the Pro promise doesn't make this a pre-order;
      - which tax category applies. The catalog still uses `standard` (downloadable software). A
        support-style product may belong under `professional-services`, which Paddle has to approve.
- [ ] Account verification is complete: business details, identity, and the website review of
      `vexcms.dev`.
- [ ] Domain review is approved for `vexcms.dev`. Paddle checks that the site carries:
  - pricing (the `/founding` page shows the price);
  - Terms, Refund policy and Privacy notice (LEGAL pages in the footer);
  - a product description;
  - a contact (`business@vexcms.dev`).
- [ ] Payout and balance currency settings are in place.

## 2. Live keys (Developer tools → Authentication, live)

- [ ] **Admin key** (local only, `apps/www/.env.local` or a shell var; never committed). Permissions:
      write on `product`, `price`, `adjustment`, `notification_setting`, `notification`,
      `notification_simulation`, `checkout_settings`, `tax_settings`, `balance_currency` and
      `client_token`; read on the rest (`account`, `checkout_domain`, `verification`, `customer`,
      `transaction`, `discount`). Prefix `pdl_live_`.
- [ ] **Runtime key**: `customer.read` + `adjustment.write` only.
      `pnpm --filter www exec convex env set PADDLE_API_KEY --prod` (paste when prompted).
- [ ] **Client-side token** (`live_…`): set `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` and
      `NEXT_PUBLIC_PADDLE_ENV=production` in Vercel production env. Both are in `turbo.json`
      build env, so a cached build is never reused across them.

## 3. Catalog, recreated on live

- [x] `catalog --env live` (2026-12-24): the live account was empty; everything created, then
      `--check` reports "no drift". Live IDs (sandbox → live):

      | Key | Sandbox | Live | Status |
      | --- | --- | --- | --- |
      | founding | `pro_01m8t5n1enc7qbepteea5jdeq4` | `pro_01mans8rb70vf5h0y9tz33fnt0` | active |
      | founding-1 | `pri_01m8t5n1jfs3xz417n5f7e7w54` | `pri_01mans8reytvz2917z2p49224q` | active |
      | founding-2 | `pri_01m8t5n1x21ed2bqkyt4azycd7` | `pri_01mans8rjegjye5v4qqag18pha` | archived |
      | founding-3 | `pri_01m8t5n289t3v16pgftb3rc1cv` | `pri_01mans8rsg86me3g7ycv4tj6mf` | archived |
      | pro | `pro_01m8t5n2hrv6cw1y4vz04dzkjn` | `pro_01mans8s42myz0fkk3h932xve2` | archived |
      | pro-monthly / pro-yearly | `pri_01m8t5n2n81dxshxr3y0vry2jg` / `pri_01m8t5n2ws2m2erpx563aa08nr` | `pri_01mans8s8cxw2tf500x2r9f3wv` / `pri_01mans8sfxyyznq6yheshbcrp3` | archived |
      | agency-hub | `pro_01m8t5n3avqfwfs1dqd8p7hgwm` | `pro_01mans8t05f10ddpbkjnfjffe3` | archived |
      | agency-hub-monthly / -yearly | `pri_01m8t5n3eb4y2ftg0a9a76q7pj` / `pri_01m8t5n3nv9c01tn7r89966dbp` | `pri_01mans8t3n504e331g4xebkcnd` / `pri_01mans8tc0yfpvhxd378mj7byd` | archived |
      | client-site-licence / -volume | `pri_01m8t5n481mhft6drc4cx1kzz6` / `pri_01m8t5n4ggn0m4729g6yht8yp6` | `pri_01mans8v1625wzkhwn9hp62hb5` / `pri_01mans8v8gv64bqtz4a7mgbyq2` | archived |

      No discounts exist in either account. Live settings already matched sandbox: card, PayPal,
      Apple Pay and Bancontact enabled; tax mode `location`; balance currency USD. Client token
      `ctkn_01mansatcq63edvk5wtrw9aq2x` ("vexcms.dev production") created.
- [ ] At Release, `pnpm --filter www exec convex env set --prod`:
  - `PADDLE_ENV production`
  - `PADDLE_FOUNDING_PRODUCT_ID pro_01mans8rb70vf5h0y9tz33fnt0`
  - `PADDLE_FOUNDING_PRICE_ID pri_01mans8reytvz2917z2p49224q`
  - `FOUNDING_SEAT_CAP 30` (D13-1)

## 4. Default payment link

- [ ] `… scripts/paddle.mjs payment-link --env live --url https://vexcms.dev/founding`. Live rejects
      this until `vexcms.dev` is an approved checkout domain.

## 5. Deploy code, then the webhook destination

Order matters. The route must exist before Paddle sends to it, and the secret must be in place
before the first event. Any deploy that adds a required field to an already-seeded block needs
`production-cutover.md` Part 3 step 3 (empty `pages`, deploy, reseed) first, or the schema push
fails.

0. [ ] Delete the sandbox founding rows on prod (`foundingMembers`, `foundingListings`,
   `foundingClaims`, `paddleEvents`) with
   `convex import --table <t> --replace --yes /tmp/empty.jsonl --prod`, so sandbox buyers from the
   review period don't hold live seats.
1. [ ] Deploy Convex prod (`pnpm --filter www exec convex deploy`). This brings the schema
   (`foundingMembers`, `foundingListings`, `paddleEvents`), the `POST /paddle/webhook` route, and the
   `founding/*` functions.
2. [ ] Run `seed:reinit` on prod (P-021). It ships the `founding_checkout` block on `/founding`.
3. [ ] `… scripts/paddle.mjs destination --env live --url https://trustworthy-dog-995.convex.site/paddle/webhook --prod`.
   This creates the live destination with traffic `platform` and pipes the secret into
   `convex env set PADDLE_WEBHOOK_SECRET --prod`. The secret is never printed.
4. [ ] Deploy www to Vercel production with the new env.

The webhook accepts only Paddle's source addresses for `PADDLE_ENV` (fetched from
`GET https://api.paddle.com/ips` or the sandbox API's, never hard-coded) and answers `403` to any
other source, so `PADDLE_ENV production` has to be set before the destination is created.

Until step 4, the page shows `unavailableLabel` wherever the client token is missing, and no checkout can open.

## 6. Live smoke test (real card, then refund)

- [ ] Check that `/founding` on vexcms.dev makes **no** `paddle.com` request before the click, and that the overlay opens on click.
- [ ] Sign in with GitHub first; the member row shows your `userId` (`pnpm --filter www exec
      convex data foundingMembers --prod`).
- [ ] Check DevTools: no CSP violations through a full purchase. The policy was measured on the PAY-7 prod build:
  - `script-src`, `style-src` and `connect-src` allow `cdn` + `sandbox-cdn`;
  - `frame-src` allows `buy` + `sandbox-buy`.

  After go-live you may drop the `sandbox-*` origins from `apps/www/src/lib/csp.ts`. Keep them if you want sandbox previews.
- [ ] Buy one founding seat with your own card. Confirm:
  - the overlay closes into the success panel;
  - `pnpm --filter www exec convex data foundingMembers --prod` shows `active` with an email;
  - Paddle sends the receipt email.
- [ ] Run `… scripts/paddle.mjs notifications --env live`. Expected: delivered, attempts `[200]`.
- [ ] Run `… scripts/paddle.mjs refund --env live <txn>`, wait for approval, then confirm the member shows `refunded`. Live refunds may take
      longer than sandbox's ~1 min.
- [ ] Optional: opt in during the smoke test, check `founding/listing:readme`, and confirm the refund removes the name.

## 7. After launch

- **Price ramp:** `… ramp --env live --to founding-2`, then `convex env set PADDLE_FOUNDING_PRICE_ID <id> --prod`, then
  the seed copy edit and `seed:reinit` (spec decision 10).
- **Opt-out emails:** `founding/listing:removeByEmail` (internal).
- **Failed deliveries:** run `notifications`, then `replay <original ntf_id>`. A replayed notification is never retried.
- **Notifications:** `founding/notify.ts` only logs a JSON line today (the NOTIFY hook). Wire email or Slack there if you want alerts.
