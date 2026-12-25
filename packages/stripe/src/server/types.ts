import type { FoundingMemberStatus } from "../collections/constants";

/** Fields every parsed Stripe webhook event carries. `occurredAt` is epoch milliseconds (Stripe's `created` is epoch seconds). */
export interface StripeEventBase {
  eventId: string;
  eventType: string;
  occurredAt: number;
}

/**
 * A `checkout.session.completed` event, reduced to what founding fulfillment
 * reads. `email` comes straight off `customer_details.email` — Stripe hands
 * it to the webhook directly, unlike Paddle's transaction, so there is no
 * round-trip to fetch it. `amount`/`currency` are the session's own
 * `amount_total`/`currency`; `amount` is an integer in the currency's
 * smallest unit (`79500` for $795.00 USD).
 */
export interface StripeCheckoutCompletedEvent extends StripeEventBase {
  kind: "checkoutCompleted";
  eventType: "checkout.session.completed";
  paymentIntentId: string;
  customerId: string | null;
  email: string | null;
  amount: number;
  currency: string | null;
  /** The session's `metadata`, string values only; `{}` when absent. */
  checkoutData: Record<string, string>;
}

/** A `charge.refunded` event: `full` is `amount_refunded >= amount` (no pending/approval state, unlike a Paddle adjustment). */
export interface StripeRefundEvent extends StripeEventBase {
  kind: "refund";
  eventType: "charge.refunded";
  paymentIntentId: string;
  full: boolean;
  /** The amount refunded so far (`amount_refunded`). */
  amount: number | null;
  currency: string | null;
}

/**
 * A `charge.dispute.created`/`charge.dispute.closed`/`radar.early_fraud_warning.created`
 * event — Stripe's three distinct dispute-family events, folded into one
 * kind like Paddle's single `adjustment`. `status` is Stripe's own dispute
 * status (`"won"`, `"lost"`, …) for the two `charge.dispute.*` types, and
 * `null` for the radar event, which has none. `reduceFoundingMember`
 * decides what each combination means.
 */
export interface StripeDisputeEvent extends StripeEventBase {
  kind: "dispute";
  eventType: "charge.dispute.closed" | "charge.dispute.created" | "radar.early_fraud_warning.created";
  paymentIntentId: string;
  status: string | null;
  amount: number | null;
  currency: string | null;
}

/** Any other event type: recorded in the ledger, otherwise ignored. */
export interface StripeOtherEvent extends StripeEventBase {
  kind: "other";
}

/** A verified, parsed Stripe webhook event. Every field is a Convex-safe value (no `undefined`). */
export type StripeEvent = StripeCheckoutCompletedEvent | StripeDisputeEvent | StripeOtherEvent | StripeRefundEvent;

/** The founding-member row state the reducer reads and writes (`foundingMembers`' Paddle-era field names, now holding Stripe ids). */
export interface FoundingMemberState {
  transactionId: string;
  customerId: string | null;
  email: string | null;
  status: FoundingMemberStatus;
  purchasedAt: number | null;
  lastEventAt: number;
}

/** What the NOTIFY hook receives: no buyer name, no email. */
export interface FoundingNotification {
  type: "dispute" | "disputeReversed" | "disputeWarning" | "overCapRefundFailed" | "partialRefund" | "refund" | "sale";
  paymentIntentId: string;
  amount: number | null;
  currency: string | null;
}

/** A side effect the caller runs after persisting the reducer's member state. */
export type FoundingEffect =
  | { type: "deleteListing"; transactionId: string }
  | { type: "notify"; notification: FoundingNotification }
  | { type: "refund"; transactionId: string };
