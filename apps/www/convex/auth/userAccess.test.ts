// @vitest-environment edge-runtime
import { describe, expect, it } from "vitest"

import "../vex"

import { TABLE_SLUG_USERS, USER_ROLES } from "~/db/constants"
import { createConvexTest, insertTestUser } from "~/testing/createConvexTest"

import { api } from "../_generated/api"

describe("user resource access", () => {
  it("a user reads their own row without the ban and role fields", async () => {
    const t = createConvexTest()
    const { identity, userId } = await insertTestUser({ t, email: "a@test.local", roles: [USER_ROLES.user] })

    const doc = await t.withIdentity(identity).query(api.vex.get, { collection: TABLE_SLUG_USERS, id: String(userId) })

    expect(doc?.email).toBe("a@test.local")
    expect(doc?.name).toBe("Test user")
    expect(doc).not.toHaveProperty("roles")
    expect(doc).not.toHaveProperty("role")
    expect(doc).not.toHaveProperty("banned")
  })

  it("a user can't read another user's row", async () => {
    const t = createConvexTest()
    const { identity } = await insertTestUser({ t, email: "a@test.local", roles: [USER_ROLES.user] })
    const { userId: otherId } = await insertTestUser({ t, email: "b@test.local", roles: [USER_ROLES.user] })

    await expect(
      t.withIdentity(identity).query(api.vex.get, { collection: TABLE_SLUG_USERS, id: String(otherId) }),
    ).rejects.toThrow(/ACCESS_DENIED/)
  })

  it("a sessionless caller can't read any user's row", async () => {
    const t = createConvexTest()
    const { userId } = await insertTestUser({ t, email: "a@test.local", roles: [USER_ROLES.user] })

    await expect(t.query(api.vex.get, { collection: TABLE_SLUG_USERS, id: String(userId) })).rejects.toThrow(
      /ACCESS_DENIED/,
    )
  })
})
