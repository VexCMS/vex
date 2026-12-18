import type { BetterAuthOptions } from "better-auth"

import { describe, expect, it } from "vitest"

import { userDatabaseHooks } from "./userHooks"

type HookContext = Parameters<
  NonNullable<NonNullable<NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["user"]>["create"]>["before"]>
>[1]

function endpoint(path: string, params: Record<string, string> = {}): HookContext {
  // The hooks read only `path` and `params` of Better Auth's endpoint context.
  const context = { params, path }
  return context as unknown as HookContext
}

const BASE_USER = { createdAt: new Date(0), email: "a@example.com", emailVerified: false, id: "user_1", name: "Ada", updatedAt: new Date(0) }

const createBefore = userDatabaseHooks.create!.before!
const updateBefore = userDatabaseHooks.update!.before!

describe("userDatabaseHooks", () => {
  it("keeps githubUsername on a GitHub sign-up", async () => {
    const result = await createBefore({ ...BASE_USER, githubUsername: "octocat" }, endpoint("/callback/:id", { id: "github" }))
    expect(result).toEqual({ data: { ...BASE_USER, githubUsername: "octocat" } })
  })

  it("keeps githubUsername on the profile refresh of a GitHub sign-in", async () => {
    const result = await updateBefore({ githubUsername: "renamed" }, endpoint("/callback/:id", { id: "github" }))
    expect(result).toEqual({ data: { githubUsername: "renamed" } })
  })

  it("drops githubUsername from an email sign-up", async () => {
    const result = await createBefore({ ...BASE_USER, githubUsername: "someone-else" }, endpoint("/sign-up/email"))
    expect(result).toEqual({ data: BASE_USER })
  })

  it("drops githubUsername from update-user", async () => {
    const result = await updateBefore({ githubUsername: "someone-else", name: "Ada" }, endpoint("/update-user"))
    expect(result).toEqual({ data: { name: "Ada" } })
  })

  it("drops githubUsername from another provider's callback and from writes outside an endpoint", async () => {
    expect(await updateBefore({ githubUsername: "x" }, endpoint("/callback/:id", { id: "google" }))).toEqual({ data: {} })
    expect(await updateBefore({ githubUsername: "x" }, null)).toEqual({ data: {} })
  })

  it("still stamps the user role on anonymous users", async () => {
    const result = await createBefore({ ...BASE_USER, isAnonymous: true, roles: ["admin"] }, endpoint("/sign-in/anonymous"))
    expect(result).toEqual({ data: { ...BASE_USER, isAnonymous: true, roles: ["user"] } })
  })
})
