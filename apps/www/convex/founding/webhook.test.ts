import { expectConsole } from "@vexcms/test-utils/consoleGuard"
import { TABLE_SLUG_FOUNDING_CLAIMS } from "@vexcms/paddle/collections"
// @vitest-environment edge-runtime
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import * as z from "zod"

import "../vex"

import { TABLE_SLUG_USERS, USER_ROLES } from "~/db/constants"
import { createConvexTest, insertTestUser } from "~/testing/createConvexTest"
import { create, find, update } from "~/vex/api"

import { api, internal } from "../_generated/api"

// convex-test has no request metadata (`ctx.meta`); the allowlist itself is tested in @vexcms/paddle.
vi.mock("./webhookSource", () => ({ isPaddleWebhookSource: async () => true }))

const SECRET = "pdl_ntfset_test_secret"
const PRODUCT = "pro_founding"
const SALES_WEBHOOK = "https://discord.test/api/webhooks/1/sales-token"

const discordRequestSchema = z.object({ body: z.string() })
const discordBodySchema = z.object({
  content: z.string().optional(),
  embeds: z.array(
    z.object({
      color: z.number(),
      description: z.string(),
      footer: z.object({ text: z.string() }),
      timestamp: z.string(),
      title: z.string(),
    }),
  ),
})

function adjustmentEvent(props: { action: string; eventId: string; occurredAt: string; status?: string; transactionId: string }) {
  return {
    data: {
      action: props.action,
      currency_code: "USD",
      id: `adj_${props.eventId}`,
      status: props.status ?? "approved",
      totals: { total: "1000" },
      transaction_id: props.transactionId,
      type: "full",
    },
    event_id: props.eventId,
    event_type: "adjustment.updated",
    occurred_at: props.occurredAt,
  }
}

function completedEvent(props: {
  customData?: Record<string, string>
  eventId: string
  occurredAt?: string
  productId?: string
  transactionId: string
}) {
  return {
    data: {
      currency_code: "USD",
      custom_data: props.customData ?? null,
      customer_id: `ctm_${props.transactionId}`,
      details: { totals: { grand_total: "1000" } },
      id: props.transactionId,
      items: [{ price: { id: "pri_founding", product_id: props.productId ?? PRODUCT } }],
    },
    event_id: props.eventId,
    event_type: "transaction.completed",
    occurred_at: props.occurredAt ?? "2026-12-01T10:00:00.000000Z",
  }
}

async function members(t: ReturnType<typeof createConvexTest>) {
  return rows(t, "foundingMembers")
}

async function rows<TCollection extends "foundingListings" | "foundingMembers" | "paddleEvents">(
  t: ReturnType<typeof createConvexTest>,
  collection: TCollection,
) {
  return t.run((ctx) => find({ access: { bypass: true }, collection, ctx }))
}

function salesPosts(fetchMock: { mock: { calls: unknown[][] } }) {
  return fetchMock.mock.calls.flatMap(([url, init]) => {
    if (!String(url).startsWith(SALES_WEBHOOK)) {
      return []
    }
    const body = discordBodySchema.parse(JSON.parse(discordRequestSchema.parse(init).body))
    return body.embeds.map(({ color, description, footer, title }) => ({ color, description, footer: footer.text, mention: body.content ?? null, title }))
  })
}

async function signedPost(t: ReturnType<typeof createConvexTest>, body: unknown, secret = SECRET) {
  const rawBody = JSON.stringify(body)
  const ts = Math.floor(Date.now() / 1000)
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { hash: "SHA-256", name: "HMAC" }, false, ["sign"])
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${ts}:${rawBody}`))
  const h1 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
  return t.fetch("/paddle/webhook", { body: rawBody, headers: { "paddle-signature": `ts=${ts};h1=${h1}` }, method: "POST" })
}

describe("POST /paddle/webhook", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv("PADDLE_WEBHOOK_SECRET", SECRET)
    vi.stubEnv("PADDLE_FOUNDING_PRODUCT_ID", PRODUCT)
    vi.stubEnv("PADDLE_FOUNDING_PRICE_ID", "pri_founding")
    vi.stubEnv("FOUNDING_SEAT_CAP", "2")
    vi.stubEnv("PADDLE_ENV", "sandbox")
    vi.stubEnv("PADDLE_API_KEY", "pdl_sdbx_runtime")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("records an active member once, however often the same event is delivered, and links it once", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    const event = completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" })

    expect((await signedPost(t, event)).status).toBe(200)
    expect((await signedPost(t, event)).status).toBe(200)

    expect(await members(t)).toEqual([
      expect.objectContaining({ customerId: "ctm_txn_1", status: "active", transactionId: "txn_1", userId: String(userId) }),
    ])
    expect(await rows(t, "paddleEvents")).toHaveLength(1)
  })

  it("answers 500 and stores nothing for a request signed with another secret", async () => {
    expectConsole("error", "paddle webhook: signature verification failed")
    const t = createConvexTest()
    const response = await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }), "pdl_ntfset_wrong")

    expect(response.status).toBe(500)
    expect(await members(t)).toHaveLength(0)
    expect(await rows(t, "paddleEvents")).toHaveLength(0)
  })

  it("answers 500 without recording the event when the seat cap isn't configured, so Paddle retries", async () => {
    expectConsole("error", "Founding checkout is not configured")
    vi.stubEnv("FOUNDING_SEAT_CAP", "")
    const t = createConvexTest()

    expect((await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }))).status).toBe(500)
    expect(await rows(t, "paddleEvents")).toHaveLength(0)
  })

  it("ignores a transaction for another product", async () => {
    const t = createConvexTest()
    await signedPost(t, completedEvent({ eventId: "evt_1", productId: "pro_other", transactionId: "txn_1" }))
    expect(await members(t)).toHaveLength(0)
  })

  it("links a purchase to the buyer named in customData.userId", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })

    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))

    expect((await members(t))[0]?.userId).toBe(String(userId))
  })

  it("leaves the row unlinked for an anonymous or unknown customData.userId", async () => {
    const t = createConvexTest()
    const { userId: anonId } = await insertTestUser({ email: "anon@test.local", isAnonymous: true, roles: [USER_ROLES.user], t })

    await signedPost(t, completedEvent({ customData: { userId: String(anonId) }, eventId: "evt_1", transactionId: "txn_1" }))
    await signedPost(t, completedEvent({ customData: { userId: "k570000000000000000000000000" }, eventId: "evt_2", transactionId: "txn_2" }))

    expect((await members(t)).every((member) => member.userId === undefined)).toBe(true)
  })

  it("links to the claimant when customData carries no userId but a foundingClaims row does", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_CLAIMS, ctx, data: { transactionId: "txn_1", userId: String(userId) } }),
    )

    await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }))

    expect((await members(t))[0]?.userId).toBe(String(userId))
  })

  it("stores the linked user's verified GitHub username over a typed one", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) => update({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx, data: { githubUsername: "verified-handle" }, id: userId }))

    await signedPost(t, completedEvent({ customData: { githubUsername: "typed", userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))

    expect((await members(t))[0]?.githubUsername).toBe("verified-handle")
  })

  it("marks a sale over the cap overCap, links it to its real-user buyer without storing details, and refunds it through the API", async () => {
    // Routed like the refund-retry test below: the email lookups for txn_1/txn_2
    // succeed, so this test's output depends only on the over-cap path.
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith("/adjustments")
        ? new Response(JSON.stringify({ data: { id: "adj_auto", status: "pending_approval" } }), { status: 201 })
        : new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()
    const { userId: overCapUserId } = await insertTestUser({ email: "overcap@test.local", roles: [USER_ROLES.user], t })
    await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }))
    await signedPost(t, completedEvent({ eventId: "evt_2", transactionId: "txn_2" }))
    fetchMock.mockClear()

    await signedPost(
      t,
      completedEvent({
        customData: { githubUsername: "late", listingName: "Late", userId: String(overCapUserId) },
        eventId: "evt_3",
        transactionId: "txn_3",
      }),
    )
    await t.finishAllScheduledFunctions(vi.runAllTimers)
    expect(await rows(t, "foundingListings")).toHaveLength(0)
    const overCapMember = (await members(t)).find((member) => member.transactionId === "txn_3")
    expect(overCapMember?.githubUsername).toBeUndefined()
    expect(overCapMember?.status).toBe("overCap")
    expect(overCapMember?.userId).toBe(String(overCapUserId))
    expect(overCapMember?.email).toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith(
      "https://sandbox-api.paddle.com/adjustments",
      expect.objectContaining({
        body: JSON.stringify({ action: "refund", reason: "Founding member seats sold out", transaction_id: "txn_3", type: "full" }),
        method: "POST",
      }),
    )
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: "pri_founding", status: "soldOut" })
  })

  it("stores the GitHub username and listing name the buyer entered before paying, re-validating them", async () => {
    const t = createConvexTest()
    await signedPost(t, completedEvent({ customData: { githubUsername: "octocat", listingName: "  Octo  Studio " }, eventId: "evt_1", transactionId: "txn_1" }))
    await signedPost(t, completedEvent({ customData: { githubUsername: "not valid", listingName: "x".repeat(61) }, eventId: "evt_2", transactionId: "txn_2" }))

    const rows = await members(t)
    expect(rows.find((member) => member.transactionId === "txn_1")?.githubUsername).toBe("octocat")
    expect(rows.find((member) => member.transactionId === "txn_2")?.githubUsername).toBeUndefined()
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Octo Studio"])
  })

  it("fetches and stores the buyer's email after the sale", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 })))
    const t = createConvexTest()

    await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }))
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect((await members(t))[0]?.email).toBe("buyer@example.com")
  })

  it("retries a failed email lookup and stores the email once Paddle answers", async () => {
    expectConsole("error", /founding email fetch failed for/, { times: 2 })
    let calls = 0
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls++
        return calls <= 2
          ? new Response("<html>Bad Gateway</html>", { status: 502 })
          : new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 })
      }),
    )
    const t = createConvexTest()

    await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }))
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(calls).toBe(3)
    expect((await members(t))[0]?.email).toBe("buyer@example.com")
  })

  it("notifies emailFetchFailed once every email-lookup retry has failed", async () => {
    expectConsole("error", /founding email fetch failed for/, { times: 5 })
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
    const fetchMock = vi.fn(async (url: string | URL) =>
      String(url).startsWith(SALES_WEBHOOK)
        ? new Response("{}", { status: 200 })
        : new Response(JSON.stringify({ error: { code: "forbidden" } }), { status: 403 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }))
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(fetchMock.mock.calls.filter(([url]) => String(url).startsWith("https://sandbox-api.paddle.com"))).toHaveLength(5)
    expect((await members(t))[0]?.email).toBeUndefined()
    expect(salesPosts(fetchMock).filter((post) => post.title.includes("email lookup failed"))).toHaveLength(1)
  })

  it("retries a failed over-cap refund until Paddle accepts it, without notifying a failure", async () => {
    expectConsole("error", /founding over-cap refund failed for/, { times: 1 })
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
    let refundCalls = 0
    const fetchMock = vi.fn(async (url: string | URL) => {
      if (String(url).endsWith("/adjustments")) {
        refundCalls++
        return refundCalls === 1
          ? new Response(JSON.stringify({ error: { code: "internal_error" } }), { status: 503 })
          : new Response(JSON.stringify({ data: { id: "adj_auto", status: "pending_approval" } }), { status: 201 })
      }
      return new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 })
    })
    vi.stubGlobal("fetch", fetchMock)
    vi.stubEnv("FOUNDING_SEAT_CAP", "1")
    const t = createConvexTest()

    await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }))
    await signedPost(t, completedEvent({ eventId: "evt_2", transactionId: "txn_2" }))
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(refundCalls).toBe(2)
    expect(salesPosts(fetchMock).some((post) => post.title.includes("refund failed"))).toBe(false)
  })

  it("posts a sandbox sale to #sales with its amount and dashboard links, mentioning the developer, never the buyer's email or user ID", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
    vi.stubEnv("DISCORD_MENTION_USER_ID", "4242")
    vi.stubEnv("SITE_URL", "https://vexcms.dev")
    const fetchMock = vi.fn(async (url: string | URL) =>
      String(url).startsWith(SALES_WEBHOOK)
        ? new Response("{}", { status: 200 })
        : new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })

    await signedPost(t, completedEvent({ customData: { listingName: "Ada", userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    const posts = salesPosts(fetchMock)
    expect(posts).toContainEqual({
      color: 0x57f287,
      description:
        "**$10.00**\n`txn_1`\n[Paddle](https://sandbox-vendors.paddle.com/transactions-v2/txn_1) · [Admin](https://vexcms.dev/admin/collections/foundingMembers)",
      footer: "🧪 Paddle sandbox",
      mention: "<@4242>",
      title: "💰 Founding sale",
    })
    expect(posts).toContainEqual({
      color: 0x99aab5,
      description: "A public name changed on /founding. [Review it](https://vexcms.dev/admin/collections/foundingListings)",
      footer: "🧪 Paddle sandbox",
      mention: null,
      title: "📝 Founding listing added",
    })
    const serialized = JSON.stringify(posts)
    expect(serialized.includes("buyer@example.com") || serialized.includes("Ada")).toBe(false)
    expect(serialized.includes(String(userId))).toBe(false)
  })

  it("posts disputes and refunds, a reversed dispute without a mention, and no sandbox prefix in production", async () => {
    vi.stubEnv("PADDLE_ENV", "production")
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
    vi.stubEnv("DISCORD_MENTION_USER_ID", "4242")
    const fetchMock = vi.fn(async (url: string | URL) =>
      String(url).startsWith(SALES_WEBHOOK)
        ? new Response("{}", { status: 200 })
        : new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    for (const event of [
      completedEvent({ eventId: "evt_1", transactionId: "txn_1" }),
      adjustmentEvent({ action: "chargeback", eventId: "evt_2", occurredAt: "2026-12-01T10:30:00Z", transactionId: "txn_1" }),
      adjustmentEvent({ action: "chargeback_reverse", eventId: "evt_3", occurredAt: "2026-12-01T11:00:00Z", transactionId: "txn_1" }),
      adjustmentEvent({ action: "refund", eventId: "evt_4", occurredAt: "2026-12-01T12:00:00Z", transactionId: "txn_1" }),
    ]) {
      await signedPost(t, event)
      await t.finishAllScheduledFunctions(vi.runAllTimers)
    }

    const description = "**$10.00**\n`txn_1`\n[Paddle](https://vendors.paddle.com/transactions-v2/txn_1)"
    expect(salesPosts(fetchMock)).toEqual([
      { color: 0x57f287, description, footer: "Paddle live", mention: "<@4242>", title: "💰 Founding sale" },
      { color: 0xe67e22, description, footer: "Paddle live", mention: "<@4242>", title: "⚠️ Founding dispute opened" },
      { color: 0x57f287, description, footer: "Paddle live", mention: null, title: "✅ Founding dispute reversed" },
      { color: 0xfee75c, description, footer: "Paddle live", mention: "<@4242>", title: "↩️ Founding refund" },
    ])
  })

  it("posts a listing when its name is added or changed, not when the same name is saved again", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
    const fetchMock = vi.fn(async (url: string | URL) =>
      String(url).startsWith(SALES_WEBHOOK)
        ? new Response("{}", { status: 200 })
        : new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))

    for (const displayName of ["Ada", "Ada", "Ada Lovelace"]) {
      await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName })
    }
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(salesPosts(fetchMock).flatMap((post) => (post.title.includes("📝") ? [post.title] : []))).toEqual([
      "📝 Founding listing added",
      "📝 Founding listing renamed",
    ])
  })

  it("an approved refund marks the member refunded and removes the listing; a stale chargeback after it changes nothing", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    await signedPost(t, adjustmentEvent({ action: "refund", eventId: "evt_2", occurredAt: "2026-12-01T11:00:00Z", transactionId: "txn_1" }))
    await signedPost(t, adjustmentEvent({ action: "chargeback", eventId: "evt_3", occurredAt: "2026-12-01T10:30:00Z", transactionId: "txn_1" }))

    expect((await members(t))[0]?.status).toBe("refunded")
    expect(await rows(t, "foundingListings")).toHaveLength(0)
  })

  it("keeps a refund that arrived before its transaction", async () => {
    const t = createConvexTest()
    await signedPost(t, adjustmentEvent({ action: "refund", eventId: "evt_2", occurredAt: "2026-12-01T11:00:00Z", transactionId: "txn_1" }))
    await signedPost(t, completedEvent({ eventId: "evt_1", transactionId: "txn_1" }))

    expect(await members(t)).toEqual([
      expect.objectContaining({ customerId: "ctm_txn_1", purchasedAt: Date.parse("2026-12-01T10:00:00Z"), status: "refunded" }),
    ])
  })

  it("posts at most 3 listing changes per checkout per hour; further renames still save", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
    const fetchMock = vi.fn(async (url: string | URL) =>
      String(url).startsWith(SALES_WEBHOOK)
        ? new Response("{}", { status: 200 })
        : new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))

    for (const displayName of ["One", "Two", "Three", "Four", "Five"]) {
      await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName })
    }
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(salesPosts(fetchMock).filter((post) => post.title.includes("📝"))).toHaveLength(3)
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Five"])
  })
})

describe("founding listing", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv("PADDLE_WEBHOOK_SECRET", SECRET)
    vi.stubEnv("PADDLE_FOUNDING_PRODUCT_ID", PRODUCT)
    vi.stubEnv("FOUNDING_SEAT_CAP", "5")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it("rejects saving details with no active membership, then saves and lists after the purchase", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })

    await expect(t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })).rejects.toThrow(
      "No active founding membership",
    )

    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))
    expect((await members(t))[0]).toEqual(expect.objectContaining({ status: "active", userId: String(userId) }))

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "  Ada Lovelace  " })
    expect(await rows(t, "foundingListings")).toEqual([expect.objectContaining({ displayName: "Ada Lovelace" })])
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Ada Lovelace"])
  })

  it("rejects empty details, an over-long display name and an invalid GitHub username; saves a username alone", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))

    await expect(t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "   " })).rejects.toThrow(
      "Enter a GitHub username",
    )
    await expect(t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "x".repeat(61) })).rejects.toThrow("1–60")
    await expect(t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { githubUsername: "no spaces" })).rejects.toThrow(
      "GitHub username",
    )

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { githubUsername: "@octocat" })
    expect((await members(t))[0]?.githubUsername).toBe("octocat")
  })

  it("ignores a typed GitHub username for a buyer whose account already carries one", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) => update({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx, data: { githubUsername: "verified-handle" }, id: userId }))
    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { githubUsername: "typed-over" })

    expect((await members(t))[0]?.githubUsername).toBe("verified-handle")
  })

  it("hides a disputed member from the README until the dispute is reversed", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    await signedPost(t, adjustmentEvent({ action: "chargeback", eventId: "evt_2", occurredAt: "2026-12-01T11:00:00Z", transactionId: "txn_1" }))
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual([])

    await signedPost(t, adjustmentEvent({ action: "chargeback_reverse", eventId: "evt_3", occurredAt: "2026-12-01T12:00:00Z", transactionId: "txn_1" }))
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Ada"])
  })

  it("self-service removeListing deletes the listing and posts a removed card", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
    vi.stubEnv("PADDLE_API_KEY", "pdl_sdbx_runtime")
    vi.stubEnv("PADDLE_ENV", "sandbox")
    const fetchMock = vi.fn(async (url: string | URL) =>
      String(url).startsWith(SALES_WEBHOOK)
        ? new Response("{}", { status: 200 })
        : new Response(JSON.stringify({ data: { email: "buyer@example.com" } }), { status: 200 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    const removed = await t.withIdentity(identity).mutation(api.founding.listing.removeListing, {})
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(removed).toBe(1)
    expect(await rows(t, "foundingListings")).toHaveLength(0)
    expect(salesPosts(fetchMock).some((post) => post.title === "📝 Founding listing removed")).toBe(true)
  })

  it("removes a listing by the member's email, case-insensitively", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await signedPost(t, completedEvent({ customData: { userId: String(userId) }, eventId: "evt_1", transactionId: "txn_1" }))
    await t.mutation(internal.founding.ingest.setMemberEmail, { email: "Ada@Example.com", transactionId: "txn_1" })
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    await expect(t.mutation(internal.founding.listing.removeByEmail, { email: "ada@example.com" })).resolves.toBe(1)
    expect(await rows(t, "foundingListings")).toHaveLength(0)
  })
})

describe("founding checkout availability", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("is unavailable until the price, product and cap are configured, then open", async () => {
    vi.stubEnv("PADDLE_FOUNDING_PRICE_ID", "")
    const t = createConvexTest()
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: null, status: "unavailable" })

    vi.stubEnv("PADDLE_FOUNDING_PRICE_ID", "pri_founding")
    vi.stubEnv("PADDLE_FOUNDING_PRODUCT_ID", PRODUCT)
    vi.stubEnv("FOUNDING_SEAT_CAP", "1")
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: "pri_founding", status: "open" })
  })
})
