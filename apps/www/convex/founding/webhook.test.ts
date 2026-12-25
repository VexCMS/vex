import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { TABLE_SLUG_USERS, USER_ROLES } from "~/db/constants"
import { createConvexTest, insertTestUser } from "~/testing/createConvexTest"
import { find, update } from "~/vex/api"

import { api, internal } from "../_generated/api"

const AMOUNT = 79_500
const T0 = Date.parse("2026-12-01T10:00:00Z")

function checkoutCompletedEvent(props: {
  amount?: number
  checkoutData?: Record<string, string>
  customerId?: null | string
  email?: null | string
  eventId: string
  occurredAt?: number
  paymentIntentId: string
}) {
  return {
    amount: props.amount ?? AMOUNT,
    checkoutData: props.checkoutData ?? {},
    currency: "usd",
    customerId: props.customerId ?? `cus_${props.paymentIntentId}`,
    email: props.email === undefined ? "buyer@example.com" : props.email,
    eventId: props.eventId,
    eventType: "checkout.session.completed" as const,
    kind: "checkoutCompleted" as const,
    occurredAt: props.occurredAt ?? T0,
    paymentIntentId: props.paymentIntentId,
  }
}

function refundEvent(props: { eventId: string; full?: boolean; occurredAt: number; paymentIntentId: string }) {
  return {
    amount: AMOUNT,
    currency: "usd",
    eventId: props.eventId,
    eventType: "charge.refunded" as const,
    full: props.full ?? true,
    kind: "refund" as const,
    occurredAt: props.occurredAt,
    paymentIntentId: props.paymentIntentId,
  }
}

function disputeEvent(props: {
  eventId: string
  eventType?: "charge.dispute.closed" | "charge.dispute.created" | "radar.early_fraud_warning.created"
  occurredAt: number
  paymentIntentId: string
  status?: null | string
}) {
  return {
    amount: AMOUNT,
    currency: "usd",
    eventId: props.eventId,
    eventType: props.eventType ?? ("charge.dispute.created" as const),
    kind: "dispute" as const,
    occurredAt: props.occurredAt,
    paymentIntentId: props.paymentIntentId,
    status: props.status ?? null,
  }
}

async function members(t: ReturnType<typeof createConvexTest>) {
  return rows(t, "foundingMembers")
}

async function rows<TCollection extends "foundingListings" | "foundingMembers" | "stripeEvents">(
  t: ReturnType<typeof createConvexTest>,
  collection: TCollection,
) {
  return t.run((ctx) => find({ access: { bypass: true }, collection, ctx }))
}

function apply(t: ReturnType<typeof createConvexTest>, event: unknown) {
  return t.mutation(internal.founding.ingest.applyStripeEvent, { event: event as never })
}

describe("applyStripeEvent", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv("STRIPE_FOUNDING_PRICE_ID", "price_founding")
    vi.stubEnv("FOUNDING_SEAT_CAP", "2")
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_runtime")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("records an active member once, however often the same event is delivered, and links it once", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    const event = checkoutCompletedEvent({ checkoutData: { userId: String(userId) }, eventId: "evt_1", paymentIntentId: "pi_1" })

    await apply(t, event)
    await apply(t, event)

    expect(await members(t)).toEqual([
      expect.objectContaining({ customerId: "cus_pi_1", email: "buyer@example.com", status: "active", transactionId: "pi_1", userId: String(userId) }),
    ])
    expect(await rows(t, "stripeEvents")).toHaveLength(1)
  })

  it("throws, without keeping the ledger row, when FOUNDING_SEAT_CAP isn't configured, so the component redelivers", async () => {
    vi.stubEnv("FOUNDING_SEAT_CAP", "")
    const t = createConvexTest()

    await expect(apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))).rejects.toThrow("Founding checkout is not configured")
    expect(await rows(t, "stripeEvents")).toHaveLength(0)
  })

  it("marks a sale over the cap overCap and refunds it through the Stripe API, keyed by the PaymentIntent id", async () => {
    vi.stubEnv("FOUNDING_SEAT_CAP", "1")
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "re_auto", status: "succeeded" }), { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()

    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))
    await apply(t, checkoutCompletedEvent({ eventId: "evt_2", paymentIntentId: "pi_2" }))
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    const overCapMember = (await members(t)).find((member) => member.transactionId === "pi_2")
    expect(overCapMember?.status).toBe("overCap")
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.stripe.com/v1/refunds",
      expect.objectContaining({
        body: new URLSearchParams({ "metadata[note]": "Founding member seats sold out", payment_intent: "pi_2" }),
        headers: expect.objectContaining({ "Idempotency-Key": "pi_2" }),
        method: "POST",
      }),
    )
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: "price_founding", status: "soldOut" })
  })

  it("the auto refund of an overCap sale keeps it overCap", async () => {
    vi.stubEnv("FOUNDING_SEAT_CAP", "1")
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))
    await apply(t, checkoutCompletedEvent({ eventId: "evt_2", paymentIntentId: "pi_2" }))

    await apply(t, refundEvent({ eventId: "evt_3", occurredAt: T0 + 60_000, paymentIntentId: "pi_2" }))

    expect((await members(t)).find((member) => member.transactionId === "pi_2")?.status).toBe("overCap")
  })

  it("opens, reverses and loses a dispute: created disputes without removing the listing; won restores active; lost refunds and removes it", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ checkoutData: { listingName: "Ada" }, eventId: "evt_1", paymentIntentId: "pi_1" }))

    await apply(t, disputeEvent({ eventId: "evt_2", eventType: "charge.dispute.created", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))
    expect((await members(t))[0]?.status).toBe("disputed")
    expect(await rows(t, "foundingListings")).toHaveLength(1)

    await apply(t, disputeEvent({ eventId: "evt_3", eventType: "charge.dispute.closed", occurredAt: T0 + 120_000, paymentIntentId: "pi_1", status: "won" }))
    expect((await members(t))[0]?.status).toBe("active")

    await apply(t, disputeEvent({ eventId: "evt_4", eventType: "charge.dispute.closed", occurredAt: T0 + 180_000, paymentIntentId: "pi_1", status: "lost" }))
    expect((await members(t))[0]?.status).toBe("refunded")
    expect(await rows(t, "foundingListings")).toHaveLength(0)
  })

  it("notifies a radar early fraud warning without changing the member's status", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))

    await apply(t, disputeEvent({ eventId: "evt_2", eventType: "radar.early_fraud_warning.created", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.status).toBe("active")
  })

  it("an approved refund marks the member refunded and removes the listing; a stale dispute before it changes nothing once it arrives after", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ checkoutData: { listingName: "Ada" }, eventId: "evt_1", paymentIntentId: "pi_1" }))

    await apply(t, refundEvent({ eventId: "evt_2", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))
    await apply(t, disputeEvent({ eventId: "evt_3", eventType: "charge.dispute.created", occurredAt: T0 + 30_000, paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.status).toBe("refunded")
    expect(await rows(t, "foundingListings")).toHaveLength(0)
  })

  it("a partial refund only notifies, keeping the member active", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", paymentIntentId: "pi_1" }))

    await apply(t, refundEvent({ eventId: "evt_2", full: false, occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.status).toBe("active")
  })

  it("keeps a refund that arrived before its checkout", async () => {
    const t = createConvexTest()
    await apply(t, refundEvent({ eventId: "evt_2", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))
    await apply(t, checkoutCompletedEvent({ eventId: "evt_1", occurredAt: T0, paymentIntentId: "pi_1" }))

    expect(await members(t)).toEqual([expect.objectContaining({ customerId: "cus_pi_1", purchasedAt: T0, status: "refunded" })])
  })

  it("keeps a member disputed when its checkout.session.completed arrives after the dispute, even though the dispute event's own timestamp is older", async () => {
    const t = createConvexTest()
    await apply(t, disputeEvent({ eventId: "evt_1", eventType: "charge.dispute.created", occurredAt: 781, paymentIntentId: "pi_1" }))
    expect((await members(t))[0]?.status).toBe("disputed")

    await apply(t, checkoutCompletedEvent({ eventId: "evt_2", occurredAt: 782, paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.status).toBe("disputed")
  })

  it("stores the GitHub username and listing name the buyer entered before paying, re-validating them", async () => {
    const t = createConvexTest()
    await apply(t, checkoutCompletedEvent({ checkoutData: { githubUsername: "octocat", listingName: "  Octo  Studio " }, eventId: "evt_1", paymentIntentId: "pi_1" }))
    await apply(t, checkoutCompletedEvent({ checkoutData: { githubUsername: "not valid", listingName: "x".repeat(61) }, eventId: "evt_2", paymentIntentId: "pi_2" }))

    const founders = await members(t)
    expect(founders.find((member) => member.transactionId === "pi_1")?.githubUsername).toBe("octocat")
    expect(founders.find((member) => member.transactionId === "pi_2")?.githubUsername).toBeUndefined()
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Octo Studio"])
  })

  it("stores the linked user's verified GitHub username over a typed one", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) => update({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx, data: { githubUsername: "verified-handle" }, id: userId }))

    await apply(t, checkoutCompletedEvent({ checkoutData: { githubUsername: "typed", userId: String(userId) }, eventId: "evt_1", paymentIntentId: "pi_1" }))

    expect((await members(t))[0]?.githubUsername).toBe("verified-handle")
  })
})

describe("founding listing", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv("FOUNDING_SEAT_CAP", "5")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it("rejects saving details with no active membership, then saves and lists after the purchase", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })

    await expect(t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })).rejects.toThrow("No active founding membership")

    await apply(t, checkoutCompletedEvent({ checkoutData: { userId: String(userId) }, eventId: "evt_1", paymentIntentId: "pi_1" }))
    expect((await members(t))[0]).toEqual(expect.objectContaining({ status: "active", userId: String(userId) }))

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "  Ada Lovelace  " })
    expect(await rows(t, "foundingListings")).toEqual([expect.objectContaining({ displayName: "Ada Lovelace" })])
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Ada Lovelace"])
  })

  it("hides a disputed member from the README until the dispute is reversed", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await apply(t, checkoutCompletedEvent({ checkoutData: { userId: String(userId) }, eventId: "evt_1", paymentIntentId: "pi_1" }))
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    await apply(t, disputeEvent({ eventId: "evt_2", eventType: "charge.dispute.created", occurredAt: T0 + 60_000, paymentIntentId: "pi_1" }))
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual([])

    await apply(t, disputeEvent({ eventId: "evt_3", eventType: "charge.dispute.closed", occurredAt: T0 + 120_000, paymentIntentId: "pi_1", status: "won" }))
    await expect(t.query(internal.founding.listing.readme, {})).resolves.toEqual(["Ada"])
  })

  it("removes a listing by the member's email, case-insensitively", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "ada@test.local", roles: [USER_ROLES.user], t })
    await apply(t, checkoutCompletedEvent({ checkoutData: { userId: String(userId) }, email: "Ada@Example.com", eventId: "evt_1", paymentIntentId: "pi_1" }))
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    await expect(t.mutation(internal.founding.listing.removeByEmail, { email: "ada@example.com" })).resolves.toBe(1)
    expect(await rows(t, "foundingListings")).toHaveLength(0)
  })
})

describe("founding checkout availability", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("is unavailable until the price and the cap are configured, then open", async () => {
    vi.stubEnv("STRIPE_FOUNDING_PRICE_ID", "")
    const t = createConvexTest()
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: null, status: "unavailable" })

    vi.stubEnv("STRIPE_FOUNDING_PRICE_ID", "price_founding")
    vi.stubEnv("FOUNDING_SEAT_CAP", "1")
    await expect(t.query(api.founding.checkout.availability, {})).resolves.toEqual({ priceId: "price_founding", status: "open" })
  })
})
