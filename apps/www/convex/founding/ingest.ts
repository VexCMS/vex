import type { FoundingMemberState, StripeEvent } from "@vexcms/stripe/server"

import { FOUNDING_MEMBER_STATUSES, readFoundingCheckoutData, TABLE_SLUG_FOUNDING_MEMBERS, TABLE_SLUG_STRIPE_EVENTS } from "@vexcms/stripe/collections"
import { createStripeApiClient, reduceFoundingMember } from "@vexcms/stripe/server"
import { v } from "convex/values"

import { create, find, update } from "~/vex/api"

import { internal } from "../_generated/api"
import { internalAction } from "../_generated/server"
import { vexInternalMutation } from "../vex"
import { readFoundingEnv } from "./env"
import { deleteListings, saveMemberDetails } from "./listing"
import { findMember } from "./lookup"
import { resolveBuyer } from "./members"
import { countSeatsTaken } from "./seats"
import { stripeEventValidator } from "./validators"

/** Delay before each retry of a failed Stripe refund: 1 min, 10 min, 1 h, 6 h. */
const RETRY_DELAYS_MS = [60_000, 600_000, 3_600_000, 21_600_000] as const

/**
 * Applies one verified Stripe webhook event, exactly once per `eventId`: the
 * ledger row is written in this same transaction, so a retried or replayed
 * delivery is a no-op (the component's own claim table covers signature-verified
 * delivery only, not a crash mid-handler). Founding-member changes come from
 * `reduceFoundingMember`; a completed checkout that leaves the member active
 * also stores the GitHub username and listing name the buyer gave before
 * paying (the session's `metadata`, re-validated) and links the row to its
 * buyer (`metadata.userId`, stamped by `checkout.ts`'s `createCheckoutSession`
 * with the authenticated buyer's own id — never relinking an
 * already-linked row). Its effects (NOTIFY, the over-cap refund) are
 * scheduled, so the webhook answers fast. Throws — so the component
 * redelivers the event — when a completed checkout arrives before
 * `FOUNDING_SEAT_CAP` is configured.
 */
export const applyStripeEvent = vexInternalMutation({
  args: { event: stripeEventValidator },
  returns: v.null(),
  handler: async (ctx, args) => {
    const event: StripeEvent = args.event
    const [seen] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_STRIPE_EVENTS,
      ctx,
      limit: 1,
      withIndex: { name: "by_eventId", range: (q) => q.eq("eventId", event.eventId) },
    })
    if (seen) {
      return null
    }
    await create({
      access: { bypass: true },
      collection: TABLE_SLUG_STRIPE_EVENTS,
      ctx,
      data: { eventId: event.eventId, eventType: event.eventType, occurredAt: event.occurredAt },
    })
    if (event.kind === "other") {
      return null
    }

    const env = readFoundingEnv()
    if (event.kind === "checkoutCompleted" && env.seatCap === null) {
      throw new Error("Founding checkout is not configured: FOUNDING_SEAT_CAP is required")
    }

    const row = await findMember({ ctx, transactionId: event.paymentIntentId })
    const member: FoundingMemberState | null = row
      ? {
          customerId: row.customerId ?? null,
          email: row.email ?? null,
          lastEventAt: row.lastEventAt,
          purchasedAt: row.purchasedAt ?? null,
          status: row.status,
          transactionId: row.transactionId,
        }
      : null

    const reduction = reduceFoundingMember({
      event,
      member,
      seatCap: env.seatCap ?? 0,
      seatsTaken: await countSeatsTaken({ ctx, excludeTransactionId: event.paymentIntentId }),
    })

    const checkoutData = event.kind === "checkoutCompleted" ? readFoundingCheckoutData(event.checkoutData) : null
    const buyer = checkoutData && !row?.userId ? await resolveBuyer({ ctx, userId: checkoutData.userId }) : null

    if (reduction.member) {
      const data = {
        lastEventAt: reduction.member.lastEventAt,
        status: reduction.member.status,
        transactionId: reduction.member.transactionId,
        ...(reduction.member.customerId === null ? {} : { customerId: reduction.member.customerId }),
        ...(reduction.member.email === null ? {} : { email: reduction.member.email }),
        ...(reduction.member.purchasedAt === null ? {} : { purchasedAt: reduction.member.purchasedAt }),
        ...(buyer ? { userId: buyer.userId } : {}),
      }
      if (row) {
        await update({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx, data, id: row._id })
      } else {
        await create({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx, data })
      }
    }
    if (event.kind === "checkoutCompleted" && reduction.member?.status === FOUNDING_MEMBER_STATUSES.active && checkoutData) {
      await saveMemberDetails({
        ctx,
        details: { ...checkoutData, githubUsername: buyer?.githubUsername ?? checkoutData.githubUsername },
        transactionId: event.paymentIntentId,
      })
    }

    for (const effect of reduction.effects) {
      switch (effect.type) {
        case "notify":
          await ctx.scheduler.runAfter(0, internal.founding.notify.notifyFoundingEvent, effect.notification)
          break
        case "refund":
          await ctx.scheduler.runAfter(0, internal.founding.ingest.refundOverCap, { paymentIntentId: effect.transactionId })
          break
        case "deleteListing":
          await deleteListings({ ctx, transactionId: effect.transactionId })
          break
      }
    }
    return null
  },
})

/**
 * Refunds a sale that came in after the seat cap was reached
 * (`POST /refunds`, idempotent on the PaymentIntent id — every retry of the
 * same sale reuses it as the `Idempotency-Key`, so a crash between Stripe
 * accepting the refund and this action returning never double-refunds). A
 * failed call is retried on {@link RETRY_DELAYS_MS}; after the last attempt
 * NOTIFY receives `overCapRefundFailed`, and the refund is done by hand.
 */
export const refundOverCap = internalAction({
  args: { attempt: v.optional(v.number()), paymentIntentId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const attempt = args.attempt ?? 0
    const env = readFoundingEnv()
    if (!env.secretKey) {
      throw new Error("STRIPE_SECRET_KEY must be set for the founding checkout")
    }
    try {
      await createStripeApiClient({ secretKey: env.secretKey }).refundPaymentIntent({
        idempotencyKey: args.paymentIntentId,
        metadata: { note: "Founding member seats sold out" },
        paymentIntentId: args.paymentIntentId,
      })
    } catch (error) {
      const delay = RETRY_DELAYS_MS[attempt]
      const message = error instanceof Error ? error.message : String(error)
      if (delay !== undefined) {
        console.error(`founding over-cap refund failed for ${args.paymentIntentId} (attempt ${attempt + 1}), retrying in ${delay / 1000}s: ${message}`)
        await ctx.scheduler.runAfter(delay, internal.founding.ingest.refundOverCap, { ...args, attempt: attempt + 1 })
        return null
      }
      console.error(`founding over-cap refund failed for ${args.paymentIntentId} after ${attempt + 1} attempts: ${message}`)
      await ctx.scheduler.runAfter(0, internal.founding.notify.notifyFoundingEvent, {
        amount: null,
        currency: null,
        paymentIntentId: args.paymentIntentId,
        type: "overCapRefundFailed",
      })
    }
    return null
  },
})
