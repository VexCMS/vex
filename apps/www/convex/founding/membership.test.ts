// @vitest-environment edge-runtime
import { TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/stripe/collections"
import { afterEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { TABLE_SLUG_USERS, USER_ROLES } from "~/db/constants"
import { createConvexTest, insertTestUser } from "~/testing/createConvexTest"
import { create, find, system, update } from "~/vex/api"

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
      member: { githubUsername: null, listingName: "Ada", mySeatIndex: 1, status: "active", transactionId: "txn_active" },
      userId: String(userId),
    })
  })

  it("ranks the caller 2nd when another seat-holding member purchased earlier", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, purchasedAt: 100, status: "active", transactionId: "txn_first", userId: "someone_else" },
      }),
    )
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 2, purchasedAt: 200, status: "active", transactionId: "txn_second", userId: String(userId) },
      }),
    )

    const result = await t.withIdentity(identity).query(api.founding.membership.mine, {})
    expect(result.account === "user" ? result.member?.mySeatIndex : undefined).toBe(2)
  })

  it("excludes a refunded member (not seat-holding) from the rank", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, purchasedAt: 100, status: "refunded", transactionId: "txn_refunded", userId: "someone_else" },
      }),
    )
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 2, purchasedAt: 200, status: "active", transactionId: "txn_active2", userId: String(userId) },
      }),
    )

    const result = await t.withIdentity(identity).query(api.founding.membership.mine, {})
    expect(result.account === "user" ? result.member?.mySeatIndex : undefined).toBe(1)
  })

  it("reports mySeatIndex: null when the caller holds no seat", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ email: "user@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "refunded", transactionId: "txn_refunded_self", userId: String(userId) },
      }),
    )

    const result = await t.withIdentity(identity).query(api.founding.membership.mine, {})
    expect(result.account === "user" ? result.member?.mySeatIndex : undefined).toBeNull()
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
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    const removed = await t.withIdentity(identity).mutation(api.founding.listing.removeListing, {})
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    expect(removed).toBe(1)
    expect(fetchMock).toHaveBeenCalled()
  })
})
