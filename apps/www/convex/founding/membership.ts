import type { Id } from "@convex/_generated/dataModel"

import { SEAT_HOLDING_STATUSES } from "@vexcms/stripe/collections"
import { ConvexError, v } from "convex/values"

import { TABLE_SLUG_USERS } from "~/db/constants"
import { get } from "~/vex/api"

import type { QueryCtx } from "../_generated/server"

import { query } from "../_generated/server"
import { findListings } from "./lookup"
import { findMembersForUser, pickMembership } from "./members"
import { findMySeatIndex } from "./seats"
import { foundingMemberStatusValidator } from "./validators"

/**
 * The signed-in, non-anonymous buyer the caller's session resolves to.
 *
 * @throws ConvexError("Sign in to continue") for no session or a guest.
 */
export async function requireBuyer(props: { ctx: QueryCtx }): Promise<{ githubUsername: string | null; userId: Id<"user"> }> {
  const identity = await props.ctx.auth.getUserIdentity()
  if (!identity) {
    throw new ConvexError("Sign in to continue")
  }
  const user = await get({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx: props.ctx, id: identity.subject as Id<"user"> })
  if (!user || user.isAnonymous === true) {
    throw new ConvexError("Sign in to continue")
  }
  return { githubUsername: user.githubUsername ?? null, userId: user._id }
}

/**
 * The caller's founding state for `/founding`: `signedOut` with no session,
 * `guest` for an anonymous session, otherwise the account's GitHub username
 * and its membership (`pickMembership`) with the listing name, or
 * `member: null`.
 */
export const mine = query({
  args: {},
  returns: v.union(
    v.object({ account: v.literal("signedOut") }),
    v.object({ account: v.literal("guest") }),
    v.object({
      account: v.literal("user"),
      githubUsername: v.union(v.string(), v.null()),
      member: v.union(
        v.null(),
        v.object({
          githubUsername: v.union(v.string(), v.null()),
          listingName: v.union(v.string(), v.null()),
          mySeatIndex: v.union(v.number(), v.null()),
          status: foundingMemberStatusValidator,
          transactionId: v.string(),
        }),
      ),
      userId: v.string(),
    }),
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return { account: "signedOut" as const }
    }
    const user = await get({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx, id: identity.subject as Id<"user"> })
    if (!user || user.isAnonymous === true) {
      return { account: "guest" as const }
    }
    const members = await findMembersForUser({ ctx, userId: user._id })
    const membership = pickMembership({ members })
    const member = membership
      ? {
          githubUsername: membership.githubUsername ?? null,
          listingName: (await findListings({ ctx, transactionId: membership.transactionId }))[0]?.displayName ?? null,
          mySeatIndex: (SEAT_HOLDING_STATUSES as readonly string[]).includes(membership.status)
            ? await findMySeatIndex({ ctx, member: membership })
            : null,
          status: membership.status,
          transactionId: membership.transactionId,
        }
      : null
    return {
      account: "user" as const,
      githubUsername: user.githubUsername ?? null,
      member,
      userId: user._id,
    }
  },
})
