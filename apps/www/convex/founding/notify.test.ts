// @vitest-environment edge-runtime
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { createConvexTest } from "~/testing/createConvexTest"

import { internal } from "../_generated/api"

const SALES_WEBHOOK = "https://discord.test/api/webhooks/1/sales-token"

function discordFetch() {
  const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => new Response("{}", { status: 200 }))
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
