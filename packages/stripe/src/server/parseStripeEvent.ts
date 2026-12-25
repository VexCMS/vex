import * as z from "zod";

import type { StripeEvent } from "./types";

const eventEnvelopeSchema = z.object({
  created: z.number(),
  data: z.object({ object: z.unknown() }),
  id: z.string().min(1),
  type: z.string().min(1),
});

const checkoutSessionSchema = z.object({
  amount_total: z.number(),
  currency: z.string().nullish(),
  customer: z.string().nullish(),
  customer_details: z.object({ email: z.string().nullish() }).nullish(),
  metadata: z.record(z.string(), z.string()).nullish(),
  payment_intent: z.string().min(1),
});

const chargeSchema = z.object({
  amount: z.number(),
  amount_refunded: z.number(),
  currency: z.string().nullish(),
  payment_intent: z.string().min(1),
});

const disputeLikeSchema = z.object({
  amount: z.number().nullish(),
  currency: z.string().nullish(),
  payment_intent: z.string().min(1),
  status: z.string().nullish(),
});

/**
 * Parses a component-verified `Stripe.Event`-shaped object into a
 * {@link StripeEvent}. Only the fields founding fulfillment reads are kept;
 * every other event type becomes `other`. Pure and synchronous — the one
 * event type that needs an extra lookup first (`radar.early_fraud_warning.created`,
 * whose own payload carries no `payment_intent`) is enriched by the caller
 * (`http.ts`) before it reaches this function.
 *
 * @param rawEvent - The component-verified event.
 * @returns The parsed event, with `occurredAt` in epoch milliseconds.
 * @throws When a field the event type needs is missing.
 */
export function parseStripeEvent(rawEvent: unknown): StripeEvent {
  const envelope = eventEnvelopeSchema.parse(rawEvent);
  const base = { eventId: envelope.id, occurredAt: envelope.created * 1000 };

  if (envelope.type === "checkout.session.completed") {
    const session = checkoutSessionSchema.parse(envelope.data.object);
    return {
      ...base,
      amount: session.amount_total,
      checkoutData: session.metadata ?? {},
      currency: session.currency ?? null,
      customerId: session.customer ?? null,
      email: session.customer_details?.email ?? null,
      eventType: envelope.type,
      kind: "checkoutCompleted",
      paymentIntentId: session.payment_intent,
    };
  }

  if (envelope.type === "charge.refunded") {
    const charge = chargeSchema.parse(envelope.data.object);
    return {
      ...base,
      amount: charge.amount_refunded,
      currency: charge.currency ?? null,
      eventType: envelope.type,
      full: charge.amount_refunded >= charge.amount,
      kind: "refund",
      paymentIntentId: charge.payment_intent,
    };
  }

  if (envelope.type === "charge.dispute.created" || envelope.type === "charge.dispute.closed" || envelope.type === "radar.early_fraud_warning.created") {
    const dispute = disputeLikeSchema.parse(envelope.data.object);
    return {
      ...base,
      amount: dispute.amount ?? null,
      currency: dispute.currency ?? null,
      eventType: envelope.type,
      kind: "dispute",
      paymentIntentId: dispute.payment_intent,
      status: dispute.status ?? null,
    };
  }

  return { ...base, eventType: envelope.type, kind: "other" };
}
