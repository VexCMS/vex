// @vitest-environment edge-runtime
import { expectConsole } from "@vexcms/test-utils/consoleGuard"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { createConvexTest } from "~/testing/createConvexTest"
import { system } from "~/vex/api"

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

  it("posts nothing while DISCORD_NOTIFICATIONS_DISABLED is true, even with the webhook set", async () => {
    vi.stubEnv("DISCORD_NOTIFICATIONS_DISABLED", "true")
    const fetchMock = discordFetch()
    const t = createConvexTest()

    await t.action(internal.notify.discord.postDiscordMessage, { channel: "sales", content: "💰 Founding sale" })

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
      return new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(init.signal?.reason))
      })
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
