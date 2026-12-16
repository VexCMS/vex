import type { Id } from "@convex/_generated/dataModel"

import { SEAT_HOLDING_STATUSES, TABLE_SLUG_FOUNDING_CLAIMS, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { ConvexError, v } from "convex/values"

import { TABLE_SLUG_USERS } from "~/db/constants"
import { find, get, normalizeId, remove, update } from "~/vexcms/api"
import type { FoundingMember } from "~/vex.types"

import type { QueryCtx } from "../_generated/server"

import { vexInternalMutation } from "../vex"
import { findMember } from "./lookup"

/**
 * Every founding member row linked to one user (`by_userId`).
 *
 * @param props.ctx - Query or mutation context.
 * @param props.userId - The host-app user `_id`, as stored on `foundingMembers.userId`.
 * @returns The linked rows, possibly empty.
 */
export async function findMembersForUser(props: { ctx: QueryCtx; userId: string }): Promise<FoundingMember[]> {
  return await find({
    access: { bypass: true },
    collection: TABLE_SLUG_FOUNDING_MEMBERS,
    ctx: props.ctx,
    withIndex: { name: "by_userId", range: (q) => q.eq("userId", props.userId) },
  })
}

/**
 * The caller's member row that holds a seat (`active` or `disputed`), else
 * the most recent by `lastEventAt`, else `null`.
 *
 * @param props.members - The caller's rows (`findMembersForUser`'s result).
 * @returns The seat-holding row, the most recent row, or `null` when `members` is empty.
 */
export function pickMembership(props: { members: FoundingMember[] }): FoundingMember | null {
  const seatHolding = props.members.find((member) => (SEAT_HOLDING_STATUSES as readonly string[]).includes(member.status))
  if (seatHolding) {
    return seatHolding
  }
  if (props.members.length === 0) {
    return null
  }
  return props.members.reduce((latest, member) => (member.lastEventAt > latest.lastEventAt ? member : latest))
}

/**
 * The www user a purchase may be linked to: `userId` normalizes to `user`,
 * the row exists, and it isn't anonymous.
 *
 * @param props.ctx - Query or mutation context.
 * @param props.userId - The claimed host-app user ID, or `null`.
 * @returns The user's `_id` and `githubUsername`, or `null` when it can't be linked.
 */
export async function resolveBuyer(props: {
  ctx: QueryCtx
  userId: string | null
}): Promise<{ githubUsername: string | null; userId: Id<"user"> } | null> {
  if (!props.userId) {
    return null
  }
  const normalized = normalizeId({ collection: TABLE_SLUG_USERS, ctx: props.ctx, id: props.userId })
  if (!normalized) {
    return null
  }
  const user = await get({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx: props.ctx, id: normalized })
  if (!user || user.isAnonymous === true) {
    return null
  }
  return { githubUsername: user.githubUsername ?? null, userId: normalized }
}

/**
 * Clears `userId` on every member row of a deleted user and deletes their
 * claims. Purchase records and listings stay.
 *
 * @returns How many member rows were unlinked.
 */
export const unlinkUser = vexInternalMutation({
  args: { userId: v.string() },
  returns: v.number(),
  handler: async (ctx, args) => {
    const members = await findMembersForUser({ ctx, userId: args.userId })
    for (const member of members) {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx, data: { userId: undefined }, id: member._id })
    }
    const claims = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_CLAIMS,
      ctx,
      withIndex: { name: "by_userId", range: (q) => q.eq("userId", args.userId) },
    })
    if (claims.length > 0) {
      await remove({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_CLAIMS, ctx, ids: claims.map((claim) => claim._id) })
    }
    return members.length
  },
})

/**
 * Support tool: links one transaction's member row to a user (`resolveBuyer` must accept them).
 * `pnpm --filter www exec convex run founding/members:linkUser '{"transactionId":"txn_…","userId":"…"}'`
 *
 * @throws ConvexError when the member row is missing, already linked, or the user can't buy.
 */
export const linkUser = vexInternalMutation({
  args: { transactionId: v.string(), userId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const member = await findMember({ ctx, transactionId: args.transactionId })
    if (!member) {
      throw new ConvexError("No founding member row for that transaction")
    }
    if (member.userId) {
      throw new ConvexError("This checkout is already linked to a user")
    }
    const buyer = await resolveBuyer({ ctx, userId: args.userId })
    if (!buyer) {
      throw new ConvexError("That user can't be linked to a founding purchase")
    }
    await update({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx, data: { userId: buyer.userId }, id: member._id })
    return null
  },
})
