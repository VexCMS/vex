import { SEAT_HOLDING_STATUSES, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/stripe/collections"

import { find } from "~/vex/api"

import type { QueryCtx } from "../_generated/server"

/**
 * Counts the founding seats taken: members whose status holds a seat
 * (`active` or `disputed`), read per status through the `by_status` index.
 *
 * @param props.ctx - Query or mutation context.
 * @param props.excludeTransactionId - A transaction to leave out, so the sale being decided isn't counted against itself.
 * @returns The number of seats taken.
 */
export async function countSeatsTaken(props: { ctx: QueryCtx; excludeTransactionId?: string }): Promise<number> {
  let count = 0
  for (const status of SEAT_HOLDING_STATUSES) {
    const members = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_MEMBERS,
      ctx: props.ctx,
      withIndex: { name: "by_status", range: (q) => q.eq("status", status) },
    })
    count += members.filter((member) => member.transactionId !== props.excludeTransactionId).length
  }
  return count
}

/**
 * The caller's 1-based rank among seat-holding members (`active` or
 * `disputed`) by purchase order: 1 for whichever seat-holding row bought
 * first, 2 for the next, and so on — `1 + the count of seat-holding members
 * whose `purchasedAt` is strictly before the caller's own. A member with no
 * `purchasedAt` (a dispute that arrived before its `checkout.session.completed`)
 * sorts last. Ties break by `transactionId` so the order is total and stable.
 *
 * @param props.ctx - Query or mutation context.
 * @param props.member - The caller's own seat-holding row.
 * @returns The 1-based rank.
 */
export async function findMySeatIndex(props: { ctx: QueryCtx; member: { purchasedAt?: number; transactionId: string } }): Promise<number> {
  let index = 1
  for (const status of SEAT_HOLDING_STATUSES) {
    const members = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_MEMBERS,
      ctx: props.ctx,
      withIndex: { name: "by_status", range: (q) => q.eq("status", status) },
    })
    for (const other of members) {
      if (other.transactionId === props.member.transactionId) {
        continue
      }
      if (purchasedBefore({ earlier: other, than: props.member })) {
        index++
      }
    }
  }
  return index
}

/** Whether `earlier` was purchased strictly before `than`, missing `purchasedAt` sorting last, ties broken by `transactionId`. */
function purchasedBefore(props: {
  earlier: { purchasedAt?: number; transactionId: string }
  than: { purchasedAt?: number; transactionId: string }
}): boolean {
  const earlierAt = props.earlier.purchasedAt ?? Number.POSITIVE_INFINITY
  const thanAt = props.than.purchasedAt ?? Number.POSITIVE_INFINITY
  if (earlierAt !== thanAt) {
    return earlierAt < thanAt
  }
  return props.earlier.transactionId < props.than.transactionId
}
