import type { Id } from "@convex/_generated/dataModel"

import { v } from "convex/values"

import { TABLE_SLUG_ACCOUNTS, TABLE_SLUG_USERS } from "~/db/constants"
import { find, get } from "~/vexcms/api"

import { query } from "./_generated/server"
import { findMembersForUser, pickMembership } from "./founding/members"
import { foundingMemberStatusValidator } from "./founding/validators"

/**
 * The signed-in caller's `/account` summary: their name, email, which
 * sign-in methods their account has (`hasPassword`/`hasGithub`, from the
 * `account` rows Better Auth keeps per provider), and their founding
 * membership status, or `null` when they're signed out or a guest.
 */
export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      email: v.string(),
      githubUsername: v.union(v.string(), v.null()),
      hasGithub: v.boolean(),
      hasPassword: v.boolean(),
      membershipStatus: v.union(foundingMemberStatusValidator, v.null()),
      name: v.string(),
    }),
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return null
    }
    const user = await get({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx, id: identity.subject as Id<"user"> })
    if (!user || user.isAnonymous === true) {
      return null
    }
    const accounts = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_ACCOUNTS,
      ctx,
      withIndex: { name: "by_userId", range: (q) => q.eq("userId", user._id) },
    })
    const members = await findMembersForUser({ ctx, userId: user._id })
    const membership = pickMembership({ members })
    return {
      email: user.email,
      githubUsername: user.githubUsername ?? null,
      hasGithub: accounts.some((account) => account.providerId === "github"),
      hasPassword: accounts.some((account) => account.providerId === "credential"),
      membershipStatus: membership?.status ?? null,
      name: user.name,
    }
  },
})
