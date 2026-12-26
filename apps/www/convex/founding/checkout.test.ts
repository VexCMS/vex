import stripeTest from "@convex-dev/stripe/test"
import { describe, expect, it } from "vitest"

import "../vex"

import { USER_ROLES } from "~/db/constants"
import { createConvexTest, insertTestUser } from "~/testing/createConvexTest"

import { api, components } from "../_generated/api"

/** Seeds the stripe component's own `checkout_sessions` row the way its real webhook handler would. */
async function seedCheckoutSession(
  t: ReturnType<typeof createConvexTest>,
  props: { complete?: boolean; metadata?: Record<string, string>; sessionId: string },
) {
  await t.mutation(components.stripe.private.handleCheckoutSessionCompleted, {
    metadata: props.metadata ?? {},
    mode: "payment",
    paymentStatus: props.complete === false ? "unpaid" : "paid",
    stripeCheckoutSessionId: props.sessionId,
    stripeCustomerId: "cus_1",
  })
}

describe("founding.checkout.sessionStatus", () => {
  it("is foreign for a signed-out caller, without reading the session at all", async () => {
    const t = createConvexTest()
    stripeTest.register(t)
    // No session is seeded for "cs_1" — if the handler read it before checking
    // auth this would still resolve (to "pending"), so this also proves the
    // signed-out check runs first.
    await expect(t.query(api.founding.checkout.sessionStatus, { sessionId: "cs_1" })).resolves.toEqual({ status: "foreign" })
  })

  it("stays pending for an authenticated caller before the session syncs complete", async () => {
    const t = createConvexTest()
    stripeTest.register(t)
    const { identity } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })

    await expect(t.withIdentity(identity).query(api.founding.checkout.sessionStatus, { sessionId: "cs_1" })).resolves.toEqual({
      status: "pending",
    })
  })

  it("is foreign once the synced session's metadata names a different user", async () => {
    const t = createConvexTest()
    stripeTest.register(t)
    const { identity, userId } = await insertTestUser({ email: "someone-else@test.local", roles: [USER_ROLES.user], t })
    await seedCheckoutSession(t, { metadata: { userId: "not_this_user" }, sessionId: "cs_1" })

    await expect(t.withIdentity(identity).query(api.founding.checkout.sessionStatus, { sessionId: "cs_1" })).resolves.toEqual({
      status: "foreign",
    })
    expect(String(userId)).not.toBe("not_this_user")
  })

  it("resolves for the session's own buyer, carrying whether they submitted GitHub/listing details", async () => {
    const t = createConvexTest()
    stripeTest.register(t)
    const { identity, userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    await seedCheckoutSession(t, { metadata: { githubUsername: "octocat", userId: String(userId) }, sessionId: "cs_1" })

    await expect(t.withIdentity(identity).query(api.founding.checkout.sessionStatus, { sessionId: "cs_1" })).resolves.toEqual({
      collected: true,
      status: "resolved",
    })
  })

  it("resolves uncollected when the buyer gave no GitHub username or listing name", async () => {
    const t = createConvexTest()
    stripeTest.register(t)
    const { identity, userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    await seedCheckoutSession(t, { metadata: { userId: String(userId) }, sessionId: "cs_1" })

    await expect(t.withIdentity(identity).query(api.founding.checkout.sessionStatus, { sessionId: "cs_1" })).resolves.toEqual({
      collected: false,
      status: "resolved",
    })
  })
})
