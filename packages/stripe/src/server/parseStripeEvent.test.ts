import { describe, expect, it } from "vitest";

import { parseStripeEvent } from "./parseStripeEvent";

describe("parseStripeEvent", () => {
  it("keeps the founding fields of checkout.session.completed", () => {
    const event = parseStripeEvent({
      created: 1_796_119_129,
      data: {
        object: {
          amount_total: 79_500,
          currency: "usd",
          customer: "cus_01",
          customer_details: { email: "buyer@example.com" },
          metadata: { githubUsername: "octocat" },
          payment_intent: "pi_01",
        },
      },
      id: "evt_01",
      type: "checkout.session.completed",
    });
    expect(event).toEqual({
      amount: 79_500,
      checkoutData: { githubUsername: "octocat" },
      currency: "usd",
      customerId: "cus_01",
      email: "buyer@example.com",
      eventId: "evt_01",
      eventType: "checkout.session.completed",
      kind: "checkoutCompleted",
      occurredAt: 1_796_119_129_000,
      paymentIntentId: "pi_01",
    });
  });

  it("reads a charge.refunded amount and decides full vs partial", () => {
    const full = parseStripeEvent({
      created: 1_796_119_200,
      data: { object: { amount: 79_500, amount_refunded: 79_500, currency: "usd", payment_intent: "pi_01" } },
      id: "evt_02",
      type: "charge.refunded",
    });
    expect(full).toEqual({
      amount: 79_500,
      currency: "usd",
      eventId: "evt_02",
      eventType: "charge.refunded",
      full: true,
      kind: "refund",
      occurredAt: 1_796_119_200_000,
      paymentIntentId: "pi_01",
    });

    const partial = parseStripeEvent({
      created: 1_796_119_200,
      data: { object: { amount: 79_500, amount_refunded: 20_000, currency: "usd", payment_intent: "pi_01" } },
      id: "evt_03",
      type: "charge.refunded",
    });
    expect(partial.kind === "refund" && partial.full).toBe(false);
  });

  it("reads a dispute's status and a radar warning's injected payment_intent", () => {
    const closed = parseStripeEvent({
      created: 1_796_119_300,
      data: { object: { amount: 79_500, currency: "usd", payment_intent: "pi_01", status: "lost" } },
      id: "evt_04",
      type: "charge.dispute.closed",
    });
    expect(closed).toEqual({
      amount: 79_500,
      currency: "usd",
      eventId: "evt_04",
      eventType: "charge.dispute.closed",
      kind: "dispute",
      occurredAt: 1_796_119_300_000,
      paymentIntentId: "pi_01",
      status: "lost",
    });

    const warning = parseStripeEvent({
      created: 1_796_119_300,
      data: { object: { charge: "ch_01", payment_intent: "pi_01" } },
      id: "evt_05",
      type: "radar.early_fraud_warning.created",
    });
    expect(warning).toEqual({
      amount: null,
      currency: null,
      eventId: "evt_05",
      eventType: "radar.early_fraud_warning.created",
      kind: "dispute",
      occurredAt: 1_796_119_300_000,
      paymentIntentId: "pi_01",
      status: null,
    });
  });

  it("reduces any other event type to its envelope", () => {
    expect(parseStripeEvent({ created: 1_796_119_400, data: { object: {} }, id: "evt_06", type: "customer.created" })).toEqual({
      eventId: "evt_06",
      eventType: "customer.created",
      kind: "other",
      occurredAt: 1_796_119_400_000,
    });
  });

  it("throws on a missing id or a checkout session without a payment_intent", () => {
    expect(() => parseStripeEvent({ created: 1, data: { object: {} }, type: "x" })).toThrow();
    expect(() =>
      parseStripeEvent({ created: 1, data: { object: { amount_total: 100 } }, id: "evt_07", type: "checkout.session.completed" }),
    ).toThrow();
  });
});
