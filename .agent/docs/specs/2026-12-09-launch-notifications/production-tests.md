# Launch notifications — production tests

One real production action per source, and where its notification must arrive. Run after the
merge to `master` has deployed www and its Convex production deployment (`trustworthy-dog-995`),
and after `vendor-setup.md`. Mark each row ✅/❌ with the date; the REVIEW spec re-tests them
against real interactions.

## Setup

- [ ] Merge `dev` → `master`; Vercel runs `convex deploy`, which pushes the notify functions and
      the two digest crons to production.
- [ ] Prod Convex env, with the prod deploy key (the local CLI still links the old account, so a
      bare `--prod` would hit the wrong deployment; see `production-cutover.md`). Copy each value,
      then:

```sh
export CONVEX_DEPLOY_KEY='<prod deploy key from the Convex dashboard>'
pnpm --filter www exec convex data pages --limit 1            # must print a seeded page
pbpaste | pnpm --filter www exec convex env set DISCORD_WEBHOOK_SALES
pbpaste | pnpm --filter www exec convex env set DISCORD_WEBHOOK_TELEMETRY
pbpaste | pnpm --filter www exec convex env set DISCORD_WEBHOOK_DIGEST
pnpm --filter www exec convex env set DISCORD_MENTION_USER_ID <your user id>
pnpm --filter www exec convex env list | cut -d= -f1          # names only
unset CONVEX_DEPLOY_KEY
```

- [ ] Prod `SITE_URL` is `https://vexcms.dev` (the admin links use it).
- [ ] Optional digest sources in prod Convex env: `GITHUB_DIGEST_TOKEN`, and
      `VERCEL_ANALYTICS_TOKEN_WWW`/`_PROJECT_WWW` + `VERCEL_ANALYTICS_TOKEN_DOCS`/`_PROJECT_DOCS`
      (`vendor-setup.md` § 2).
- [ ] Paddle sandbox reaches production: `go-live.md` § 0b (sandbox token on Vercel production,
      destination moved to the prod webhook).

## Tests

Every post from www is a card: a coloured bar, a title, the details, and (for Paddle events) a
footer naming the Paddle environment. Money and failure cards also @mention you above the card.

| #  | Source | Production action | Arrives in | Expected | Result |
| -- | ------ | ----------------- | ---------- | -------- | ------ |
| 1  | PAY sale | Buy on https://vexcms.dev/founding with card `4242 4242 4242 4242` (sandbox) | `#sales`, phone push | @mention, then a green card **💰 Founding sale**: the amount in bold, the `txn_…` ID, **Paddle · Admin** links, footer **🧪 Paddle sandbox**. **Paddle** opens that transaction in the sandbox dashboard; **Admin** opens Founding Members. No name or email anywhere | |
| 2  | PAY listing | On the success panel, enter a display name and save | `#sales` | a grey card **📝 Founding listing added**, "A public name changed on /founding. Review it", no mention; the name is not in it | |
| 3  | PAY refund | `node --env-file=apps/www/.env.local scripts/paddle.mjs refund --env sandbox <txn_id>`; Paddle approves within minutes | `#sales`, push | @mention + amber card **↩️ Founding refund** with the amount; the listing disappears from /founding | |
| 4  | PAY dispute | `scripts/paddle.mjs simulate --type adjustment.created --payload <chargeback.json>` against the transaction from row 1, then a `chargeback_reverse` payload (as in PAY `sandbox-tests.md` row 12) | `#sales` | @mention + orange card **⚠️ Founding dispute opened**, then a green **✅ Founding dispute reversed** card without a mention | |
| 5  | TEL new project | In `~/tmp`, `pnpm create vexcms@alpha notify-test` with telemetry on (the default) | `#telemetry`, push | blurple card **🆕 New VexCMS project** with "Open in admin" and Event `create` ok · Framework · Package manager; the link opens that Telemetry Project. Delete `~/tmp/notify-test` afterwards | |
| 6  | Daily digest | `CONVEX_DEPLOY_KEY=… pnpm --filter www exec convex run notify/digest:postDigest '{"period":"day"}'`; then wait for the 16:00 UTC cron | `#digest` | blurple card **📊 Daily digest · <yesterday>**: 📦 Telemetry and 💰 Founding · 🧪 sandbox side by side, then 🌐 Traffic when the Vercel vars are set; footer with the UTC date | |
| 7  | Weekly digest | same with `'{"period":"week"}'`; then the Sunday 16:05 UTC cron | `#digest` | green card **📈 Weekly digest · <dates>**: Telemetry \| Founding, then 🐙 GitHub \| 📥 npm, then 🌐 Traffic, 🔝 Top pages, ↗️ Top referrers, evenly spaced; any failing source reads _unavailable_ | |
| 8  | UptimeRobot | Monitor www → **Test notification** | `#uptime` + UptimeRobot app push | one DOWN and one UP test message | |
| 9  | UptimeRobot (real) | Add a temporary HTTP monitor on `https://vexcms.dev/notify-test-404` (keyword or status check), wait for its first check, then delete it | `#uptime` | a DOWN alert for the temporary monitor | |
| 10 | GitHub issue | Open issue "NOTIFY test, please ignore" on VexCMS/vex, comment on it, close it | `#github` (opened, closed), `#github-activity` (comment); GitHub Mobile push | three posts in the right channels | |
| 11 | GitHub Discussion | Start a Discussion in General, reply to it, delete it | `#github` (created), `#github-activity` (reply) | two posts | |
| 12 | GitHub PR | In the web editor, edit a typo on a new branch → open a draft PR → close it and delete the branch | `#github` | opened + closed posts | |
| 13 | GitHub star / fork | Unstar and re-star the repo (or star from a second account) | `#github-activity` | a star post | |
| 14 | GitHub release | The next alpha release (changesets publishes a GitHub release) | `#releases` | the release post; press **Publish** if you want followers to get it | |
| 15 | Gmail groups | From a personal address, send one email each to security@, agency@, support@, hello@, business@, billing@ | Gmail labels; push for all six | each lands under its `VexCMS/*` label in Primary. (The `#inbox` relay is skipped; if you add it later, `#inbox` also shows `📧 1 new in VexCMS/Security` and `… VexCMS/Agency`.) | |
| 16 | GitHub security email | Repo → Security → **Report a vulnerability** from a second account (or wait for the first real one) | `GitHub/Security` label, push | the email lands under its label in Primary (no `#inbox` post while the relay is skipped) | |
| 17 | Paddle email backup | The sandbox refund in row 3 | the Paddle account's main inbox (sandbox only emails it) | a refund/adjustment email under `Vendors/Paddle` | |
| 18 | Vercel failed deploy | Optional: push a branch whose build fails (preview deploy) | email → `Vendors/Vercel`, push | "Deployment failed" email | |
| 19 | Convex / Vercel spend | Configuration check: the thresholds in `vendor-setup.md` §§ 6–7 are saved | — | — | |
| 20 | Sponsors / BMC | First real sponsorship or coffee | `GitHub/Sponsors` / `Vendors/BMC`, push | the email lands under its label; adjust the filter if not | |

## Afterwards

- [ ] Remove the dev Convex `DISCORD_WEBHOOK_*` vars (`vendor-setup.md` § 2) and set `#dev-test` to
      Nothing.
- [ ] Point the Paddle sandbox destination back at dev if PAY needs it (`go-live.md` § 0b).
- [ ] Refunded test purchases stay in Founding Members as `refunded`; that's expected.
