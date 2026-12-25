import { FOUNDING_MEMBER_STATUSES } from "@vexcms/stripe/collections"
import { v } from "convex/values"

const nullableString = v.union(v.string(), v.null())
const nullableNumber = v.union(v.number(), v.null())

/** Convex validator for {@link FOUNDING_MEMBER_STATUSES}. */
export const foundingMemberStatusValidator = v.union(
  v.literal(FOUNDING_MEMBER_STATUSES.active),
  v.literal(FOUNDING_MEMBER_STATUSES.disputed),
  v.literal(FOUNDING_MEMBER_STATUSES.overCap),
  v.literal(FOUNDING_MEMBER_STATUSES.refunded),
)

/** Convex validator for `@vexcms/stripe/server`'s `StripeEvent`. */
export const stripeEventValidator = v.union(
  v.object({
    amount: v.number(),
    checkoutData: v.record(v.string(), v.string()),
    currency: nullableString,
    customerId: nullableString,
    email: nullableString,
    eventId: v.string(),
    eventType: v.literal("checkout.session.completed"),
    kind: v.literal("checkoutCompleted"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
  }),
  v.object({
    amount: nullableNumber,
    currency: nullableString,
    eventId: v.string(),
    eventType: v.literal("charge.refunded"),
    full: v.boolean(),
    kind: v.literal("refund"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
  }),
  v.object({
    amount: nullableNumber,
    currency: nullableString,
    eventId: v.string(),
    eventType: v.union(v.literal("charge.dispute.created"), v.literal("charge.dispute.closed"), v.literal("radar.early_fraud_warning.created")),
    kind: v.literal("dispute"),
    occurredAt: v.number(),
    paymentIntentId: v.string(),
    status: nullableString,
  }),
  v.object({ eventId: v.string(), eventType: v.string(), kind: v.literal("other"), occurredAt: v.number() }),
)

/** Convex validator for `@vexcms/stripe/server`'s `FoundingNotification`. */
export const foundingNotificationValidator = v.object({
  type: v.union(
    v.literal("sale"),
    v.literal("refund"),
    v.literal("partialRefund"),
    v.literal("dispute"),
    v.literal("disputeReversed"),
    v.literal("disputeWarning"),
    v.literal("overCapRefundFailed"),
  ),
  paymentIntentId: v.string(),
  amount: nullableNumber,
  currency: nullableString,
})
