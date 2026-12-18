import { SEAT_HOLDING_STATUSES, TABLE_SLUG_FOUNDING_CLAIMS } from "@vexcms/paddle/collections"
import { ConvexError, v } from "convex/values"

import { create, find } from "~/vexcms/api"

import { query } from "../_generated/server"
import { vexMutation } from "../vex"
import { readFoundingEnv } from "./env"
import { findClaim, findMember } from "./lookup"
import { requireBuyer } from "./membership"
import { findMembersForUser, pickMembership } from "./members"
import { countSeatsTaken } from "./seats"

/**
 * Whether `/founding` may open a checkout, and for which price. `unavailable`
 * when the price, product or seat cap isn't configured on this deployment;
 * `soldOut` once the seats taken reach `FOUNDING_SEAT_CAP`. The webhook still
 * refunds any sale over the cap, so this is the first gate, not the only one.
 */
export const availability = query({
  args: {},
  returns: v.object({
    status: v.union(v.literal("open"), v.literal("soldOut"), v.literal("unavailable")),
    priceId: v.union(v.string(), v.null()),
  }),
  handler: async (ctx) => {
    const env = readFoundingEnv()
    if (!env.priceId || !env.productId || env.seatCap === null) {
      return { priceId: null, status: "unavailable" as const }
    }
    const seatsTaken = await countSeatsTaken({ ctx })
    return { priceId: env.priceId, status: seatsTaken >= env.seatCap ? ("soldOut" as const) : ("open" as const) }
  },
})

/**
 * The founding offer card's live numbers: whether the offer is open, how
 * many seats are taken and the cap. Mirrors `availability`'s status but
 * never returns the Paddle price ID, which the card never needs.
 */
export const offerStatus = query({
  args: {},
  returns: v.object({
    seatCap: v.union(v.number(), v.null()),
    seatsTaken: v.number(),
    status: v.union(v.literal("open"), v.literal("soldOut"), v.literal("unavailable")),
  }),
  handler: async (ctx) => {
    const env = readFoundingEnv()
    const seatsTaken = await countSeatsTaken({ ctx })
    if (!env.priceId || !env.productId || env.seatCap === null) {
      return { seatCap: null, seatsTaken, status: "unavailable" as const }
    }
    return { seatCap: env.seatCap, seatsTaken, status: seatsTaken >= env.seatCap ? ("soldOut" as const) : ("open" as const) }
  },
})

/** Open, unconsumed `foundingClaims` rows one user may hold at once. */
export const FOUNDING_CLAIMS_PER_USER_MAX = 5

/**
 * Records that the signed-in caller is about to pay a Paddle payment-link
 * transaction, so the webhook links the purchase to them. Calling it again
 * as the same user is a no-op and doesn't count against the per-user claim
 * cap.
 *
 * @throws ConvexError when signed out or a guest, already a member, the ID
 * isn't `txn_…`, the transaction is already complete, another account
 * claimed it, or the caller already holds `FOUNDING_CLAIMS_PER_USER_MAX`
 * unconsumed claims.
 */
export const claimTransaction = vexMutation({
  args: { transactionId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const buyer = await requireBuyer({ ctx })
    if (!args.transactionId.startsWith("txn_")) {
      throw new ConvexError("That isn't a Paddle checkout")
    }
    const members = await findMembersForUser({ ctx, userId: buyer.userId })
    const membership = pickMembership({ members })
    if (membership && (SEAT_HOLDING_STATUSES as readonly string[]).includes(membership.status)) {
      throw new ConvexError("You're already a founding member")
    }
    const member = await findMember({ ctx, transactionId: args.transactionId })
    if (member) {
      throw new ConvexError("This checkout is already complete")
    }
    const existingClaim = await findClaim({ ctx, transactionId: args.transactionId })
    if (existingClaim) {
      if (existingClaim.userId === buyer.userId) {
        return null
      }
      throw new ConvexError("Another account has claimed this checkout")
    }
    const claims = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_CLAIMS,
      ctx,
      withIndex: { name: "by_userId", range: (q) => q.eq("userId", buyer.userId) },
    })
    let unconsumed = 0
    for (const claim of claims) {
      if (!(await findMember({ ctx, transactionId: claim.transactionId }))) {
        unconsumed++
      }
    }
    if (unconsumed >= FOUNDING_CLAIMS_PER_USER_MAX) {
      throw new ConvexError("Too many open checkouts. Finish or contact support@vexcms.dev.")
    }
    await create({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_CLAIMS,
      ctx,
      data: { transactionId: args.transactionId, userId: buyer.userId },
    })
    return null
  },
})
