// @vitest-environment edge-runtime
import { TABLE_SLUG_FOUNDING_CLAIMS, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { ConvexError } from "convex/values"
import { afterEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { TABLE_SLUG_USERS, USER_ROLES } from "~/db/constants"
import { createConvexTest, insertTestUser } from "~/testing/createConvexTest"
import { create, find, update } from "~/vexcms/api"

import { api } from "../_generated/api"

const SALES_WEBHOOK = "https://discord.test/api/webhooks/1/sales-token"

describe("founding.membership.mine", () => {
  it("is signedOut with no session", async () => {
    const t = createConvexTest()
    await expect(t.query(api.founding.membership.mine, {})).resolves.toEqual({ account: "signedOut" })
  })

  it("is guest for an anonymous session", async () => {
    const t = createConvexTest()
    const { identity } = await insertTestUser({ email: "guest@test.local", isAnonymous: true, roles: [USER_ROLES.user], t })
    await expect(t.withIdentity(identity).query(api.founding.membership.mine, {})).resolves.toEqual({ account: "guest" })
  })

  it("reports member: null for a user with no rows", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await expect(t.withIdentity(identity).query(api.founding.membership.mine, {})).resolves.toEqual({
      account: "user",
      githubUsername: null,
      member: null,
      userId: String(userId),
    })
  })

  it("picks the active row over a refunded one, with its listing name", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "refunded", transactionId: "txn_old", userId: String(userId) },
      }),
    )
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 2, status: "active", transactionId: "txn_active", userId: String(userId) },
      }),
    )
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    await expect(t.withIdentity(identity).query(api.founding.membership.mine, {})).resolves.toEqual({
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: "Ada", status: "active", transactionId: "txn_active" },
      userId: String(userId),
    })
  })
})

describe("founding.listing.saveDetails", () => {
  it("saves a name for an active member", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "active", transactionId: "txn_1", userId: String(userId) },
      }),
    )

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    const member = await t.withIdentity(identity).query(api.founding.membership.mine, {})
    expect(member).toMatchObject({ member: { listingName: "Ada" } })
  })

  it("throws as a guest", async () => {
    const t = createConvexTest()
    const { identity } = await insertTestUser({ email: "guest@test.local", isAnonymous: true, roles: [USER_ROLES.user], t })
    await expect(t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })).rejects.toThrow(
      "Sign in to continue",
    )
  })

  it("ignores a typed username for a GitHub-linked account", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) => update({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx, data: { githubUsername: "verified" }, id: userId }))
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "active", transactionId: "txn_1", userId: String(userId) },
      }),
    )

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { githubUsername: "typed-over" })

    const [member] = await t.run((ctx) => find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx }))
    expect(member?.githubUsername).toBe("verified")
  })

  it("clears a password member's stored username when the argument is empty", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { githubUsername: "octocat", lastEventAt: 1, status: "active", transactionId: "txn_1", userId: String(userId) },
      }),
    )

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { githubUsername: "" })

    const [member] = await t.run((ctx) => find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx }))
    expect(member?.githubUsername).toBeUndefined()
  })

  it("omitting the argument leaves the stored username untouched", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { githubUsername: "octocat", lastEventAt: 1, status: "active", transactionId: "txn_1", userId: String(userId) },
      }),
    )

    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    const [member] = await t.run((ctx) => find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx }))
    expect(member?.githubUsername).toBe("octocat")
  })
})

describe("founding.listing.removeListing", () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it("deletes the listing and posts a removed card", async () => {
    vi.useFakeTimers()
    vi.stubEnv("DISCORD_WEBHOOK_SALES", SALES_WEBHOOK)
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "active", transactionId: "txn_1", userId: String(userId) },
      }),
    )
    await t.withIdentity(identity).mutation(api.founding.listing.saveDetails, { displayName: "Ada" })

    const removed = await t.withIdentity(identity).mutation(api.founding.listing.removeListing, {})
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(removed).toBe(1)
    expect(fetchMock).toHaveBeenCalled()
  })
})

describe("founding.checkout.claimTransaction", () => {
  it("creates a claim, and is a no-op for the same user again", async () => {
    const t = createConvexTest()
    const { identity } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })

    await t.withIdentity(identity).mutation(api.founding.checkout.claimTransaction, { transactionId: "txn_1" })
    await t.withIdentity(identity).mutation(api.founding.checkout.claimTransaction, { transactionId: "txn_1" })
  })

  it("throws for another user's claimed transaction", async () => {
    const t = createConvexTest()
    const { identity: first } = await insertTestUser({ email: "first@test.local", roles: [USER_ROLES.user], t })
    const { identity: second } = await insertTestUser({ email: "second@test.local", roles: [USER_ROLES.user], t })

    await t.withIdentity(first).mutation(api.founding.checkout.claimTransaction, { transactionId: "txn_1" })
    await expect(t.withIdentity(second).mutation(api.founding.checkout.claimTransaction, { transactionId: "txn_1" })).rejects.toThrow(
      ConvexError,
    )
  })

  it("throws for a completed transaction", async () => {
    const t = createConvexTest()
    const { identity } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "active", transactionId: "txn_1" },
      }),
    )

    await expect(t.withIdentity(identity).mutation(api.founding.checkout.claimTransaction, { transactionId: "txn_1" })).rejects.toThrow(
      "already complete",
    )
  })

  it("throws for a caller who already holds a seat", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "active", transactionId: "txn_existing", userId: String(userId) },
      }),
    )

    await expect(t.withIdentity(identity).mutation(api.founding.checkout.claimTransaction, { transactionId: "txn_2" })).rejects.toThrow(
      "already a founding member",
    )
  })

  it("succeeds for a buyer whose only membership is refunded", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "refunded", transactionId: "txn_old", userId: String(userId) },
      }),
    )

    await t.withIdentity(identity).mutation(api.founding.checkout.claimTransaction, { transactionId: "txn_2" })
  })

  it("caps unconsumed claims per user, but a claim whose transaction already has a member row doesn't count", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "refunded", transactionId: "txn_consumed", userId: String(userId) },
      }),
    )
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_CLAIMS,
        ctx,
        data: { transactionId: "txn_consumed", userId: String(userId) },
      }),
    )
    for (const transactionId of ["txn_1", "txn_2", "txn_3", "txn_4", "txn_5"]) {
      await t.withIdentity(identity).mutation(api.founding.checkout.claimTransaction, { transactionId })
    }

    await expect(t.withIdentity(identity).mutation(api.founding.checkout.claimTransaction, { transactionId: "txn_6" })).rejects.toThrow(
      "Too many open checkouts",
    )
  })

  it("throws for an ID that isn't a Paddle transaction", async () => {
    const t = createConvexTest()
    const { identity } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })

    await expect(t.withIdentity(identity).mutation(api.founding.checkout.claimTransaction, { transactionId: "abc" })).rejects.toThrow(
      "Paddle checkout",
    )
  })
})
