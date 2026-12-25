import { describe, expect, it } from "vitest";

import type { FoundingMemberState, StripeDisputeEvent, StripeCheckoutCompletedEvent, StripeRefundEvent } from "./types";

import { reduceFoundingMember } from "./reduceFoundingMember";

const T0 = Date.parse("2026-12-01T10:00:00Z");

function completed(overrides: Partial<StripeCheckoutCompletedEvent> = {}): StripeCheckoutCompletedEvent {
  return {
    amount: 79_500,
    checkoutData: {},
    currency: "usd",
    customerId: "cus_01",
    email: "buyer@example.com",
    eventId: "evt_completed",
    eventType: "checkout.session.completed",
    kind: "checkoutCompleted",
    occurredAt: T0,
    paymentIntentId: "pi_01",
    ...overrides,
  };
}

function refund(overrides: Partial<StripeRefundEvent> = {}): StripeRefundEvent {
  return {
    amount: 79_500,
    currency: "usd",
    eventId: "evt_refund",
    eventType: "charge.refunded",
    full: true,
    kind: "refund",
    occurredAt: T0 + 60_000,
    paymentIntentId: "pi_01",
    ...overrides,
  };
}

function dispute(overrides: Partial<StripeDisputeEvent> = {}): StripeDisputeEvent {
  return {
    amount: 79_500,
    currency: "usd",
    eventId: "evt_dispute",
    eventType: "charge.dispute.created",
    kind: "dispute",
    occurredAt: T0 + 60_000,
    paymentIntentId: "pi_01",
    status: null,
    ...overrides,
  };
}

const activeMember: FoundingMemberState = {
  customerId: "cus_01",
  email: "buyer@example.com",
  lastEventAt: T0,
  purchasedAt: T0,
  status: "active",
  transactionId: "pi_01",
};

describe("reduceFoundingMember — checkout.session.completed", () => {
  it("records an active member and notifies the sale, with no email fetch effect", () => {
    expect(reduceFoundingMember({ event: completed(), member: null, seatCap: 3, seatsTaken: 2 })).toEqual({
      effects: [{ notification: { amount: 79_500, currency: "usd", paymentIntentId: "pi_01", type: "sale" }, type: "notify" }],
      member: { customerId: "cus_01", email: "buyer@example.com", lastEventAt: T0, purchasedAt: T0, status: "active", transactionId: "pi_01" },
    });
  });

  it("marks a sale at the cap overCap and schedules its refund", () => {
    const result = reduceFoundingMember({ event: completed(), member: null, seatCap: 3, seatsTaken: 3 });
    expect(result.member?.status).toBe("overCap");
    expect(result.effects).toContainEqual({ transactionId: "pi_01", type: "refund" });
  });

  it("does nothing for a member already purchased (a re-sent completion)", () => {
    expect(reduceFoundingMember({ event: completed(), member: activeMember, seatCap: 3, seatsTaken: 1 })).toEqual({ effects: [], member: null });
  });

  it("fills in a member created by an earlier-arriving refund, keeping its refunded status", () => {
    const refundedFirst: FoundingMemberState = { customerId: null, email: null, lastEventAt: T0 + 60_000, purchasedAt: null, status: "refunded", transactionId: "pi_01" };
    const result = reduceFoundingMember({ event: completed(), member: refundedFirst, seatCap: 3, seatsTaken: 3 });
    expect(result.member).toEqual({
      customerId: "cus_01",
      email: "buyer@example.com",
      lastEventAt: T0 + 60_000,
      purchasedAt: T0,
      status: "refunded",
      transactionId: "pi_01",
    });
  });

  it("never resets status back to active/overCap when a dispute arrived first, even if its timestamp is older", () => {
    const disputedFirst: FoundingMemberState = { customerId: null, email: null, lastEventAt: 781, purchasedAt: null, status: "disputed", transactionId: "pi_01" };
    const result = reduceFoundingMember({ event: completed({ occurredAt: 782 }), member: disputedFirst, seatCap: 3, seatsTaken: 3 });
    expect(result).toEqual({
      effects: [{ notification: { amount: 79_500, currency: "usd", paymentIntentId: "pi_01", type: "sale" }, type: "notify" }],
      member: {
        customerId: "cus_01",
        email: "buyer@example.com",
        lastEventAt: 782,
        purchasedAt: 782,
        status: "disputed",
        transactionId: "pi_01",
      },
    });
  });
});

describe("reduceFoundingMember — refunds", () => {
  it("a full refund refunds the member, deletes the listing and notifies", () => {
    expect(reduceFoundingMember({ event: refund(), member: activeMember, seatCap: 3, seatsTaken: 1 })).toEqual({
      effects: [
        { notification: { amount: 79_500, currency: "usd", paymentIntentId: "pi_01", type: "refund" }, type: "notify" },
        { transactionId: "pi_01", type: "deleteListing" },
      ],
      member: { ...activeMember, lastEventAt: T0 + 60_000, status: "refunded" },
    });
  });

  it("a partial refund only notifies, keeping the status", () => {
    const result = reduceFoundingMember({ event: refund({ amount: 20_000, full: false }), member: activeMember, seatCap: 3, seatsTaken: 1 });
    expect(result.member?.status).toBe("active");
    expect(result.effects).toEqual([{ notification: { amount: 20_000, currency: "usd", paymentIntentId: "pi_01", type: "partialRefund" }, type: "notify" }]);
  });

  it("the auto refund of an overCap sale keeps overCap and notifies nothing", () => {
    const overCap: FoundingMemberState = { ...activeMember, status: "overCap" };
    expect(reduceFoundingMember({ event: refund(), member: overCap, seatCap: 3, seatsTaken: 3 })).toEqual({
      effects: [],
      member: { ...overCap, lastEventAt: T0 + 60_000 },
    });
  });

  it("a refund that arrives before its checkout creates the member without purchasedAt", () => {
    expect(reduceFoundingMember({ event: refund(), member: null, seatCap: 3, seatsTaken: 0 }).member).toEqual({
      customerId: null,
      email: null,
      lastEventAt: T0 + 60_000,
      purchasedAt: null,
      status: "refunded",
      transactionId: "pi_01",
    });
  });

  it("an event older than the member's last event changes nothing (out of order)", () => {
    const refunded: FoundingMemberState = { ...activeMember, lastEventAt: T0 + 300_000, status: "refunded" };
    expect(reduceFoundingMember({ event: refund(), member: refunded, seatCap: 3, seatsTaken: 1 })).toEqual({ effects: [], member: null });
  });
});

describe("reduceFoundingMember — disputes", () => {
  it("a chargeback disputes the member without deleting the listing; its reversal restores active", () => {
    const disputed = reduceFoundingMember({ event: dispute(), member: activeMember, seatCap: 3, seatsTaken: 1 });
    expect(disputed.member?.status).toBe("disputed");
    expect(disputed.effects.map((effect) => effect.type)).toEqual(["notify"]);

    const reversed = reduceFoundingMember({
      event: dispute({ eventId: "evt_reverse", eventType: "charge.dispute.closed", occurredAt: T0 + 120_000, status: "won" }),
      member: disputed.member,
      seatCap: 3,
      seatsTaken: 1,
    });
    expect(reversed.member?.status).toBe("active");
    expect(reversed.effects).toEqual([{ notification: { amount: 79_500, currency: "usd", paymentIntentId: "pi_01", type: "disputeReversed" }, type: "notify" }]);
  });

  it("a lost dispute refunds the member and deletes the listing", () => {
    const disputed = reduceFoundingMember({ event: dispute(), member: activeMember, seatCap: 3, seatsTaken: 1 }).member;
    const lost = reduceFoundingMember({
      event: dispute({ eventId: "evt_lost", eventType: "charge.dispute.closed", occurredAt: T0 + 120_000, status: "lost" }),
      member: disputed,
      seatCap: 3,
      seatsTaken: 1,
    });
    expect(lost.member?.status).toBe("refunded");
    expect(lost.effects).toContainEqual({ transactionId: "pi_01", type: "deleteListing" });
  });

  it("a radar early fraud warning only notifies", () => {
    const result = reduceFoundingMember({
      event: dispute({ eventId: "evt_warn", eventType: "radar.early_fraud_warning.created" }),
      member: activeMember,
      seatCap: 3,
      seatsTaken: 1,
    });
    expect(result.member?.status).toBe("active");
    expect(result.effects.map((effect) => effect.type)).toEqual(["notify"]);
  });

  it("a charge.dispute.closed whose status isn't won or lost changes nothing", () => {
    expect(
      reduceFoundingMember({ event: dispute({ eventType: "charge.dispute.closed", status: "warning_closed" }), member: activeMember, seatCap: 3, seatsTaken: 1 }),
    ).toEqual({ effects: [], member: null });
  });

  it("a reversal (won) on a member that isn't disputed changes no status", () => {
    const result = reduceFoundingMember({
      event: dispute({ eventType: "charge.dispute.closed", status: "won" }),
      member: activeMember,
      seatCap: 3,
      seatsTaken: 1,
    });
    expect(result).toEqual({ effects: [], member: { ...activeMember, lastEventAt: T0 + 60_000 } });
  });
});
