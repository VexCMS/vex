// @vitest-environment edge-runtime
import { TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/stripe/collections"
import { expectConsole } from "@vexcms/test-utils/consoleGuard"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import * as z from "zod"

import "../vex"

import { createConvexTest } from "~/testing/createConvexTest"
import { create } from "~/vex/api"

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
    vi.stubEnv("FOUNDING_SEAT_CAP", "5")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("fetches and posts nothing while DISCORD_NOTIFICATIONS_DISABLED is true", async () => {
    vi.stubEnv("DISCORD_NOTIFICATIONS_DISABLED", "true")
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => new Response("{}", { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    await t.action(internal.notify.digest.postDigest, { period: "week" })

    expect(fetchMock).not.toHaveBeenCalled()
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
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123")
    vi.stubEnv("FOUNDING_SEAT_CAP", "")
    const t = createConvexTest()
    for (let index = 0; index < 60; index++) {
      await cliEventAt(t, { at: `2026-12-08T10:${String(index).padStart(2, "0")}:00.000Z`, projectId: `project-${index}` })
    }

    vi.setSystemTime(new Date("2026-12-09T16:00:00.000Z"))
    await t.action(internal.notify.digest.postDigest, { period: "day" })

    expect(digestPosts(fetchMock)[0]?.embeds[0]?.fields).toEqual([
      { inline: true, name: "📦 Telemetry", value: "**60** new projects\n**0** deployments · **0** in production\n**0** admin opens\n\u200b" },
      { inline: true, name: "💰 Founding · 🧪 test", value: "**0** sales · **0** refunds · **0** disputes\n**0** seats taken" },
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
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason))
        })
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
