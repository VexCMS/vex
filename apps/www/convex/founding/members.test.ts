// @vitest-environment edge-runtime
import { internal } from "@convex/_generated/api"
import { TABLE_SLUG_FOUNDING_CLAIMS, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { ConvexError } from "convex/values"
import { afterEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { TABLE_SLUG_USERS, USER_ROLES } from "~/db/constants"
import { createConvexTest, insertTestUser } from "~/testing/createConvexTest"
import { create, find, remove } from "~/vexcms/api"

import { api } from "../_generated/api"
import { resolveBuyer } from "./members"

describe("resolveBuyer", () => {
  it("resolves a real, non-anonymous user to their id and githubUsername", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })

    const buyer = await t.run((ctx) => resolveBuyer({ ctx, userId: String(userId) }))

    expect(buyer).toEqual({ githubUsername: null, userId })
  })

  it("returns null for an anonymous user, a malformed id, and a deleted user", async () => {
    const t = createConvexTest()
    const { userId: anonId } = await insertTestUser({ email: "anon@test.local", isAnonymous: true, roles: [USER_ROLES.user], t })
    const { userId: deletedId } = await insertTestUser({ email: "gone@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) => remove({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx, ids: [deletedId] }))

    expect(await t.run((ctx) => resolveBuyer({ ctx, userId: String(anonId) }))).toBeNull()
    expect(await t.run((ctx) => resolveBuyer({ ctx, userId: "not-an-id" }))).toBeNull()
    expect(await t.run((ctx) => resolveBuyer({ ctx, userId: String(deletedId) }))).toBeNull()
  })
})

describe("unlinkUser", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("clears userId on every linked member row and deletes claims", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "active", transactionId: "txn_1", userId: String(userId) },
      }),
    )
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "refunded", transactionId: "txn_2", userId: String(userId) },
      }),
    )
    await t.run((ctx) =>
      create({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_CLAIMS, ctx, data: { transactionId: "txn_3", userId: String(userId) } }),
    )

    const unlinked = await t.mutation(internal.founding.members.unlinkUser, { userId: String(userId) })

    expect(unlinked).toBe(2)
    const members = await t.run((ctx) => find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx }))
    expect(members.every((member) => member.userId === undefined)).toBe(true)
    expect(await t.run((ctx) => find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_CLAIMS, ctx }))).toHaveLength(0)
  })

  it("is a no-op for a user with no rows", async () => {
    const t = createConvexTest()
    expect(await t.mutation(internal.founding.members.unlinkUser, { userId: "k570000000000000000000000000" })).toBe(0)
  })

  it("unlinks through a user delete in the www admin, after scheduled functions finish", async () => {
    vi.useFakeTimers()
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    const { identity: adminIdentity } = await insertTestUser({ email: "admin@test.local", roles: [USER_ROLES.admin], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "active", transactionId: "txn_1", userId: String(userId) },
      }),
    )

    await t.withIdentity(adminIdentity).mutation(api.vex.remove, { collection: TABLE_SLUG_USERS, ids: [String(userId)] })
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    const [member] = await t.run((ctx) => find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx }))
    expect(member?.userId).toBeUndefined()
  })
})

describe("linkUser", () => {
  it("links an unlinked row, and throws for one already linked", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ email: "buyer@test.local", roles: [USER_ROLES.user], t })
    await t.run((ctx) =>
      create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { lastEventAt: 1, status: "active", transactionId: "txn_1" },
      }),
    )

    await t.mutation(internal.founding.members.linkUser, { transactionId: "txn_1", userId: String(userId) })
    const [member] = await t.run((ctx) => find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx }))
    expect(member?.userId).toBe(String(userId))

    await expect(t.mutation(internal.founding.members.linkUser, { transactionId: "txn_1", userId: String(userId) })).rejects.toThrow(ConvexError)
  })
})
