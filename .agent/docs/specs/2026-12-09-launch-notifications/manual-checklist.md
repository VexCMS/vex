# Launch notifications — manual checklist

Confirms what www's Convex backend posts to Discord, on the **dev** deployment
(`strong-anteater-637`) against `#dev-test`, before production. Production, vendor sources
(GitHub, UptimeRobot, Gmail) and the per-source production actions are in `production-tests.md`.

Every post is a card: a coloured bar, a title, details, and for Paddle events a footer naming the
Paddle environment (**🧪 Paddle sandbox** on dev). Money and failure cards also @mention you
above the card.

## Setup

- www's `convex dev` running (so dev has the `notify/` functions and crons); `next dev` on :3030
  for the `/founding` rows.
- The Discord server and `#dev-test` webhook from `vendor-setup.md` § 1; dev Convex env:
  `pbpaste | pnpm --filter www exec convex env set DISCORD_WEBHOOK_SALES` (and `_TELEMETRY`,
  `_DIGEST`, all the `#dev-test` URL), `pnpm --filter www exec convex env set DISCORD_MENTION_USER_ID <your id>`.
- Optional digest sources: `GITHUB_DIGEST_TOKEN`; `VERCEL_ANALYTICS_TOKEN_WWW`/`_PROJECT_WWW`
  and `_DOCS` (`vendor-setup.md` § 2).
- Dev `SITE_URL` is set (it is: `convex env list` shows it); `PADDLE_ENV` is `sandbox`.
- Afterwards: remove the `DISCORD_WEBHOOK_*` and `VERCEL_ANALYTICS_*` vars from dev and set
  `#dev-test` to Nothing. While they're set, dev posts a daily digest at 16:00 UTC.

## Checks

| #  | Area | Steps | Expected | Agent |
| -- | ---- | ----- | -------- | ----- |
| 1  | Sale | `pnpm --filter www exec convex run founding/notify:notifyFoundingEvent '{"type":"sale","transactionId":"txn_dev_test","amount":"4900","currency":"USD"}'` | @mention + green card **💰 Founding sale**: **$49.00**, `txn_dev_test`, Paddle · Admin, footer 🧪 Paddle sandbox; your phone pushes | ✅ (2026-12-10, run with `txn_style_check`; Discord accepted it, developer confirmed the card) |
| 2  | Links | Click **Paddle** and **Admin** in row 1's card | Paddle opens the sandbox dashboard's transaction path (a 404 page for the fake ID is fine; the path is what's checked); Admin opens `http://localhost:3030/admin/collections/foundingMembers` | ☐ (needs your Paddle login) |
| 3  | Every founding type | Repeat row 1 with `refund`, `partialRefund`, `dispute`, `disputeWarning`, `disputeReversed`, `overCapRefundFailed`, `emailFetchFailed` (amount `null` for the last two) | one card each: amber refunds, orange disputes, green reversed, red failures; all mention you except `disputeReversed`; the two failures have no amount | ☐ (agent ran `dispute`, `refund`, `overCapRefundFailed`; the other four not yet) |
| 4  | Real sandbox sale | On http://localhost:3030/founding buy with `4242 4242 4242 4242`, enter a display name before paying | a sale card and a grey **📝 Founding listing added** card; neither contains your email or the display name | ☐ |
| 5  | Listing rename | On the success panel save the same name, then a different one | nothing for the same name; **📝 Founding listing renamed** for the new one. More than 3 changes in an hour save but post nothing more | ☐ |
| 6  | Refund | `node --env-file=apps/www/.env.local scripts/paddle.mjs refund --env sandbox <txn from row 4>` | @mention + amber **↩️ Founding refund** card within a few minutes; the listing leaves /founding | ☐ |
| 7  | Webhook speed | During row 4, `scripts/paddle.mjs` notification log for the event | delivered `200` on the first attempt (Discord isn't on the webhook's path) | ☐ |
| 8  | New telemetry project | `pnpm --filter www exec convex run telemetry/ingest:ingestCliEvent '{"schemaVersion":2,"event":"create","machineId":"m","projectId":"manual-check-1","isCi":false,"sentAt":"2026-12-09T12:00:00.000Z","environment":{"vexVersions":{},"nodeVersion":"v22","os":"darwin","arch":"arm64","packageManager":"pnpm","framework":"next"},"outcome":{"status":"ok"}}'`, then the same with `"event":"dev"` | one blurple **🆕 New VexCMS project** card (Open in admin; Event `create` ok, Framework next, Package manager pnpm); nothing for the second; `manual-check-1` appears nowhere | ✅ (2026-12-10, as `notify-style-check`; developer confirmed the card) |
| 9  | Daily digest | `pnpm --filter www exec convex run notify/digest:postDigest '{"period":"day"}'` | blurple **📊 Daily digest · <yesterday>** card: Telemetry \| Founding · 🧪 sandbox, then 🌐 Traffic if Vercel is configured | ✅ (2026-12-10; developer confirmed the layout) |
| 10 | Weekly digest | same with `'{"period":"week"}'` | green **📈 Weekly digest** card: Telemetry \| Founding, GitHub \| npm, then Traffic, Top pages, Top referrers, evenly spaced, numbers with thousands separators | ✅ (2026-12-10, before the polish fixes; re-run after `convex dev` picks them up) |
| 11 | Unset env is silent | `pnpm --filter www exec convex env remove DISCORD_WEBHOOK_TELEMETRY`, repeat row 8 with a new `projectId` | no post; the dashboard's Functions log shows no `postDiscordMessage` run | ☐ |
| 12 | Dead webhook | Delete the `#dev-test` webhook in Discord, repeat row 1 | dev logs show one `discord sales post dropped: HTTP 404`, and no retries are scheduled | ☐ |
| 13 | Crons | Convex dashboard → dev → Schedules → Cron Jobs | `daily digest` (16:00 UTC) and `weekly digest` (Sunday 16:05 UTC) listed | ☐ |
| 14 | Regression: success panel | Row 4's success panel | still goes pending → eligible → listed as before | ☐ |
| 15 | Read the setup docs | `vendor-setup.md`, `production-tests.md` | steps match your accounts; anything unclear → tell NOTIFY | ☐ |

## Not covered

- Vendor sources (GitHub, UptimeRobot, Paddle email, Vercel, Convex spend, Gmail) and everything
  on production: `production-tests.md`. The `#inbox` relay is skipped.
- Retry timings (429 `retry_after`, 1 min / 10 min / 1 h), the 10 s request timeout, the post caps
  (20 new-project posts per hour; 3 listing posts per checkout per hour) and the shortening of
  long paths and referrers: unit tests in `convex/notify/*.test.ts`, `telemetry/ingest.test.ts`
  and `founding/webhook.test.ts`; not reproducible against real Discord on demand.

## Results

- Date, who ran it, ❌ rows with what happened.
