---
status: in-progress
spec_id: 2026-12-09-launch-notifications
touches:
  - apps/www/convex/notify/**
  - apps/www/convex/founding/notify.ts
  - apps/www/convex/founding/listing.ts
  - apps/www/convex/founding/webhook.test.ts
  - apps/www/convex/telemetry/ingest.ts
  - apps/www/convex/telemetry/ingest.test.ts
  - apps/www/convex/crons.ts
  - .agent/env.manifest.md
  - .agent/docs/specs/2026-12-09-launch-notifications/**
  - .agent/docs/product/launch-cross-spec-decisions.md
  - .agent/docs/product/launch-coordination.md
  - .agent/docs/product/backlog.md
  - .agent/docs/product/v0.1.0-final-sprint.md
prompt_version: 1
---

# 2026-12-09-launch-notifications — Tasks

## Step 1 — Discord post helper [agent]
Why: one place owns the Discord contract (env per channel, mentions, retries), so every source posts the same way and nothing blocks a mutation or webhook.
Verify: `pnpm --filter www exec vitest run convex/notify/discord.test.ts`
- [x] `apps/www/convex/notify/discord.ts`: `DISCORD_CHANNELS`, `sendDiscordMessage`, `postDiscordMessage`, `scheduleDiscordMessage`
- [x] `apps/www/convex/notify/adminUrl.ts`
- [x] `apps/www/convex/notify/discord.test.ts`

## Step 2 — PAY events and listings → #sales [agent]
Why: money moved or needs a manual fix; listing names go public and need a look.
Verify: `pnpm --filter www exec vitest run convex/founding`
- [x] `apps/www/convex/founding/notify.ts`: `notifyFoundingEvent` posts; `formatFoundingListingMessage`
- [x] `apps/www/convex/founding/listing.ts`: `saveMemberDetails` schedules the listing post
- [x] `apps/www/convex/founding/webhook.test.ts`: Discord assertions replace the log-line spies; sale, dispute/refund, listing tests

## Step 3 — TEL new project → #telemetry [agent]
Why: adoption signal at launch, without the project ID.
Verify: `pnpm --filter www exec vitest run convex/telemetry/ingest.test.ts`
- [x] `apps/www/convex/telemetry/ingest.ts`: first `telemetryProjects` row schedules the post
- [x] `apps/www/convex/telemetry/ingest.test.ts`

## Step 4 — Daily and weekly digest → #digest [agent]
Why: trends without per-event noise; the weekly one matches the Sunday review.
Verify: `pnpm --filter www exec vitest run convex/notify/digest.test.ts`, `pnpm --filter www typecheck`
- [x] `apps/www/convex/notify/digest.ts`
- [x] `apps/www/convex/crons.ts`: daily 16:00 UTC, weekly Sunday 16:05 UTC
- [x] `apps/www/convex/notify/digest.test.ts`

## Step 5 — Vendor checklist, production tests, records [agent]
Why: most sources are vendor settings, not code; the developer needs exact steps and a test per source.
Verify: read-through; `harness doctor`
- [x] `vendor-setup.md`, `production-tests.md`, `sources.md`
- [x] `.agent/env.manifest.md`: the four Convex vars
- [x] Cross-spec decisions N1–N6; board NOTIFY rows + human queue; backlog entries (lock); final sprint § 8 + the founding sign-in prompt

## Step 6 — Live posts from dev [agent]
Why: prove real Discord delivery before production.
Verify: each post type arrives in `#dev-test`.
- [x] `[dev]` Discord server + `#dev-test` webhook; dev Convex env (`vendor-setup.md` §§ 1–2)
- [ ] `convex run` one `notifyFoundingEvent` per type (sale, dispute, refund, overCapRefundFailed done; four left), `postDigest` day + week (done)
- [ ] A real sandbox purchase on :3030 → sale + listing cards (replaces `simulate`, whose default payload isn't the founding product)
- [x] `ingestCliEvent` via `convex run` → telemetry card

## Step 7 — Production rollout [dev]
Why: notifications must be proven from production.
Verify: `production-tests.md` all ✅.
- [ ] Merge `dev` → `master`; prod Convex env; vendor setup; production tests

## Step 8 — Manual checklist [agent]
Why: the developer's own acceptance pass.
Verify: `manual-checklist.md` exists with ✅/☐ per row.
- [x] Rows: sale/refund/dispute/listing cards and mentions; sandbox footer; no PII; unset env silence; retry/drop; telemetry card; daily/weekly digest; caps and timeouts (unit-tested); regressions (webhook still answers 200 fast, `/founding` success panel)
