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

# 2026-12-09-launch-notifications — Spec

## Overview

Launch notifications (final sprint § 8, D13-11): a private Discord server is the hub, one channel
per source. www's Convex backend posts its own events (founding sales, refunds, disputes, listing
changes, new telemetry projects, a daily and a weekly digest) as embed cards through channel
webhooks whose URLs live only in Convex env. Everything else (GitHub, UptimeRobot, Paddle,
Vercel, Convex, Sponsors, Buy Me a Coffee, the Workspace groups) is vendor configuration, written
as a checklist in `vendor-setup.md`, with one production test per source in
`production-tests.md`. Sources and fetch dates: `sources.md`.

## Design Decisions

1. **Hub layout.** INFO (public now: `#welcome`, `#rules`, `#announcements`, `#releases`),
   COMMUNITY and CONTRIBUTORS (hidden until the server opens), OPS (Maintainer-only forever:
   `#sales`, `#telemetry`, `#digest`, `#uptime`, `#github`, `#github-activity`, `#dev-test`,
   `#discord-updates`, plus `#inbox` if the relay is ever added). Community mode on now so
   `#announcements`/`#releases` are announcement channels. Why: the server will open to the
   community later and must look finished.
2. **Everything pages at launch.** Every OPS channel's mobile override is "All messages", GitHub
   included, until the developer scales a channel back; scaling back is a Discord setting, not code.
   Why: developer wants to see every interaction during and after launch week.
3. **@mention on money and failure posts.** `sale`, `refund`, `partialRefund`, `dispute`,
   `disputeWarning`, `overCapRefundFailed`, `emailFetchFailed` mention `DISCORD_MENTION_USER_ID`;
   `disputeReversed`, listings, telemetry and digests don't. Discord may resolve no other mention
   (`allowed_mentions`). Why: those keep pushing after `#sales` is set to "Only @mentions".
4. **No personal data in Discord** (cross-spec L3). Cards carry the event type, amount,
   transaction ID, the Paddle transaction link and an admin link. Never a buyer name, email,
   listing display name or telemetry project ID. Why: the privacy notice doesn't name Discord.
5. **Retry, then drop and log.** 429 → retry after Discord's `retry_after`; 5xx, a network error
   or a 10 s timeout → retry after 1 min, 10 min, 1 h; other 4xx (a deleted webhook is 404) → drop
   at once; every drop writes one `console.error` without the URL. Retries are scheduled actions,
   so nothing waits. Mirrors `founding/paddleApi.ts`'s `RETRY_DELAYS_MS` + `retryOrNotify`.
6. **Fire-and-forget.** Mutations call `scheduleDiscordMessage` (schedules `postDiscordMessage`
   only when the channel's env var is set); actions call `sendDiscordMessage` directly. The PAY
   hook `notifyFoundingEvent` stays the single founding entry point (cross-spec P1) and now posts.
   Why: no Discord latency in a mutation or in the Paddle webhook's 5 s window, and no no-op
   actions on deployments without Discord.
7. **Env per deployment.** Convex env `DISCORD_WEBHOOK_SALES`, `DISCORD_WEBHOOK_TELEMETRY`,
   `DISCORD_WEBHOOK_DIGEST`, `DISCORD_MENTION_USER_ID`, all optional; optional digest sources
   `GITHUB_DIGEST_TOKEN` and `VERCEL_ANALYTICS_TOKEN_*`/`VERCEL_ANALYTICS_PROJECT_*` (WWW, DOCS).
   Dev points the webhooks at `#dev-test` only while testing; preview deployments never set them.
   Mirrors `founding/env.ts`'s read-from-env pattern.
8. **Sandbox in the same channels, marked in the card.** Production runs Paddle sandbox until
   Release, so a separate channel would leave `#sales` empty until then. Paddle cards' footer reads
   `🧪 Paddle sandbox` / `Paddle live`; the digest's Founding field title adds `· 🧪 sandbox`.
9. **Listings post on add and rename only.** Re-saving the same name does nothing. Why: the name
   goes public on /founding and needs a look; the card links the admin list instead of quoting it.
10. **Telemetry posts a project's first row only**, as a card with event and outcome, framework,
    package manager, an admin link and a CI footer; red when that first run failed.
11. **Digests.** Daily (16:00 UTC = 08:00 PST) covers yesterday (UTC); weekly (Sunday 16:05 UTC,
    the review day) covers the 7 UTC days before today. One card: Telemetry | Founding, (weekly)
    GitHub | npm, then Vercel Traffic and (weekly) Top pages and Top referrers when configured.
    An empty third column ends each inline row and every section but the last ends with a blank
    line, so sections are evenly spaced. Outside reads run in parallel; a failed source shows
    `_unavailable_`. Project and deployment-day rows carry the anonymized config (up to 512 KB
    each), so the counts page through `by_lastSeenAt`/`by_day` 25 rows per query.
12. **GitHub: three repo webhooks to Discord's `/github` endpoint** (issues/PRs/Discussions →
    `#github`; comments, replies, reviews, stars, forks → `#github-activity`; releases →
    `#releases`). Repo, not org. A styled relay is backlogged (developer, 2026-12-10).
13. **Email on iPhone.** Gmail on iPhone has no per-label push, so filters route push-worthy mail
    to Primary (app set to "Primary only") and the rest to Updates. The `#inbox` Apps Script relay
    is documented but skipped (developer, 2026-12-10).
14. **Production failure alerts are vendor emails** (Vercel failed deploy, Convex/Vercel spend)
    plus UptimeRobot; Convex exception reporting needs Pro and is backlogged pending the Convex
    open-source programme. `#uptime` stays on UptimeRobot's native Discord format (custom webhooks
    are Team-plan only and single-attempt).
15. **Every post is a card** (developer, 2026-12-10): colour by meaning (green money in, amber
    refunds, orange disputes, red manual fixes, grey listings, blurple telemetry and daily digest,
    green weekly digest). A post without an embed keeps link previews off; a post with one never
    sets `SUPPRESS_EMBEDS`, which would hide it.
16. **Caps on publicly triggered posts.** `notify/rateLimits.ts` on the existing rate-limiter
    component: 20 new-project posts per hour across all projects (the telemetry receiver is public
    and accepts 3,000 events an hour), 3 listing posts per checkout per hour (renaming needs only
    the transaction ID). Over a cap the post is skipped; the data is still stored and counted.
17. **Untrusted digest text.** Paths and referrers come from visitors: backticks are dropped,
    values are cut to 60 characters, and every field is cut under Discord's 1,024-character limit,
    so one hostile value can't make Discord reject the whole digest.
18. **Vercel tokens are never read-only.** One project-scoped token per site, 12-month expiry,
    prod Convex env only.

## Out of Scope

- Vercel Account Webhook relay for `deployment.error`, Convex log streams/Sentry (backlog).
- Discord bots, auto-publishing to announcement followers, Linked Roles.
- Styled GitHub notifications through a Convex relay (backlog).
- Assigning the Founding Member role (needs a Discord ID tied to a purchase; backlog) and
  requiring sign-in to buy (separate session; prompt in final sprint § 8).
- Comments on launch posts (HN, Reddit, Product Hunt).
- Buy Me a Coffee and GitHub Sponsors webhooks (email covers them).
- Telemetry receiver errors in Discord (Convex logs).
- The `#inbox` Gmail relay (documented, skipped).

## Implementation

### Step 1 — Discord post helper [agent]

- [x] `apps/www/convex/notify/discord.ts`
- [x] `apps/www/convex/notify/fetchWithTimeout.ts`
- [x] `apps/www/convex/notify/rateLimits.ts`
- [x] `apps/www/convex/notify/adminUrl.ts`
- [x] `apps/www/convex/notify/discord.test.ts`

#### apps/www/convex/notify/discord.ts

```ts
import type { Infer } from "convex/values"

import { v } from "convex/values"

import type { ActionCtx, MutationCtx } from "../_generated/server"

import { internal } from "../_generated/api"
import { internalAction } from "../_generated/server"
import { fetchWithTimeout } from "./fetchWithTimeout"
import { notifyRateLimiter, type NotifyRateLimitName } from "./rateLimits"

/** Each Discord channel www posts to, mapped to the Convex env var holding that channel's webhook URL. */
export const DISCORD_CHANNELS = {
  digest: "DISCORD_WEBHOOK_DIGEST",
  sales: "DISCORD_WEBHOOK_SALES",
  telemetry: "DISCORD_WEBHOOK_TELEMETRY",
} as const

/** Delay before each retry of a post Discord rate-limited or failed to accept: 1 min, 10 min, 1 h. */
const RETRY_DELAYS_MS = [60_000, 600_000, 3_600_000] as const

/** Discord's `SUPPRESS_EMBEDS` message flag: links stay links instead of unfurling into previews. Never set on a post that carries its own embed, which the flag would hide. */
const SUPPRESS_EMBEDS_FLAG = 1 << 2

/** Card bar colours shared by every post (Discord's own palette). */
export const DISCORD_COLORS = {
  amber: 0xfee75c,
  blurple: 0x5865f2,
  green: 0x57f287,
  grey: 0x99aab5,
  orange: 0xe67e22,
  red: 0xed4245,
} as const

/** Convex validator for one Discord embed card: coloured bar, title, then optional text, labelled fields and footer. */
export const discordEmbedValidator = v.object({
  color: v.number(),
  description: v.optional(v.string()),
  fields: v.optional(v.array(v.object({ inline: v.boolean(), name: v.string(), value: v.string() }))),
  footer: v.optional(v.object({ text: v.string() })),
  timestamp: v.string(),
  title: v.string(),
})

/** One Discord embed card. */
export type DiscordEmbed = Infer<typeof discordEmbedValidator>

/** Convex validator for one Discord post: the channel, its text and/or embed, and whether it @mentions the developer. */
export const discordMessageValidator = v.object({
  attempt: v.optional(v.number()),
  channel: v.union(v.literal("digest"), v.literal("sales"), v.literal("telemetry")),
  content: v.optional(v.string()),
  embed: v.optional(discordEmbedValidator),
  mention: v.optional(v.boolean()),
})

/** One Discord post: `content`, `embed` or both. `attempt` counts retries and is set only by the retry path. */
export type DiscordMessage = Infer<typeof discordMessageValidator>

/**
 * Posts one message to a Discord channel through the channel's webhook, from
 * an action. A channel whose env var is unset posts nothing, which keeps dev
 * and preview deployments silent until their env points somewhere. A post
 * without an embed suppresses link previews. Discord may resolve no mention
 * except `DISCORD_MENTION_USER_ID`, which `mention: true` prepends when set.
 * A 429 is retried after Discord's `retry_after`; a 5xx or a network error
 * after 1 min, 10 min and 1 h, each retry scheduled as
 * {@link postDiscordMessage}. Any other 4xx (a deleted webhook answers 404)
 * and the last failed retry drop the post with one `console.error` line,
 * which never contains the webhook URL.
 *
 * @param props.ctx - The calling action's context, used to schedule retries.
 * @param props.message - What to post, and where.
 */
export async function sendDiscordMessage(props: { ctx: ActionCtx; message: DiscordMessage }): Promise<void> {
  const { message } = props
  const webhookUrl = process.env[DISCORD_CHANNELS[message.channel]]
  if (!webhookUrl) {
    return
  }
  const mentionUserId = message.mention ? process.env.DISCORD_MENTION_USER_ID : undefined
  const content = [mentionUserId ? `<@${mentionUserId}>` : "", message.content ?? ""].filter(Boolean).join(" ")
  const url = new URL(webhookUrl)
  url.searchParams.set("wait", "true")
  const attempt = message.attempt ?? 0

  let failure: string
  let retryAfterMs: number | undefined
  try {
    const response = await fetchWithTimeout({
      init: {
        body: JSON.stringify({
          allowed_mentions: mentionUserId ? { parse: [], users: [mentionUserId] } : { parse: [] },
          ...(content ? { content } : {}),
          ...(message.embed ? { embeds: [message.embed] } : { flags: SUPPRESS_EMBEDS_FLAG }),
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
      },
      url,
    })
    if (response.ok) {
      return
    }
    if (response.status !== 429 && response.status < 500) {
      console.error(`discord ${message.channel} post dropped: HTTP ${response.status}`)
      return
    }
    failure = `HTTP ${response.status}`
    retryAfterMs = response.status === 429 ? await readRetryAfterMs(response) : undefined
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error)
  }

  const delay = RETRY_DELAYS_MS[attempt]
  if (delay === undefined) {
    console.error(`discord ${message.channel} post dropped after ${attempt + 1} attempts: ${failure}`)
    return
  }
  await props.ctx.scheduler.runAfter(retryAfterMs ?? delay, internal.notify.discord.postDiscordMessage, {
    ...message,
    attempt: attempt + 1,
  })
}

/**
 * Reads how long Discord asked us to wait after a 429: the body's
 * `retry_after` (seconds), else the `Retry-After` header.
 *
 * @param response - The 429 response.
 * @returns Milliseconds to wait, at least 1 s; `undefined` when neither is readable.
 */
async function readRetryAfterMs(response: Response): Promise<number | undefined> {
  const body: unknown = await response.json().catch(() => null)
  const fromBody = typeof body === "object" && body !== null && "retry_after" in body ? Number(body.retry_after) : Number.NaN
  const seconds = Number.isFinite(fromBody) ? fromBody : Number(response.headers.get("retry-after") ?? Number.NaN)
  return Number.isFinite(seconds) ? Math.max(1000, Math.ceil(seconds * 1000)) : undefined
}

/**
 * {@link sendDiscordMessage} as a schedulable function, for
 * {@link scheduleDiscordMessage} and for retries.
 */
export const postDiscordMessage = internalAction({
  args: discordMessageValidator,
  returns: v.null(),
  handler: async (ctx, args) => {
    await sendDiscordMessage({ ctx, message: args })
    return null
  },
})

/**
 * Schedules {@link postDiscordMessage} from a mutation, fire-and-forget, so a
 * slow or failing Discord never holds up the mutation or the webhook response
 * around it. Schedules nothing while the channel's env var is unset, so
 * deployments without Discord don't run a no-op action per event. With
 * `rateLimit`, a post over that {@link notifyRateLimiter} cap is skipped.
 *
 * @param props.ctx - The calling mutation's context.
 * @param props.message - What to post, and where.
 * @param props.rateLimit - The cap to spend, and its key when it is per resource.
 */
export async function scheduleDiscordMessage(props: {
  ctx: MutationCtx
  message: DiscordMessage
  rateLimit?: { key?: string; name: NotifyRateLimitName }
}): Promise<void> {
  if (!process.env[DISCORD_CHANNELS[props.message.channel]]) {
    return
  }
  if (props.rateLimit) {
    const { ok } = await notifyRateLimiter.limit(props.ctx, props.rateLimit.name, props.rateLimit.key === undefined ? {} : { key: props.rateLimit.key })
    if (!ok) {
      return
    }
  }
  await props.ctx.scheduler.runAfter(0, internal.notify.discord.postDiscordMessage, props.message)
}
```

#### apps/www/convex/notify/fetchWithTimeout.ts

```ts
/** How long one outbound notify or digest request may take before it counts as failed. */
export const FETCH_TIMEOUT_MS = 10_000

/**
 * `fetch` that aborts after {@link FETCH_TIMEOUT_MS}, so a hung request
 * fails (and is retried or reported) instead of holding the action until
 * Convex stops it.
 *
 * @param props.url - The request URL.
 * @param props.init - Request options; any `signal` is replaced.
 * @returns The response.
 * @throws The abort reason (`timed out after 10s`) on a timeout, or the network error.
 */
export async function fetchWithTimeout(props: { init?: RequestInit; url: string | URL }): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error(`timed out after ${FETCH_TIMEOUT_MS / 1000}s`)), FETCH_TIMEOUT_MS)
  try {
    return await fetch(props.url, { ...props.init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}
```

#### apps/www/convex/notify/rateLimits.ts

```ts
import { HOUR, RateLimiter } from "@convex-dev/rate-limiter"

import { components } from "../_generated/api"

/** Names of the caps on posts that public traffic can trigger. */
export const NOTIFY_RATE_LIMIT_NAMES = {
  foundingListingPost: "notifyFoundingListingPost",
  newProjectPost: "notifyNewProjectPost",
} as const

/** One of {@link NOTIFY_RATE_LIMIT_NAMES}. */
export type NotifyRateLimitName = (typeof NOTIFY_RATE_LIMIT_NAMES)[keyof typeof NOTIFY_RATE_LIMIT_NAMES]

/**
 * Caps posts that anyone can trigger, so a script can't flood a channel that
 * pushes to the developer's phone. Over a cap the post is skipped; the event
 * itself is still stored and still counted in the digest.
 *
 * - `newProjectPost`: 20 `#telemetry` new-project posts per hour, across all
 *   projects (the receiver is public and accepts thousands of events an hour).
 * - `foundingListingPost`: 3 `#sales` listing posts per hour per transaction
 *   (renaming needs only the transaction ID).
 */
export const notifyRateLimiter = new RateLimiter(components.rateLimiter, {
  [NOTIFY_RATE_LIMIT_NAMES.foundingListingPost]: { kind: "fixed window", period: HOUR, rate: 3 },
  [NOTIFY_RATE_LIMIT_NAMES.newProjectPost]: { kind: "fixed window", period: HOUR, rate: 20 },
})
```

#### apps/www/convex/notify/adminUrl.ts

```ts
/**
 * Builds an absolute link into www's admin panel, for a collection's list or
 * one of its documents, from the deployment's `SITE_URL`.
 *
 * @param props.collection - The collection slug.
 * @param props.id - A document ID; omit for the list.
 * @returns The URL, or `null` when `SITE_URL` is unset.
 */
export function adminUrl(props: { collection: string; id?: string }): null | string {
  const siteUrl = process.env.SITE_URL
  if (!siteUrl) {
    return null
  }
  const path = props.id ? `/admin/collections/${props.collection}/${props.id}` : `/admin/collections/${props.collection}`
  return new URL(path, siteUrl).toString()
}
```

#### apps/www/convex/notify/discord.test.ts

```ts
// @vitest-environment edge-runtime
import { expectConsole } from "@vexcms/test-utils/consoleGuard"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { createConvexTest } from "~/testing/createConvexTest"
import { system } from "~/vexcms/api"

import { internal } from "../_generated/api"

const SALES_WEBHOOK = "https://discord.test/api/webhooks/1/sales-token"

function discordFetch(...responses: (() => Response)[]) {
  const fetchMock = vi.fn(async (_url: URL, _init: RequestInit) => (responses.shift() ?? (() => new Response("{}", { status: 200 })))())
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

function postedBodies(fetchMock: ReturnType<typeof discordFetch>) {
  return fetchMock.mock.calls.map(([url, init]) => ({ body: JSON.parse(String(init.body)) as unknown, url: String(url) }))
}

describe("postDiscordMessage", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("posts the content with link previews off and no mention Discord may resolve", async () => {
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "💰 Founding sale" })

    expect(postedBodies(fetchMock)).toEqual([
      {
        body: { allowed_mentions: { parse: [] }, content: "💰 Founding sale", flags: 4 },
        url: `${SALES_WEBHOOK}?wait=true`,
      },
    ])
  })

  it("mentions DISCORD_MENTION_USER_ID only when the post asks for it", async () => {
    vi.stubEnv("DISCORD_MENTION_USER_ID", "4242")
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "⚠️ dispute", mention: true })
    await t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "✅ reversed" })

    expect(postedBodies(fetchMock).map((call) => call.body)).toEqual([
      { allowed_mentions: { parse: [], users: ["4242"] }, content: "<@4242> ⚠️ dispute", flags: 4 },
      { allowed_mentions: { parse: [] }, content: "✅ reversed", flags: 4 },
    ])
  })

  it("posts without a mention when DISCORD_MENTION_USER_ID is unset", async () => {
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "⚠️ dispute", mention: true })

    expect(postedBodies(fetchMock)[0]?.body).toEqual({ allowed_mentions: { parse: [] }, content: "⚠️ dispute", flags: 4 })
  })

  it("posts nothing while the channel's webhook env var is unset", async () => {
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.notify.discord.postDiscordMessage, { channel: "telemetry", content: "🆕 New VexCMS project" })

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("retries a 429 after Discord's retry_after, then posts once", async () => {
    const fetchMock = discordFetch(() => new Response(JSON.stringify({ global: false, retry_after: 2.5 }), { status: 429 }))
    const t = createConvexTest()
    const now = Date.now()

    await t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "💰 Founding sale" })
    const [retry] = await t.run((ctx) => system.find({ ctx, table: "_scheduled_functions" }))
    expect(retry?.scheduledTime).toBe(now + 2500)

    await t.finishAllScheduledFunctions(vi.runAllTimers)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("retries a 5xx or network error after 1 min, 10 min and 1 h, then drops the post with one error line", async () => {
    expectConsole("error", "discord sales post dropped after 4 attempts: HTTP 502")
    const fetchMock = discordFetch(
      () => new Response("Bad Gateway", { status: 502 }),
      () => {
        throw new TypeError("fetch failed")
      },
      () => new Response("Bad Gateway", { status: 502 }),
      () => new Response("Bad Gateway", { status: 502 }),
    )
    const t = createConvexTest()
    const now = Date.now()

    await t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "💰 Founding sale" })
    const [firstRetry] = await t.run((ctx) => system.find({ ctx, table: "_scheduled_functions" }))
    expect(firstRetry?.scheduledTime).toBe(now + 60_000)

    await t.finishAllScheduledFunctions(vi.runAllTimers)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it("drops a post Discord refuses with a 4xx at once, without retrying", async () => {
    expectConsole("error", "discord sales post dropped: HTTP 404")
    const fetchMock = discordFetch(() => new Response(JSON.stringify({ code: 10015, message: "Unknown Webhook" }), { status: 404 }))
    const t = createConvexTest()

    await t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "💰 Founding sale" })
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(`${SALES_WEBHOOK}?wait=true`)
  })

  it("treats a post Discord doesn't answer within 10 s as a network error and retries it after 1 min", async () => {
    const fetchMock = discordFetch()
    fetchMock.mockImplementationOnce(async (_url, init) => {
      const { promise, reject } = Promise.withResolvers<Response>()
      init.signal?.addEventListener("abort", () => reject(init.signal?.reason))
      return promise
    })
    const t = createConvexTest()
    const now = Date.now()

    const posting = t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "💰 Founding sale" })
    await vi.advanceTimersByTimeAsync(10_000)
    await posting
    const [retry] = await t.run((ctx) => system.find({ ctx, table: "_scheduled_functions" }))
    expect(retry?.scheduledTime).toBe(now + 10_000 + 60_000)

    await t.finishAllScheduledFunctions(vi.runAllTimers)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
```

Verify: `pnpm --filter www exec vitest run convex/notify/discord.test.ts`

### Step 2 — PAY events and listings → #sales [agent]

- [x] `apps/www/convex/founding/notify.ts` (rewritten)
- [x] `apps/www/convex/founding/listing.ts` (2 edits)
- [x] `apps/www/convex/founding/webhook.test.ts`

#### apps/www/convex/founding/notify.ts

```ts
import type { FoundingNotification, PaddleEnvironment } from "@vexcms/paddle/server"

import { TABLE_SLUG_FOUNDING_LISTINGS, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { v } from "convex/values"

import type { DiscordEmbed } from "../notify/discord"

import { internalAction } from "../_generated/server"
import { adminUrl } from "../notify/adminUrl"
import { DISCORD_COLORS, sendDiscordMessage } from "../notify/discord"
import { readFoundingEnv } from "./env"
import { foundingNotificationValidator } from "./validators"

/** Paddle dashboard origin per environment. */
const PADDLE_DASHBOARD_URLS: Record<PaddleEnvironment, string> = {
  production: "https://vendors.paddle.com",
  sandbox: "https://sandbox-vendors.paddle.com",
}

/** Each founding notification's card title and bar colour: green money in, amber money out, orange disputes, red manual fixes. */
const FOUNDING_NOTIFICATION_STYLES: Record<FoundingNotification["type"], { color: number; title: string }> = {
  dispute: { color: DISCORD_COLORS.orange, title: "⚠️ Founding dispute opened" },
  disputeReversed: { color: DISCORD_COLORS.green, title: "✅ Founding dispute reversed" },
  disputeWarning: { color: DISCORD_COLORS.orange, title: "⚠️ Founding dispute warning" },
  emailFetchFailed: { color: DISCORD_COLORS.red, title: "🚨 Buyer email lookup failed: copy it from Paddle" },
  overCapRefundFailed: { color: DISCORD_COLORS.red, title: "🚨 Over-cap refund failed: refund it in Paddle" },
  partialRefund: { color: DISCORD_COLORS.amber, title: "↩️ Founding partial refund" },
  refund: { color: DISCORD_COLORS.amber, title: "↩️ Founding refund" },
  sale: { color: DISCORD_COLORS.green, title: "💰 Founding sale" },
}

/**
 * The #sales card when a founding member's public listing name is added or
 * changed, so the developer can check it on the admin list. The name itself
 * stays out of Discord.
 *
 * @param props.change - Whether the listing is new or renamed.
 * @returns The card.
 */
export function formatFoundingListingEmbed(props: { change: "added" | "renamed" }): DiscordEmbed {
  const reviewUrl = adminUrl({ collection: TABLE_SLUG_FOUNDING_LISTINGS })
  return {
    color: DISCORD_COLORS.grey,
    description: reviewUrl ? `A public name changed on /founding. [Review it](${reviewUrl})` : "A public name changed on /founding.",
    footer: paddleFooter(),
    timestamp: new Date().toISOString(),
    title: `📝 Founding listing ${props.change}`,
  }
}

/**
 * The #sales card for one founding notification: titled and coloured by type,
 * the amount in bold, the transaction ID, and links to the Paddle transaction
 * and the admin's founding members list. No buyer name and no email, ever.
 */
function formatFoundingEmbed(notification: FoundingNotification): DiscordEmbed {
  const environment = readFoundingEnv().paddleEnvironment
  const amount = formatPaddleAmount(notification)
  const links = formatLinks([
    ["Paddle", environment ? `${PADDLE_DASHBOARD_URLS[environment]}/transactions-v2/${notification.transactionId}` : null],
    ["Admin", adminUrl({ collection: TABLE_SLUG_FOUNDING_MEMBERS })],
  ])
  return {
    ...FOUNDING_NOTIFICATION_STYLES[notification.type],
    description: [amount ? `**${amount}**` : "", `\`${notification.transactionId}\``, links].filter(Boolean).join("\n"),
    footer: paddleFooter(),
    timestamp: new Date().toISOString(),
  }
}

/** Joins `[label](url)` links, skipping any whose URL is `null`. */
function formatLinks(links: [label: string, url: null | string][]): string {
  return links.flatMap(([label, url]) => (url ? [`[${label}](${url})`] : [])).join(" · ")
}

/**
 * Formats a Paddle amount, which arrives in the currency's lowest
 * denomination (`"4900"` USD → `$49.00`; `"4900"` JPY → `¥4,900`).
 *
 * @returns The formatted amount, or `null` when the amount or currency is missing.
 */
function formatPaddleAmount(props: { amount: null | string; currency: null | string }): null | string {
  if (props.amount === null || props.currency === null) {
    return null
  }
  const format = new Intl.NumberFormat("en-US", { currency: props.currency, style: "currency" })
  return format.format(Number(props.amount) / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2))
}

/** The card footer naming the Paddle environment, so sandbox purchases never read as real money. */
function paddleFooter(): DiscordEmbed["footer"] {
  const environment = readFoundingEnv().paddleEnvironment
  return { text: environment === "sandbox" ? "🧪 Paddle sandbox" : environment === "production" ? "Paddle live" : "Paddle not configured" }
}

/**
 * The NOTIFY hook for founding sales, refunds and disputes. Scheduled
 * fire-and-forget by `applyPaddleEvent` and the Paddle API retries, never
 * awaited by the webhook. It receives only the event type, transaction ID and
 * amount (never a buyer's name or email) and posts them to #sales as a card,
 * @mentioning the developer for everything except a reversed dispute.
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

#### apps/www/convex/founding/listing.ts

Two edits; everything not shown is unchanged.

**1 — imports.** Beside the `./lookup` import: `scheduleDiscordMessage` from `../notify/discord`,
`NOTIFY_RATE_LIMIT_NAMES` from `../notify/rateLimits`, `formatFoundingListingEmbed` from `./notify`.

**2 — `saveMemberDetails`'s listing block** (and one JSDoc sentence about the post):

```ts
  if (details.listingName) {
    const [listing] = await findListings({ ctx, transactionId })
    if (listing?.displayName === details.listingName) {
      return
    }
    if (listing) {
      await update({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_LISTINGS,
        ctx,
        data: { displayName: details.listingName },
        id: listing._id,
      })
    } else {
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_LISTINGS,
        ctx,
        data: { displayName: details.listingName, transactionId },
      })
    }
    await scheduleDiscordMessage({
      ctx,
      message: { channel: "sales", embed: formatFoundingListingEmbed({ change: listing ? "renamed" : "added" }) },
      rateLimit: { key: transactionId, name: NOTIFY_RATE_LIMIT_NAMES.foundingListingPost },
    })
  }
```

#### apps/www/convex/founding/webhook.test.ts

`SALES_WEBHOOK`, zod body schemas and a `salesPosts` helper (each card as `{ color, description,
footer, mention, title }`) at the top. The email-lookup and over-cap tests read the `#sales` cards
from the stubbed `fetch`. New tests: a sandbox sale (exact card, mention, no email or listing
name), the production dispute → reversed → refund sequence (exact cards, reversed without a
mention), listing add / same name / rename, and the 3-per-hour listing cap. See the file.

Verify: `pnpm --filter www exec vitest run convex/founding`

### Step 3 — TEL new project → #telemetry [agent]

- [x] `apps/www/convex/telemetry/ingest.ts` (2 edits)
- [x] `apps/www/convex/telemetry/ingest.test.ts` (new describe)

#### apps/www/convex/telemetry/ingest.ts

**1 — imports:** `adminUrl` from `../notify/adminUrl`; `DISCORD_COLORS`, `scheduleDiscordMessage`
from `../notify/discord`; `NOTIFY_RATE_LIMIT_NAMES` from `../notify/rateLimits`.

**2 — `ingestCliEvent`'s create branch** (and one JSDoc sentence: a project's first row schedules
a `#telemetry` card, never with the project ID):

```ts
            const id = await create({
        access: { bypass: true },
        collection: TABLE_SLUG_TELEMETRY_PROJECTS,
        ctx,
        data: patch,
      })
      const link = adminUrl({ collection: TABLE_SLUG_TELEMETRY_PROJECTS, id })
      await scheduleDiscordMessage({
        ctx,
        message: {
          channel: "telemetry",
          embed: {
            color: outcome.status === "failed" ? DISCORD_COLORS.red : DISCORD_COLORS.blurple,
            ...(link ? { description: `[Open in admin](${link})` } : {}),
            fields: [
              { inline: true, name: "Event", value: `\`${event.event}\` ${outcome.status}` },
              { inline: true, name: "Framework", value: event.environment.framework },
              { inline: true, name: "Package manager", value: event.environment.packageManager },
            ],
            ...(event.isCi ? { footer: { text: "Ran in CI" } } : {}),
            timestamp: new Date().toISOString(),
            title: "🆕 New VexCMS project",
          },
        },
        rateLimit: { name: NOTIFY_RATE_LIMIT_NAMES.newProjectPost },
      })
```

#### apps/www/convex/telemetry/ingest.test.ts

A `new project notification` describe (fake timers, `DISCORD_WEBHOOK_TELEMETRY` + `SITE_URL`
stubbed): a `create` then a `dev` event for one project post exactly one card (pinned field by
field, no project ID); 25 new projects in an hour post 20 cards and store 25 rows.

Verify: `pnpm --filter www exec vitest run convex/telemetry/ingest.test.ts`

### Step 4 — Daily and weekly digest → #digest [agent]

- [x] `apps/www/convex/notify/digest.ts`
- [x] `apps/www/convex/crons.ts`
- [x] `apps/www/convex/notify/digest.test.ts`

#### apps/www/convex/notify/digest.ts

```ts
import type { Infer } from "convex/values"

import { FOUNDING_MEMBER_STATUSES, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { v } from "convex/values"
import * as z from "zod"

import { TABLE_SLUG_TELEMETRY_DEPLOYMENT_DAYS, TABLE_SLUG_TELEMETRY_PROJECTS } from "~/db/constants"
import { find } from "~/vexcms/api"

import type { DiscordEmbed } from "./discord"

import { internal } from "../_generated/api"
import { internalAction, internalQuery } from "../_generated/server"
import { readFoundingEnv } from "../founding/env"
import { countSeatsTaken } from "../founding/seats"
import { DISCORD_CHANNELS, DISCORD_COLORS, sendDiscordMessage } from "./discord"
import { fetchWithTimeout } from "./fetchWithTimeout"

const DAY_MS = 86_400_000

/** How many UTC days each digest covers. */
const DIGEST_PERIOD_DAYS = { day: 1, week: 7 } as const

/**
 * Telemetry rows per digest page. Project and deployment-day rows carry the
 * anonymized config (up to 512 KB each), so the digest pages through them
 * instead of reading a whole window in one query.
 */
const DIGEST_PAGE_SIZE = 25

/** Discord rejects a whole embed whose field value is longer than this. */
const DISCORD_FIELD_VALUE_MAX = 1024

/** Longest visitor-supplied value (a page path, a referrer) shown in the digest. */
const INLINE_VALUE_MAX = 60

const GITHUB_REPO = "VexCMS/vex"
const NPM_PACKAGES = ["@vexcms/core", "create-vexcms"] as const

const githubRepoSchema = z.object({ forks_count: z.number(), open_issues_count: z.number(), stargazers_count: z.number() })
const npmDownloadsSchema = z.object({ downloads: z.number() })

/**
 * The Vercel projects whose Web Analytics the digest reads. Each needs a
 * project-scoped token (`VERCEL_ANALYTICS_TOKEN_<KEY>`) and its project name
 * or ID (`VERCEL_ANALYTICS_PROJECT_<KEY>`) in Convex env; a site missing
 * either is left out.
 */
const VERCEL_SITES = [
  { key: "WWW", label: "vexcms.dev" },
  { key: "DOCS", label: "docs" },
] as const

const vercelCountSchema = z.object({ data: z.object({ pageviews: z.number(), visitors: z.number() }) })
const vercelTopSchema = z.object({ data: z.array(z.record(z.string(), z.unknown())) })

/** A configured {@link VERCEL_SITES} entry with its credentials. */
interface VercelSite {
  label: string
  project: string
  token: string
}

/** `**3** new projects` / `**1,234** views`: the bolded count with its noun in the right number. */
function count(value: number, singular: string, plural = `${singular}s`): string {
  return `**${value.toLocaleString("en-US")}** ${value === 1 ? singular : plural}`
}

/**
 * GETs JSON from a stats API.
 *
 * @throws `HTTP <status>` on a non-2xx answer, the timeout, or the network error.
 */
async function getJson(props: { headers?: Record<string, string>; url: string | URL }): Promise<unknown> {
  const response = await fetchWithTimeout({ init: { headers: props.headers }, url: props.url })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }
  return response.json()
}

/**
 * Shows a value as inline code. Visitor-supplied text (paths, referrers) can
 * be any length and contain backticks, so backticks are dropped and the value
 * is cut to {@link INLINE_VALUE_MAX} characters.
 */
function inlineCode(value: string): string {
  const clean = value.replaceAll("`", "")
  return `\`${clean.length > INLINE_VALUE_MAX ? `${clean.slice(0, INLINE_VALUE_MAX - 1)}…` : clean}\``
}

/** One GET against Vercel's Web Analytics API (production traffic). */
async function queryVercelAnalytics(props: { params: Record<string, string>; path: string; site: VercelSite }): Promise<unknown> {
  const url = new URL(`https://api.vercel.com/v1/query/web-analytics/${props.path}`)
  url.searchParams.set("projectId", props.site.project)
  for (const [name, value] of Object.entries(props.params)) {
    url.searchParams.set(name, value)
  }
  return getJson({ headers: { authorization: `Bearer ${props.site.token}` }, url })
}

/**
 * The weekly GitHub field: stars, forks and open issues + PRs from the REST
 * API. Convex's outbound IP is shared, so anonymous calls hit GitHub's
 * 60/hour limit; `GITHUB_DIGEST_TOKEN` (a fine-grained token with no
 * permissions, public repos only) authenticates the call when set.
 */
async function readGithubField(): Promise<string> {
  return readOrUnavailable({
    label: "GitHub stats",
    read: async () => {
      const token = process.env.GITHUB_DIGEST_TOKEN
      const repo = githubRepoSchema.parse(
        await getJson({
          headers: { accept: "application/vnd.github+json", "user-agent": "vexcms-digest", ...(token ? { authorization: `Bearer ${token}` } : {}) },
          url: `https://api.github.com/repos/${GITHUB_REPO}`,
        }),
      )
      return [`⭐ ${count(repo.stargazers_count, "star")}`, `🍴 ${count(repo.forks_count, "fork")}`, `📬 **${repo.open_issues_count.toLocaleString("en-US")}** open issues + PRs`].join("\n")
    },
  })
}

/** The weekly npm field: last-7-day downloads per package from npm's public downloads API. */
async function readNpmField(): Promise<string> {
  const lines = await Promise.all(
    NPM_PACKAGES.map(
      async (name) =>
        `${inlineCode(name)} ${await readOrUnavailable({
          label: `npm downloads for ${name}`,
          read: async () => {
            const { downloads } = npmDownloadsSchema.parse(await getJson({ url: `https://api.npmjs.org/downloads/point/last-week/${name}` }))
            return `**${downloads.toLocaleString("en-US")}**`
          },
        })}`,
    ),
  )
  return lines.join("\n")
}

/**
 * Runs one digest read. A failure (HTTP error, timeout, unexpected body)
 * logs `digest: <label> unavailable: <reason>` and shows `_unavailable_`, so
 * one broken source never stops the digest.
 */
async function readOrUnavailable(props: { label: string; read: () => Promise<string> }): Promise<string> {
  try {
    return await props.read()
  } catch (error) {
    console.error(`digest: ${props.label} unavailable: ${error instanceof Error ? error.message : String(error)}`)
    return "_unavailable_"
  }
}

/** Top 3 `requestPath` or `referrerHostname` values per configured site for [`fromMs`, `toMs`), skipping Vercel's "Others" bucket and direct visits. */
async function readTopField(props: { dimension: "referrerHostname" | "requestPath"; fromMs: number; sites: VercelSite[]; toMs: number }): Promise<string> {
  const lines = await Promise.all(
    props.sites.map(
      async (site) =>
        `**${site.label}** ${await readOrUnavailable({
          label: `Vercel ${props.dimension} for ${site.label}`,
          read: async () => {
            const { data } = vercelTopSchema.parse(
              await queryVercelAnalytics({
                params: { by: props.dimension, limit: "3", since: String(props.fromMs), until: String(props.toMs - 1) },
                path: "visits/aggregate",
                site,
              }),
            )
            const top = data.flatMap((row) => {
              const value = row[props.dimension]
              return typeof value === "string" && value !== "" && value !== "Others" && typeof row.pageviews === "number"
                ? [`${inlineCode(value)} ${row.pageviews.toLocaleString("en-US")}`]
                : []
            })
            return top.length > 0 ? top.join(" · ") : "_none_"
          },
        })}`,
    ),
  )
  return lines.join("\n")
}

/** `**vexcms.dev** 1,234 views · 567 visitors` per configured site for [`fromMs`, `toMs`). */
async function readTrafficField(props: { fromMs: number; sites: VercelSite[]; toMs: number }): Promise<string> {
  const lines = await Promise.all(
    props.sites.map(
      async (site) =>
        `**${site.label}** ${await readOrUnavailable({
          label: `Vercel traffic for ${site.label}`,
          read: async () => {
            const { data } = vercelCountSchema.parse(
              await queryVercelAnalytics({ params: { since: String(props.fromMs), until: String(props.toMs - 1) }, path: "visits/count", site }),
            )
            return `${count(data.pageviews, "view")} · ${count(data.visitors, "visitor")}`
          },
        })}`,
    ),
  )
  return lines.join("\n")
}

/** The {@link VERCEL_SITES} that have both env vars set. */
function readVercelSites(): VercelSite[] {
  return VERCEL_SITES.flatMap(({ key, label }) => {
    const token = process.env[`VERCEL_ANALYTICS_TOKEN_${key}`]
    const project = process.env[`VERCEL_ANALYTICS_PROJECT_${key}`]
    return token && project ? [{ label, project, token }] : []
  })
}

const paginationArgs = { cursor: v.union(v.string(), v.null()) }

const newProjectsPageValidator = v.object({ continueCursor: v.string(), count: v.number(), isDone: v.boolean() })

/** One page of {@link newProjectsPage}. */
type NewProjectsPage = Infer<typeof newProjectsPageValidator>

const deploymentDaysPageValidator = v.object({
  continueCursor: v.string(),
  isDone: v.boolean(),
  rows: v.array(v.object({ adminInitCount: v.number(), deploymentId: v.string(), nodeEnv: v.string() })),
})

/** One page of {@link deploymentDaysPage}. */
type DeploymentDaysPage = Infer<typeof deploymentDaysPageValidator>

/**
 * One page of the projects active since `fromMs`, counting those first seen
 * inside [`fromMs`, `toMs`). Every project first seen in the window was also
 * last seen after `fromMs`, so the `by_lastSeenAt` range holds them all.
 */
export const newProjectsPage = internalQuery({
  args: { ...paginationArgs, fromMs: v.number(), toMs: v.number() },
  returns: newProjectsPageValidator,
  handler: async (ctx, args) => {
    const result = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_TELEMETRY_PROJECTS,
      ctx,
      paginationOpts: { cursor: args.cursor, numItems: DIGEST_PAGE_SIZE },
      withIndex: { name: "by_lastSeenAt", range: (q) => q.gte("lastSeenAt", args.fromMs) },
    })
    return {
      continueCursor: result.continueCursor,
      count: result.page.filter((project) => project.firstSeenAt >= args.fromMs && project.firstSeenAt < args.toMs).length,
      isDone: result.isDone,
    }
  },
})

/** One page of the runtime deployment-day rows for the UTC days `fromDay`…`toDay`, reduced to what the digest counts. */
export const deploymentDaysPage = internalQuery({
  args: { ...paginationArgs, fromDay: v.string(), toDay: v.string() },
  returns: deploymentDaysPageValidator,
  handler: async (ctx, args) => {
    const result = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_TELEMETRY_DEPLOYMENT_DAYS,
      ctx,
      paginationOpts: { cursor: args.cursor, numItems: DIGEST_PAGE_SIZE },
      withIndex: { name: "by_day", range: (q) => q.gte("day", args.fromDay).lte("day", args.toDay) },
    })
    return {
      continueCursor: result.continueCursor,
      isDone: result.isDone,
      rows: result.page.map((row) => ({ adminInitCount: row.adminInitCount ?? 0, deploymentId: row.deploymentId, nodeEnv: row.nodeEnv })),
    }
  },
})

/**
 * Founding activity inside [`fromMs`, `toMs`): sales by purchase time;
 * refunds and disputes by members whose latest event in the window left them
 * `refunded` or `disputed`; and the seats held now.
 */
export const foundingStats = internalQuery({
  args: { fromMs: v.number(), toMs: v.number() },
  returns: v.object({ disputes: v.number(), refunds: v.number(), sales: v.number(), seatsTaken: v.number() }),
  handler: async (ctx, args) => {
    const members = await find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx })
    const inWindow = (time: number | undefined) => time !== undefined && time >= args.fromMs && time < args.toMs
    const latestIs = (status: string) => members.filter((member) => member.status === status && inWindow(member.lastEventAt)).length
    return {
      disputes: latestIs(FOUNDING_MEMBER_STATUSES.disputed),
      refunds: latestIs(FOUNDING_MEMBER_STATUSES.refunded),
      sales: members.filter((member) => inWindow(member.purchasedAt)).length,
      seatsTaken: await countSeatsTaken({ ctx }),
    }
  },
})

/** Embed bar colour per digest: Discord blurple for daily, green for weekly. */
const DIGEST_COLORS = { day: DISCORD_COLORS.blurple, week: DISCORD_COLORS.green } as const

/**
 * An empty third column. Discord fits three inline fields per row, so filling
 * the third slot makes the next pair start a new row without the tall gap a
 * full-width spacer field leaves.
 */
const EMPTY_COLUMN = { inline: true, name: "\u200b", value: "\u200b" }

/** A blank line appended to every field but the last, so all sections sit the same distance apart. */
const SECTION_GAP = "\n\u200b"

/** `Dec 9` for a UTC day. */
function shortDay(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" })
}

/**
 * Posts the daily or weekly digest to #digest as one embed card. Both cover
 * whole UTC days ending at the start of today (UTC): the day digest
 * yesterday, the week digest the 7 days before today. Fields: telemetry (new
 * projects, runtime deployments and how many ran in production, admin opens)
 * and founding (sales, refunds, disputes, seats); the weekly one adds GitHub
 * and npm counts; Vercel traffic when configured, plus top pages and
 * referrers weekly. The outside reads run in parallel, and every field is
 * kept under Discord's length limit. Does nothing while
 * `DISCORD_WEBHOOK_DIGEST` is unset.
 */
export const postDigest = internalAction({
  args: { period: v.union(v.literal("day"), v.literal("week")) },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    if (!process.env[DISCORD_CHANNELS.digest]) {
      return null
    }
    const toMs = Math.floor(Date.now() / DAY_MS) * DAY_MS
    const fromMs = toMs - DIGEST_PERIOD_DAYS[args.period] * DAY_MS
    const fromDay = new Date(fromMs).toISOString().slice(0, 10)
    const toDay = new Date(toMs - 1).toISOString().slice(0, 10)
    const weekly = args.period === "week"
    const vercelSites = readVercelSites()

    const outsideReads = Promise.all([
      weekly ? readGithubField() : null,
      weekly ? readNpmField() : null,
      vercelSites.length > 0 ? readTrafficField({ fromMs, sites: vercelSites, toMs }) : null,
      weekly && vercelSites.length > 0 ? readTopField({ dimension: "requestPath", fromMs, sites: vercelSites, toMs }) : null,
      weekly && vercelSites.length > 0 ? readTopField({ dimension: "referrerHostname", fromMs, sites: vercelSites, toMs }) : null,
    ])

    let newProjects = 0
    let cursor: null | string = null
    let isDone = false
    while (!isDone) {
      const page: NewProjectsPage = await ctx.runQuery(internal.notify.digest.newProjectsPage, { cursor, fromMs, toMs })
      newProjects += page.count
      cursor = page.continueCursor
      isDone = page.isDone
    }

    const deployments = new Set<string>()
    const productionDeployments = new Set<string>()
    let adminOpens = 0
    cursor = null
    isDone = false
    while (!isDone) {
      const page: DeploymentDaysPage = await ctx.runQuery(internal.notify.digest.deploymentDaysPage, { cursor, fromDay, toDay })
      for (const row of page.rows) {
        deployments.add(row.deploymentId)
        if (row.nodeEnv === "production") {
          productionDeployments.add(row.deploymentId)
        }
        adminOpens += row.adminInitCount
      }
      cursor = page.continueCursor
      isDone = page.isDone
    }

    const founding = await ctx.runQuery(internal.notify.digest.foundingStats, { fromMs, toMs })
    const foundingEnv = readFoundingEnv()
    const seats =
      foundingEnv.seatCap === null ? `${count(founding.seatsTaken, "seat")} taken` : `**${founding.seatsTaken}** / ${foundingEnv.seatCap} seats taken`
    const [github, npm, traffic, topPages, topReferrers] = await outsideReads

    const fields: NonNullable<DiscordEmbed["fields"]> = [
      {
        inline: true,
        name: "📦 Telemetry",
        value: [
          count(newProjects, "new project"),
          `${count(deployments.size, "deployment")} · **${productionDeployments.size.toLocaleString("en-US")}** in production`,
          count(adminOpens, "admin open"),
        ].join("\n"),
      },
      {
        inline: true,
        name: foundingEnv.paddleEnvironment === "sandbox" ? "💰 Founding · 🧪 sandbox" : "💰 Founding",
        value: [`${count(founding.sales, "sale")} · ${count(founding.refunds, "refund")} · ${count(founding.disputes, "dispute")}`, seats].join("\n"),
      },
      EMPTY_COLUMN,
      ...(github !== null && npm !== null
        ? [{ inline: true, name: "🐙 GitHub", value: github }, { inline: true, name: "📥 npm, last 7 days", value: npm }, EMPTY_COLUMN]
        : []),
      ...(traffic !== null ? [{ inline: false, name: "🌐 Traffic", value: traffic }] : []),
      ...(topPages !== null && topReferrers !== null
        ? [
            { inline: false, name: "🔝 Top pages", value: topPages },
            { inline: false, name: "↗️ Top referrers", value: topReferrers },
          ]
        : []),
    ]
    const lastSection = fields.findLastIndex((field) => field !== EMPTY_COLUMN)

    const embed: DiscordEmbed = {
      color: DIGEST_COLORS[args.period],
      fields: fields.map((field, index) => {
        if (field === EMPTY_COLUMN) {
          return field
        }
        const gap = index === lastSection ? "" : SECTION_GAP
        const room = DISCORD_FIELD_VALUE_MAX - gap.length
        return { ...field, value: (field.value.length > room ? `${field.value.slice(0, room - 1)}…` : field.value) + gap }
      }),
      footer: { text: args.period === "day" ? `${fromDay} (UTC)` : `${fromDay} → ${toDay} (UTC)` },
      timestamp: new Date().toISOString(),
      title: args.period === "day" ? `📊 Daily digest · ${shortDay(fromMs)}` : `📈 Weekly digest · ${shortDay(fromMs)} – ${shortDay(toMs - 1)}`,
    }
    await sendDiscordMessage({ ctx, message: { channel: "digest", embed } })
    return null
  },
})
```

#### apps/www/convex/crons.ts

After the anonymous-user purge:

```ts
crons.daily("daily digest", { hourUTC: 16, minuteUTC: 0 }, internal.notify.digest.postDigest, { period: "day" })

crons.weekly("weekly digest", { dayOfWeek: "sunday", hourUTC: 16, minuteUTC: 5 }, internal.notify.digest.postDigest, { period: "week" })
```

#### apps/www/convex/notify/digest.test.ts

```ts
// @vitest-environment edge-runtime
import { TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { expectConsole } from "@vexcms/test-utils/consoleGuard"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import * as z from "zod"

import "../vex"

import { createConvexTest } from "~/testing/createConvexTest"
import { create } from "~/vexcms/api"

import { internal } from "../_generated/api"

const DIGEST_WEBHOOK = "https://discord.test/api/webhooks/3/digest-token"
const discordBodySchema = z.object({
  allowed_mentions: z.object({ parse: z.array(z.string()) }),
  content: z.string().optional(),
  embeds: z.array(
    z.object({
      color: z.number(),
      fields: z.array(z.object({ inline: z.boolean(), name: z.string(), value: z.string() })),
      footer: z.object({ text: z.string() }),
      timestamp: z.string(),
      title: z.string(),
    }),
  ),
  flags: z.number().optional(),
})

const environment = {
  vexVersions: { "@vexcms/core": "0.1.0-alpha.46" },
  nodeVersion: "v22.11.0",
  os: "darwin",
  arch: "arm64",
  packageManager: "pnpm",
  framework: "next",
} as const

type ConvexTest = ReturnType<typeof createConvexTest>

async function cliEventAt(t: ConvexTest, props: { at: string; projectId: string }) {
  vi.setSystemTime(new Date(props.at))
  await t.mutation(internal.telemetry.ingest.ingestCliEvent, {
    schemaVersion: 2,
    event: "dev",
    machineId: "machine-1",
    projectId: props.projectId,
    isCi: false,
    sentAt: props.at,
    environment,
    outcome: { status: "ok" },
  })
}

function digestPosts(fetchMock: { mock: { calls: [url: string | URL, init?: RequestInit][] } }) {
  return fetchMock.mock.calls.flatMap(([url, init]) =>
    String(url).startsWith(DIGEST_WEBHOOK) ? [discordBodySchema.parse(JSON.parse(String(init?.body)))] : [],
  )
}

async function member(t: ConvexTest, props: { lastEventAt: string; purchasedAt: string; status: "active" | "disputed" | "refunded"; transactionId: string }) {
  await t.run((ctx) =>
    create({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_MEMBERS,
      ctx,
      data: {
        lastEventAt: Date.parse(props.lastEventAt),
        purchasedAt: Date.parse(props.purchasedAt),
        status: props.status,
        transactionId: props.transactionId,
      },
    }),
  )
}

async function runtimeEvent(t: ConvexTest, props: { deploymentId: string; event: "admin-init" | "server-init"; nodeEnv: string; sentAt: string }) {
  await t.mutation(internal.telemetry.ingest.ingestRuntimeEvent, {
    schemaVersion: 2,
    event: props.event,
    deploymentId: props.deploymentId,
    sentAt: props.sentAt,
    nodeEnv: props.nodeEnv,
    nodeVersion: "v22.11.0",
    framework: "next",
    vexVersions: {},
    hostKind: "custom",
  })
}

describe("postDigest", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv("DISCORD_WEBHOOK_DIGEST", DIGEST_WEBHOOK)
    vi.stubEnv("PADDLE_ENV", "production")
    vi.stubEnv("FOUNDING_SEAT_CAP", "5")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("counts yesterday (UTC): projects first seen then, deployments and admin opens that day, founding activity", async () => {
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => new Response("{}", { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    await cliEventAt(t, { at: "2026-12-07T10:00:00.000Z", projectId: "seen-before" })
    await cliEventAt(t, { at: "2026-12-08T10:00:00.000Z", projectId: "new-yesterday" })
    await cliEventAt(t, { at: "2026-12-08T12:00:00.000Z", projectId: "seen-before" })
    await cliEventAt(t, { at: "2026-12-09T09:00:00.000Z", projectId: "new-today" })
    await runtimeEvent(t, { deploymentId: "dep-1", event: "server-init", nodeEnv: "production", sentAt: "2026-12-08T08:00:00.000Z" })
    await runtimeEvent(t, { deploymentId: "dep-1", event: "admin-init", nodeEnv: "production", sentAt: "2026-12-08T08:05:00.000Z" })
    await runtimeEvent(t, { deploymentId: "dep-1", event: "admin-init", nodeEnv: "production", sentAt: "2026-12-08T09:00:00.000Z" })
    await runtimeEvent(t, { deploymentId: "dep-2", event: "admin-init", nodeEnv: "development", sentAt: "2026-12-08T11:00:00.000Z" })
    await runtimeEvent(t, { deploymentId: "dep-3", event: "admin-init", nodeEnv: "production", sentAt: "2026-12-07T11:00:00.000Z" })
    await member(t, { lastEventAt: "2026-12-08T10:00:00.000Z", purchasedAt: "2026-12-08T10:00:00.000Z", status: "active", transactionId: "txn_1" })
    await member(t, { lastEventAt: "2026-12-08T15:00:00.000Z", purchasedAt: "2026-12-08T14:00:00.000Z", status: "disputed", transactionId: "txn_2" })
    await member(t, { lastEventAt: "2026-12-08T09:00:00.000Z", purchasedAt: "2026-12-01T09:00:00.000Z", status: "refunded", transactionId: "txn_3" })
    await member(t, { lastEventAt: "2026-12-02T09:00:00.000Z", purchasedAt: "2026-12-02T09:00:00.000Z", status: "active", transactionId: "txn_4" })

    vi.setSystemTime(new Date("2026-12-09T16:00:00.000Z"))
    await t.action(internal.notify.digest.postDigest, { period: "day" })

    expect(digestPosts(fetchMock)).toEqual([
      {
        allowed_mentions: { parse: [] },
        embeds: [
          {
            color: 0x5865f2,
            fields: [
              { inline: true, name: "📦 Telemetry", value: "**1** new project\n**2** deployments · **1** in production\n**3** admin opens\n\u200b" },
              { inline: true, name: "💰 Founding", value: "**2** sales · **1** refund · **1** dispute\n**3** / 5 seats taken" },
              { inline: true, name: "\u200b", value: "\u200b" },
            ],
            footer: { text: "2026-12-08 (UTC)" },
            timestamp: "2026-12-09T16:00:00.000Z",
            title: "📊 Daily digest · Dec 8",
          },
        ],
      },
    ])
  })

  it("pages through more projects than one query reads", async () => {
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => new Response("{}", { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    vi.stubEnv("PADDLE_ENV", "sandbox")
    vi.stubEnv("FOUNDING_SEAT_CAP", "")
    const t = createConvexTest()
    for (let index = 0; index < 60; index++) {
      await cliEventAt(t, { at: `2026-12-08T10:${String(index).padStart(2, "0")}:00.000Z`, projectId: `project-${index}` })
    }

    vi.setSystemTime(new Date("2026-12-09T16:00:00.000Z"))
    await t.action(internal.notify.digest.postDigest, { period: "day" })

    expect(digestPosts(fetchMock)[0]?.embeds[0]?.fields).toEqual([
      { inline: true, name: "📦 Telemetry", value: "**60** new projects\n**0** deployments · **0** in production\n**0** admin opens\n\u200b" },
      { inline: true, name: "💰 Founding · 🧪 sandbox", value: "**0** sales · **0** refunds · **0** disputes\n**0** seats taken" },
      { inline: true, name: "\u200b", value: "\u200b" },
    ])
  })

  it("adds GitHub and npm counts to the weekly digest, marking a source that failed", async () => {
    expectConsole("error", "digest: npm downloads for create-vexcms unavailable: HTTP 500")
    const fetchMock = vi.fn(async (url: string | URL, _init?: RequestInit) => {
      const href = String(url)
      if (href === "https://api.github.com/repos/VexCMS/vex") {
        return new Response(JSON.stringify({ forks_count: 7, open_issues_count: 4, stargazers_count: 120 }), { status: 200 })
      }
      if (href === "https://api.npmjs.org/downloads/point/last-week/@vexcms/core") {
        return new Response(JSON.stringify({ downloads: 340, package: "@vexcms/core" }), { status: 200 })
      }
      if (href.startsWith("https://api.npmjs.org/")) {
        return new Response(JSON.stringify({ error: "Internal Server Error" }), { status: 500 })
      }
      return new Response("{}", { status: 200 })
    })
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    vi.setSystemTime(new Date("2026-12-13T16:05:00.000Z"))
    await t.action(internal.notify.digest.postDigest, { period: "week" })

    const [post] = digestPosts(fetchMock)
    expect(post?.embeds[0]?.title).toBe("📈 Weekly digest · Dec 6 – Dec 12")
    expect(post?.embeds[0]?.color).toBe(0x57f287)
    expect(post?.embeds[0]?.footer.text).toBe("2026-12-06 → 2026-12-12 (UTC)")
    expect(post?.embeds[0]?.fields).toEqual([
      expect.objectContaining({ name: "📦 Telemetry" }),
      expect.objectContaining({ name: "💰 Founding", value: expect.stringMatching(/\n\u200b$/) }),
      { inline: true, name: "\u200b", value: "\u200b" },
      { inline: true, name: "🐙 GitHub", value: "⭐ **120** stars\n🍴 **7** forks\n📬 **4** open issues + PRs\n\u200b" },
      { inline: true, name: "📥 npm, last 7 days", value: "`@vexcms/core` **340**\n`create-vexcms` _unavailable_" },
      { inline: true, name: "\u200b", value: "\u200b" },
    ])
  })

  it("adds Vercel traffic per configured site, and top pages and referrers to the weekly digest", async () => {
    vi.stubEnv("VERCEL_ANALYTICS_TOKEN_WWW", "vcp_www")
    vi.stubEnv("VERCEL_ANALYTICS_PROJECT_WWW", "www")
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const href = new URL(String(url))
      if (href.hostname === "api.github.com") {
        return new Response(JSON.stringify({ forks_count: 0, open_issues_count: 0, stargazers_count: 0 }), { status: 200 })
      }
      if (href.hostname === "api.npmjs.org") {
        return new Response(JSON.stringify({ downloads: 0 }), { status: 200 })
      }
      if (href.hostname !== "api.vercel.com") {
        return new Response("{}", { status: 200 })
      }
      expect(new Headers(init?.headers).get("authorization")).toBe("Bearer vcp_www")
      expect(href.searchParams.get("projectId")).toBe("www")
      expect(href.searchParams.get("since")).toBe(String(Date.parse("2026-12-06T00:00:00.000Z")))
      expect(href.searchParams.get("until")).toBe(String(Date.parse("2026-12-13T00:00:00.000Z") - 1))
      if (href.pathname.endsWith("/visits/count")) {
        return new Response(JSON.stringify({ data: { pageviews: 1234, visitors: 1 } }), { status: 200 })
      }
      return new Response(
        JSON.stringify({
          data:
            href.searchParams.get("by") === "requestPath"
              ? [{ pageviews: 300, requestPath: "/" }, { pageviews: 80, requestPath: "/founding" }, { pageviews: 50, requestPath: "Others" }]
              : [{ pageviews: 40, referrerHostname: "news.ycombinator.com" }, { pageviews: 9, referrerHostname: "" }],
        }),
        { status: 200 },
      )
    })
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    vi.setSystemTime(new Date("2026-12-13T16:05:00.000Z"))
    await t.action(internal.notify.digest.postDigest, { period: "week" })

    const fields = digestPosts(fetchMock)[0]?.embeds[0]?.fields ?? []
    expect(fields.filter((field) => ["↗️ Top referrers", "🌐 Traffic", "🔝 Top pages"].includes(field.name))).toEqual([
      { inline: false, name: "🌐 Traffic", value: "**vexcms.dev** **1,234** views · **1** visitor\n\u200b" },
      { inline: false, name: "🔝 Top pages", value: "**vexcms.dev** `/` 300 · `/founding` 80\n\u200b" },
      { inline: false, name: "↗️ Top referrers", value: "**vexcms.dev** `news.ycombinator.com` 40" },
    ])
  })

  it("shortens visitor-supplied paths and referrers and strips their backticks, so the digest stays within Discord's limits", async () => {
    vi.stubEnv("VERCEL_ANALYTICS_TOKEN_WWW", "vcp_www")
    vi.stubEnv("VERCEL_ANALYTICS_PROJECT_WWW", "www")
    const longPath = `/${"a".repeat(2000)}`
    const fetchMock = vi.fn(async (url: string | URL, _init?: RequestInit) => {
      const href = new URL(String(url))
      if (href.hostname === "api.github.com") {
        return new Response(JSON.stringify({ forks_count: 0, open_issues_count: 0, stargazers_count: 0 }), { status: 200 })
      }
      if (href.hostname === "api.npmjs.org") {
        return new Response(JSON.stringify({ downloads: 0 }), { status: 200 })
      }
      if (href.pathname.endsWith("/visits/count")) {
        return new Response(JSON.stringify({ data: { pageviews: 0, visitors: 0 } }), { status: 200 })
      }
      if (href.pathname.endsWith("/visits/aggregate")) {
        return new Response(
          JSON.stringify({
            data:
              href.searchParams.get("by") === "requestPath"
                ? [{ pageviews: 5, requestPath: longPath }, { pageviews: 2, requestPath: "/a`b" }]
                : [{ pageviews: 1, referrerHostname: "spam.example" }],
          }),
          { status: 200 },
        )
      }
      return new Response("{}", { status: 200 })
    })
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    vi.setSystemTime(new Date("2026-12-13T16:05:00.000Z"))
    await t.action(internal.notify.digest.postDigest, { period: "week" })

    const topPages = digestPosts(fetchMock)[0]?.embeds[0]?.fields.find((field) => field.name === "🔝 Top pages")
    expect(topPages?.value).toBe(`**vexcms.dev** \`/${"a".repeat(58)}…\` 5 · \`/ab\` 2\n\u200b`)
  })

  it("shows a source that doesn't answer within 10 s as unavailable and still posts", async () => {
    expectConsole("error", "digest: GitHub stats unavailable: timed out after 10s")
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const href = new URL(String(url))
      if (href.hostname === "api.github.com") {
        const { promise, reject } = Promise.withResolvers<Response>()
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason))
        return promise
      }
      if (href.hostname === "api.npmjs.org") {
        return new Response(JSON.stringify({ downloads: 0 }), { status: 200 })
      }
      return new Response("{}", { status: 200 })
    })
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    vi.setSystemTime(new Date("2026-12-13T16:05:00.000Z"))
    const posting = t.action(internal.notify.digest.postDigest, { period: "week" })
    await vi.advanceTimersByTimeAsync(10_000)
    await posting

    expect(digestPosts(fetchMock)[0]?.embeds[0]?.fields.find((field) => field.name === "🐙 GitHub")?.value).toBe("_unavailable_\n\u200b")
  })

  it("reads nothing and posts nothing while DISCORD_WEBHOOK_DIGEST is unset", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_DIGEST", "")
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => new Response("{}", { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    await t.action(internal.notify.digest.postDigest, { period: "week" })

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
```

Verify: `pnpm --filter www exec vitest run convex/notify/digest.test.ts` and `pnpm --filter www typecheck`

### Step 5 — Vendor checklist, production tests, records [agent]

- [x] `vendor-setup.md`: Discord server, Convex env (incl. GitHub and Vercel digest tokens), GitHub webhooks + Mobile, UptimeRobot, Paddle, Vercel, Convex, Gmail labels and filters, the optional `#inbox` relay
- [x] `production-tests.md`: setup + one row per source
- [x] `sources.md`
- [x] `.agent/env.manifest.md`: the Discord, GitHub and Vercel digest vars (Convex, optional)
- [x] `launch-cross-spec-decisions.md`: NOTIFY N1–N6; P1 updated
- [x] `launch-coordination.md`: NOTIFY rows, human queue
- [x] `backlog.md` (lock): Convex Pro exception reporting; Founding Member Discord role; styled GitHub relay
- [x] `v0.1.0-final-sprint.md` § 8: NOTIFY started, the SIGNIN prompt

Verify: `harness doctor`

### Step 6 — Live posts from dev [agent]

- [x] Founding cards via `convex run founding/notify:notifyFoundingEvent` (sale, dispute, refund, overCapRefundFailed)
- [x] `notify/digest:postDigest` with `{"period":"day"}` and `{"period":"week"}`, with GitHub and Vercel sources
- [x] `telemetry/ingest:ingestCliEvent` with a fresh `projectId` → a telemetry card
- [ ] The remaining founding types, a real sandbox purchase, a dead webhook (`manual-checklist.md`)

Verify: every card arrives in `#dev-test`, formatted as the tests pin.

### Step 7 — Production rollout [dev]

- [ ] Merge `dev` → `master`, prod env, vendor setup, `production-tests.md`

Verify: `production-tests.md` all ✅.

### Step 8 — Manual checklist [agent]

- [x] `manual-checklist.md` (rows ✅ where the agent ran them, ☐ otherwise)

## Verification

`pnpm --filter www typecheck`, `pnpm --filter www lint`, `pnpm --filter www exec vitest run --project convex`,
`pnpm check:vercel`. Then `manual-checklist.md` and `production-tests.md`.
