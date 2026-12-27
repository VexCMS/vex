# Launch notifications — vendor-side setup

Everything here is done by hand in vendor dashboards; nothing in it is code. Do the sections in
order: the Discord server first, because every other section needs one of its webhook URLs. The
production test for each source is in `production-tests.md`. Sources and fetch dates: `sources.md`.

**Webhook URLs are secrets.** Anyone holding one can post into the channel. They live only in
Convex env (dev and prod deployments), the vendor's own settings (GitHub, UptimeRobot) and the
Apps Script's Script Properties. Never paste one into a tracked file, an issue, a chat or this
repo. To set one without it landing in shell history, copy it and pipe the clipboard:
`pbpaste | pnpm --filter www exec convex env set DISCORD_WEBHOOK_SALES`.

## 1. Discord server

- [ ] Create the server: Discord → **+** → **Create My Own** → **For a club or community**. Name it
      `VexCMS`; upload the brand mark as its icon.
- [ ] **Roles** (Server Settings → Roles):
  - `Maintainer`: give it the permissions you use (View Channels, Manage Channels, Manage Roles,
    Manage Webhooks, Manage Messages, Mention @everyone), **not** Administrator, so channel
    overwrites keep working for future moderators. Assign it to yourself. (As the owner you see
    every channel anyway.)
  - `Founding Member`: no extra permissions, a colour of your choice, "Display separately" on.
    Leave it empty: assigning it needs the buyer's Discord ID, which is backlogged (`backlog.md`
    "Founding Member Discord role").
- [ ] **Categories and channels.** Create them in this order; the right column is who sees them.

  | Category      | Channels                                                                   | Visible to                       |
  | ------------- | -------------------------------------------------------------------------- | -------------------------------- |
  | INFO          | `#welcome`, `#rules`, `#announcements`, `#releases`                        | @everyone                        |
  | COMMUNITY     | `#general`, `#showcase`, `#help` (Forum channel)                           | hidden until you open the server |
  | CONTRIBUTORS  | `#contributing`, `#dev`                                                    | hidden until you open the server |
  | OPS           | `#sales`, `#telemetry`, `#digest`, `#uptime`, `#github`, `#github-activity`, `#inbox`, `#dev-test`, `#discord-updates` | Maintainer only, forever |

  For COMMUNITY, CONTRIBUTORS and OPS: Edit Category → Permissions → `@everyone` → View Channel
  **✕**; for OPS also add `Maintainer` → View Channel **✓**, Read Message History **✓**. Then on each
  channel inside choose **Sync Now** so it inherits the category. Opening the server later means
  flipping View Channel to ✓ on COMMUNITY and CONTRIBUTORS only; OPS never changes.
- [ ] **Community mode** (Server Settings → Enable Community): verified-email verification level,
      scan media from all members, rules channel `#rules`, community updates channel
      `#discord-updates`. Then Edit Channel on `#announcements` and `#releases` → turn on
      **Announcement Channel**, so other servers can Follow them once you open the server. A
      webhook post in an announcement channel is not published to followers on its own: press
      **Publish** on a release message when you want followers to get it (10 per hour per channel).
- [ ] Write `#welcome` and `#rules` now, even briefly; Community mode and the later opening need
      them, and the server is private until then.
- [ ] **Channel webhooks.** For each channel below: Edit Channel → Integrations → Webhooks → New
      Webhook, name it after the source, set the avatar, **Copy Webhook URL**, and put it where the
      right column says straight away.

  | Channel            | Webhook name   | URL goes to                                                          |
  | ------------------ | -------------- | -------------------------------------------------------------------- |
  | `#sales`           | VexCMS sales   | prod Convex env `DISCORD_WEBHOOK_SALES` (§ 2)                        |
  | `#telemetry`       | VexCMS telemetry | prod Convex env `DISCORD_WEBHOOK_TELEMETRY`                        |
  | `#digest`          | VexCMS digest  | prod Convex env `DISCORD_WEBHOOK_DIGEST`                             |
  | `#dev-test`        | VexCMS dev     | dev Convex env, all three `DISCORD_WEBHOOK_*` while testing          |
  | `#uptime`          | UptimeRobot    | UptimeRobot Discord integration (§ 4)                                |
  | `#github`          | GitHub         | GitHub repo webhook A, URL + `/github` (§ 3)                         |
  | `#github-activity` | GitHub activity | GitHub repo webhook B, URL + `/github`                              |
  | `#releases`        | GitHub releases | GitHub repo webhook C, URL + `/github`                              |
  | `#inbox`           | Gmail          | Apps Script property `DISCORD_WEBHOOK_INBOX` (§ 9)                   |

- [ ] **Your user ID**, for the @mention on money and failure posts: User Settings → Advanced →
      Developer Mode on → right-click your name → Copy User ID. It goes in `DISCORD_MENTION_USER_ID`
      on both deployments and in the Apps Script properties. It isn't secret.
- [ ] **Phone alerts.** Discord app → server name → Notifications: server default **Only
      @mentions**. Notification Overrides → **All Messages** for every OPS channel except
      `#dev-test` (set that one to Nothing after § 2's dev test) and `#discord-updates`, and for
      `#releases`. Phone Settings → Notifications → Discord: allowed, with sound. Discord holds
      back mobile pushes while you're active on desktop: User Settings → Notifications → **Push
      Notification Inactive Timeout** → 1 minute.
- [ ] Scaling back later is per channel: set an override to Only @mentions (money and failure
      posts in `#sales` still mention you) or Nothing. No code change.

## 2. Convex env

Optional on every deployment; a channel whose var is unset posts nothing, so preview deployments
stay silent. Values are never printed by the code.

| Var                         | Dev (while testing)    | Prod                       |
| --------------------------- | ---------------------- | -------------------------- |
| `DISCORD_WEBHOOK_SALES`     | `#dev-test` URL        | `#sales` URL               |
| `DISCORD_WEBHOOK_TELEMETRY` | `#dev-test` URL        | `#telemetry` URL           |
| `DISCORD_WEBHOOK_DIGEST`    | `#dev-test` URL        | `#digest` URL              |
| `DISCORD_MENTION_USER_ID`   | your user ID           | your user ID               |
| `DISCORD_NOTIFICATIONS_DISABLED` | `true` to silence dev | unset                 |
| `GITHUB_DIGEST_TOKEN`       | optional               | fine-grained token        |

`GITHUB_DIGEST_TOKEN`: GitHub → Settings → Developer settings → Fine-grained tokens → Generate:
resource owner `VexCMS`, "Public repositories (read-only)", no permissions, 1-year expiry. Without
it the weekly digest's GitHub line usually reads "unavailable": Convex's shared outbound IP uses
up GitHub's 60/hour anonymous limit.

Vercel Web Analytics in the digest (prod only): one **project-scoped** token per site (Account
Tokens → Scope → the team → the project; 12-month expiry), plus the project's name or ID.
`VERCEL_ANALYTICS_TOKEN_WWW` + `VERCEL_ANALYTICS_PROJECT_WWW`, `VERCEL_ANALYTICS_TOKEN_DOCS` +
`VERCEL_ANALYTICS_PROJECT_DOCS`. A site missing either var is left out of the digest. Vercel tokens
are never read-only: a project token can still deploy and edit that one project, so it lives only
in prod Convex env. Calendar the expiry; after it the field reads "unavailable".

- [ ] Dev: `pbpaste | pnpm --filter www exec convex env set DISCORD_WEBHOOK_SALES` (repeat per
      var), then tell the NOTIFY session so it runs the dev posts. Afterwards
      `pnpm --filter www exec convex env remove DISCORD_WEBHOOK_SALES` (and the other two), so dev
      purchases and CLI runs stop posting.
- [ ] Prod: `production-tests.md` § Setup (needs the prod deploy key; the local CLI still links
      the old account).

## 3. GitHub (repo `VexCMS/vex`)

Discord's GitHub-compatible endpoint (`<webhook URL>/github`) renders issues, issue comments,
Discussions and their comments, pull requests and reviews, releases, forks and **Watch** (that's
starring; GitHub's separate `star` event is not rendered). It can't filter by event, so noise is
split across three repo webhooks. Repo-level, not org-level: the org has one public repo, and an
org webhook would also need owner rights for no extra events.

- [ ] Settings → Webhooks → Add webhook, three times. Content type `application/json`, no secret
      (Discord doesn't check it), SSL verification on, "Let me select individual events":

  | Webhook | Payload URL                       | Events                                                                       |
  | ------- | --------------------------------- | ---------------------------------------------------------------------------- |
  | A       | `#github` URL + `/github`          | Issues, Pull requests, Discussions                                          |
  | B       | `#github-activity` URL + `/github` | Issue comments, Discussion comments, Pull request reviews, Pull request review comments, Watches, Forks |
  | C       | `#releases` URL + `/github`        | Releases                                                                     |

- [ ] Each webhook → Recent Deliveries: the `ping` delivery shows a 2xx.
- [ ] GitHub Mobile: install, sign in, Settings → Notifications → push for Participating,
      @mentions, review requests and Security alerts. On the repo: **Watch → Custom** → Issues, Pull
      requests, Releases, Discussions, Security alerts.
- [ ] github.com/settings/notifications: Email for Dependabot alerts on; Actions → "Only notify
      for failed workflows" by email. Repo Settings → Code security: **Private vulnerability
      reporting** on (SECURITY.md points reporters there). Those emails are routed in § 8.

Sponsorships, Dependabot alerts, security advisories and failed workflows can't reach Discord
through `/github` (it doesn't render them); they arrive by email.

## 4. UptimeRobot

- [ ] Integrations & API → **Discord** → Add: the `#uptime` URL, events Down and Up (plus SSL
      expiry). The Discord integration is on the Free plan.
- [ ] Edit each of the four monitors (www, docs, admin, Convex auth) → alert contacts / integrations:
      keep **Mobile app push**, add **Discord**.
- [ ] Update `.agent/docs/specs/2026-11-06-launch-infrastructure/operations.md`: Alert contact
      column → "Mobile app push + Discord #uptime".

Pausing a monitor sends no alert; test with the monitor's **Test notification** (production
tests, row UptimeRobot).

## 5. Paddle

`#sales` already gets every sale, refund and dispute from the webhook. Paddle's own emails are the
backup if that path breaks, plus account mail.

- [ ] Sandbox now, live at Release (`go-live.md`): Developer Tools → **Notifications** → New
      destination → type **Email** → `billing@vexcms.dev`; events `adjustment.created`,
      `adjustment.updated` (refunds and chargebacks) and the payout events. In sandbox Paddle only
      emails the account's main address, so sandbox mail lands there whatever you enter.
- [ ] Account, verification and payout statement mail goes to the account email (`zaye@`); § 8
      routes it.

## 6. Vercel

- [ ] Account Settings → **My Notifications**: Deployment Failed → Email on (web too). Usage /
      spend notifications → Email on. Spend management thresholds and SMS at 100% stay as recorded
      in `operations.md`.
- [ ] No Discord integration exists; a failed production deploy arrives by email (§ 8, pushes).

## 7. Convex

- [ ] Team → Settings → Billing → **Spending limits**: warning threshold (email) and disable
      threshold, as in `production-cutover.md`. Usage emails go to the team's billing address.
- [ ] Function errors and log streams are Pro-only, so nothing alerts on a failing function today.
      `backlog.md` "Convex Pro exception reporting" holds that.

## 8. Gmail (zaye@vexcms.dev)

Gmail on iPhone notifies per account, not per label: All / Primary only / High priority only /
None. So the filters decide what lands in **Primary** (pushes) and what goes to Updates or skips
the inbox (silent). The optional `#inbox` relay (§ 9) would add per-label paging for security and
agency mail; it's skipped for now (developer, 2026-12-10), so those arrive as ordinary Primary pushes.

- [ ] Gmail web → Settings → Inbox: Inbox type **Default**, categories Primary + Updates ticked
      (the "Categorize as" filter action needs them).
- [ ] Gmail app (iPhone) → Settings → zaye@vexcms.dev → Email notifications → **Primary only**.
      Notifications for any other account in the app: your call.
- [ ] Create each filter in Gmail web (Search options → Create filter). Group mail carries a
      `List-ID`, so `list:` matches it; `to:` covers mail where the group address is visible.

  | Label              | Filter (search)                                                                   | Actions                                                   | Push | `#inbox` |
  | ------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------- | ---- | -------- |
  | `VexCMS/Security`  | `list:security.vexcms.dev OR to:security@vexcms.dev`                              | label, never spam, mark important, categorize Primary     | yes  | yes      |
  | `VexCMS/Agency`    | `list:agency.vexcms.dev OR to:agency@vexcms.dev`                                  | label, never spam, mark important, categorize Primary     | yes  | yes      |
  | `VexCMS/Support`   | `list:support.vexcms.dev OR to:support@vexcms.dev`                                | label, never spam, categorize Primary                     | yes  | no       |
  | `VexCMS/Hello`     | `list:hello.vexcms.dev OR to:hello@vexcms.dev`                                    | label, never spam, categorize Primary                     | yes  | no       |
  | `VexCMS/Business`  | `list:business.vexcms.dev OR to:business@vexcms.dev`                              | label, never spam, categorize Primary                     | yes  | no       |
  | `VexCMS/Billing`   | `list:billing.vexcms.dev OR to:billing@vexcms.dev`                                | label, never spam, categorize Primary                     | yes  | no       |
  | `GitHub/Security`  | `from:notifications@github.com (vulnerability OR "security advisory")`            | label, never spam, mark important, categorize Primary     | yes  | yes      |
  | `GitHub/Sponsors`  | `from:github.com sponsor`                                                         | label, categorize Primary                                 | yes  | no       |
  | `GitHub/Dependabot`| `from:notifications@github.com dependabot`                                        | label, categorize Updates                                 | no   | no       |
  | `GitHub/CI`        | `from:notifications@github.com ("Run failed" OR "workflow run")`                  | label, categorize Updates                                 | no   | no       |
  | `Vendors/Vercel`   | `from:vercel.com`                                                                 | label, categorize Primary                                 | yes  | no       |
  | `Vendors/Convex`   | `from:convex.dev`                                                                 | label, categorize Primary                                 | yes  | no       |
  | `Vendors/Paddle`   | `from:paddle.com`                                                                 | label, categorize Primary                                 | yes  | no       |
  | `Vendors/BMC`      | `from:buymeacoffee.com`                                                           | label, categorize Primary                                 | yes  | no       |
  | `Vendors/npm`      | `from:npmjs.com`                                                                  | label, categorize Updates                                 | no   | no       |

- [ ] Tick "Also apply filter to matching conversations" on each, then check the first real
      message of each kind landed under its label; senders and subjects for Sponsors, Dependabot
      and CI mail weren't confirmable from vendor docs, so adjust the search if one misses.
- [ ] Buy Me a Coffee → Settings → Notifications: email on new supporters and memberships on.
- [ ] npm publish emails can't be turned off (an account-safety feature); they're filed silently.

## 9. `#inbox` relay (Google Apps Script) — optional, skipped for now

Skipped (developer, 2026-12-10): security and agency mail already push through Gmail's Primary
category. Add the relay later if a security report or an agency email sits unread too long. The
`#inbox` channel and its webhook in § 1 are only needed then.

Posts "📧 N new in VexCMS/Security: open Gmail" to `#inbox` with an @mention, every 5 minutes, for
the three paging labels. It sends no sender, subject or body, so Discord receives no personal
data and the privacy notice needs no change.

- [ ] script.google.com (signed in as zaye@vexcms.dev) → New project → name it `Discord inbox
      relay` → replace `Code.gs` with:

```js
const RELAY_LABELS = ["VexCMS/Security", "VexCMS/Agency", "GitHub/Security"]
const RELAYED_LABEL = "Relayed"

function relayNewMail() {
  const props = PropertiesService.getScriptProperties()
  const webhookUrl = props.getProperty("DISCORD_WEBHOOK_INBOX")
  const userId = props.getProperty("DISCORD_MENTION_USER_ID")
  const relayed = GmailApp.getUserLabelByName(RELAYED_LABEL) || GmailApp.createLabel(RELAYED_LABEL)
  for (const name of RELAY_LABELS) {
    const label = GmailApp.getUserLabelByName(name)
    if (!label) continue
    const fresh = label
      .getThreads(0, 20)
      .filter((thread) => thread.isUnread() && !thread.getLabels().some((l) => l.getName() === RELAYED_LABEL))
    if (fresh.length === 0) continue
    const response = UrlFetchApp.fetch(webhookUrl, {
      contentType: "application/json",
      method: "post",
      muteHttpExceptions: true,
      payload: JSON.stringify({
        allowed_mentions: userId ? { parse: [], users: [userId] } : { parse: [] },
        content: `${userId ? `<@${userId}> ` : ""}📧 ${fresh.length} new in ${name}: open Gmail`,
      }),
    })
    if (response.getResponseCode() < 300) fresh.forEach((thread) => thread.addLabel(relayed))
  }
}
```

- [ ] Project Settings → Script Properties: `DISCORD_WEBHOOK_INBOX` = the `#inbox` URL,
      `DISCORD_MENTION_USER_ID` = your user ID.
- [ ] Run `relayNewMail` once from the editor and grant the Gmail and external-request
      permissions it asks for.
- [ ] Triggers → Add Trigger → `relayNewMail`, Time-driven, Minutes timer, **Every 5 minutes**.
      A failed post is retried on the next run, because the thread only gets `Relayed` after
      Discord accepts the post.
