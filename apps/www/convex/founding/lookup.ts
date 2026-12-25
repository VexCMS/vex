import { TABLE_SLUG_FOUNDING_LISTINGS, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/stripe/collections"

import { find } from "~/vex/api"

import type { QueryCtx } from "../_generated/server"

/**
 * Every listing row for one payment (at most one in practice).
 *
 * @param props.ctx - Query or mutation context.
 * @param props.transactionId - The Stripe PaymentIntent ID (`pi_…`), stored as `transactionId`.
 * @returns The listing rows, possibly empty.
 */
export async function findListings(props: { ctx: QueryCtx; transactionId: string }) {
  return await find({
    access: { bypass: true },
    collection: TABLE_SLUG_FOUNDING_LISTINGS,
    ctx: props.ctx,
    withIndex: { name: "by_transactionId", range: (q) => q.eq("transactionId", props.transactionId) },
  })
}

/**
 * The founding member recorded for one payment, or `null`. Reads
 * through the vex server API with access bypassed: these tables are written
 * and read only by the webhook and the founding functions, never on a
 * signed-in user's behalf.
 *
 * @param props.ctx - Query or mutation context.
 * @param props.transactionId - The Stripe PaymentIntent ID (`pi_…`), stored as `transactionId`.
 * @returns The member row, or `null` when none is recorded yet.
 */
export async function findMember(props: { ctx: QueryCtx; transactionId: string }) {
  return await find({
    access: { bypass: true },
    collection: TABLE_SLUG_FOUNDING_MEMBERS,
    ctx: props.ctx,
    unique: true,
    withIndex: { name: "by_transactionId", range: (q) => q.eq("transactionId", props.transactionId) },
  })
}

