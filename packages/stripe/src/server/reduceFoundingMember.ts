import type { FoundingMemberStatus } from "../collections/constants";
import type { FoundingEffect, FoundingMemberState, FoundingNotification, StripeEvent } from "./types";

import { FOUNDING_MEMBER_STATUSES } from "../collections/constants";

/** The reducer's verdict: the row to write (`null` = leave the table alone) and the effects to run after it. */
export interface FoundingMemberReduction {
  member: FoundingMemberState | null;
  effects: FoundingEffect[];
}

const NO_CHANGE: FoundingMemberReduction = { effects: [], member: null };

/**
 * What one dispute-family event does: the status it moves the member to (if
 * any), what to notify, and whether the listing goes with it.
 *
 * @param event - The parsed dispute-family event.
 * @returns The outcome, or `null` when the event changes nothing (e.g. a
 * `charge.dispute.closed` whose status isn't `"won"`/`"lost"`).
 */
function classifyDispute(event: Extract<StripeEvent, { kind: "dispute" }>):
  | { deleteListing: boolean; notification: FoundingNotification["type"]; target: FoundingMemberStatus | null }
  | null {
  if (event.eventType === "radar.early_fraud_warning.created") {
    return { deleteListing: false, notification: "disputeWarning", target: null };
  }
  if (event.eventType === "charge.dispute.created") {
    return { deleteListing: false, notification: "dispute", target: FOUNDING_MEMBER_STATUSES.disputed };
  }
  if (event.status === "won") {
    return { deleteListing: false, notification: "disputeReversed", target: FOUNDING_MEMBER_STATUSES.active };
  }
  if (event.status === "lost") {
    return { deleteListing: true, notification: "refund", target: FOUNDING_MEMBER_STATUSES.refunded };
  }
  return null;
}

/**
 * Applies one verified Stripe event to a founding member. Pure: the caller
 * reads the current row and the seat count, writes `member` when it isn't
 * `null`, and runs `effects` afterwards.
 *
 * - `checkout.session.completed` creates the member: `active`, or `overCap`
 *   with a refund effect when `seatsTaken >= seatCap`. `email`/`customerId`
 *   are stored straight off the event — there is no email fetch, unlike
 *   Paddle. When any member row already exists for the PaymentIntent (a
 *   refund or dispute arrived first, however the timestamps compare), the
 *   completion only fills in `customerId`/`email`/`purchasedAt` — its
 *   `status` is NEVER reset to `active`/`overCap`, since an existing row
 *   means a later-state event already landed.
 * - A full `charge.refunded`, a `charge.dispute.created` and a
 *   `charge.dispute.closed`/`radar.early_fraud_warning.created` move the
 *   status (`classifyDispute` decides the latter two) only when the event is
 *   newer than `lastEventAt`, and only a real status change produces
 *   effects, so duplicates and out-of-order deliveries do nothing. An
 *   `overCap` member's own refund keeps the `overCap` status.
 *
 * @param props.member - The current row for the event's PaymentIntent, or `null`.
 * @param props.event - The verified event.
 * @param props.seatsTaken - Members currently holding a seat, excluding this PaymentIntent.
 * @param props.seatCap - The founding seat cap.
 * @returns The row to write and the effects to schedule.
 */
export function reduceFoundingMember(props: {
  member: FoundingMemberState | null;
  event: StripeEvent;
  seatsTaken: number;
  seatCap: number;
}): FoundingMemberReduction {
  const { event, member } = props;

  if (event.kind === "checkoutCompleted") {
    const sale: FoundingEffect = {
      notification: { amount: event.amount, currency: event.currency, paymentIntentId: event.paymentIntentId, type: "sale" },
      type: "notify",
    };

    if (member?.purchasedAt != null) {
      return NO_CHANGE;
    }
    if (member) {
      return {
        effects: [sale],
        member: {
          ...member,
          customerId: event.customerId ?? member.customerId,
          email: member.email ?? event.email,
          lastEventAt: Math.max(member.lastEventAt, event.occurredAt),
          purchasedAt: event.occurredAt,
        },
      };
    }

    const overCap = props.seatsTaken >= props.seatCap;
    return {
      effects: [sale, ...(overCap ? [{ transactionId: event.paymentIntentId, type: "refund" } as const] : [])],
      member: {
        customerId: event.customerId,
        email: event.email,
        lastEventAt: event.occurredAt,
        purchasedAt: event.occurredAt,
        status: overCap ? FOUNDING_MEMBER_STATUSES.overCap : FOUNDING_MEMBER_STATUSES.active,
        transactionId: event.paymentIntentId,
      },
    };
  }

  if (event.kind === "refund") {
    if (member && member.lastEventAt >= event.occurredAt) {
      return NO_CHANGE;
    }
    const notify: FoundingEffect = {
      notification: {
        amount: event.amount,
        currency: event.currency,
        paymentIntentId: event.paymentIntentId,
        type: event.full ? "refund" : "partialRefund",
      },
      type: "notify",
    };
    if (!event.full) {
      return member ? { effects: [notify], member: { ...member, lastEventAt: event.occurredAt } } : NO_CHANGE;
    }

    const deleteListing: FoundingEffect = { transactionId: event.paymentIntentId, type: "deleteListing" };
    if (!member) {
      return {
        effects: [notify, deleteListing],
        member: {
          customerId: null,
          email: null,
          lastEventAt: event.occurredAt,
          purchasedAt: null,
          status: FOUNDING_MEMBER_STATUSES.refunded,
          transactionId: event.paymentIntentId,
        },
      };
    }
    const alreadySettled = member.status === FOUNDING_MEMBER_STATUSES.refunded || member.status === FOUNDING_MEMBER_STATUSES.overCap;
    if (alreadySettled) {
      return { effects: [], member: { ...member, lastEventAt: event.occurredAt } };
    }
    return { effects: [notify, deleteListing], member: { ...member, lastEventAt: event.occurredAt, status: FOUNDING_MEMBER_STATUSES.refunded } };
  }

  if (event.kind !== "dispute") {
    return NO_CHANGE;
  }
  const outcome = classifyDispute(event);
  if (!outcome || (member && member.lastEventAt >= event.occurredAt)) {
    return NO_CHANGE;
  }

  const notify: FoundingEffect = {
    notification: { amount: event.amount, currency: event.currency, paymentIntentId: event.paymentIntentId, type: outcome.notification },
    type: "notify",
  };
  const deleteListing: FoundingEffect[] = outcome.deleteListing ? [{ transactionId: event.paymentIntentId, type: "deleteListing" }] : [];

  if (!outcome.target) {
    return member ? { effects: [notify], member: { ...member, lastEventAt: event.occurredAt } } : NO_CHANGE;
  }
  if (!member) {
    return {
      effects: [notify, ...deleteListing],
      member: {
        customerId: null,
        email: null,
        lastEventAt: event.occurredAt,
        purchasedAt: null,
        status: outcome.target,
        transactionId: event.paymentIntentId,
      },
    };
  }
  const isReversalOfNonDispute = event.eventType === "charge.dispute.closed" && event.status === "won" && member.status !== FOUNDING_MEMBER_STATUSES.disputed;
  if (member.status === outcome.target || isReversalOfNonDispute) {
    return { effects: [], member: { ...member, lastEventAt: event.occurredAt } };
  }
  return { effects: [notify, ...deleteListing], member: { ...member, lastEventAt: event.occurredAt, status: outcome.target } };
}
