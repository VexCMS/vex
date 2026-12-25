/** Table slug of the founding buyers recorded from Stripe's webhooks. */
export const TABLE_SLUG_FOUNDING_MEMBERS = "foundingMembers" as const;

/** Table slug of the opted-in Founding members listing entries. */
export const TABLE_SLUG_FOUNDING_LISTINGS = "foundingListings" as const;

/** Table slug of the processed-webhook ledger (one row per Stripe event id). */
export const TABLE_SLUG_STRIPE_EVENTS = "stripeEvents" as const;

/** Table slug of a payment-link checkout a signed-in buyer claimed before paying: payment intent → host-app user. */
export const TABLE_SLUG_FOUNDING_CLAIMS = "foundingClaims" as const;

/** Longest user ID the checkout carries; Convex IDs are 32. */
export const FOUNDING_USER_ID_MAX_LENGTH = 64;

/** Longest value Stripe accepts for one `metadata` entry — a hard API limit, not a VexCMS choice. */
export const STRIPE_METADATA_VALUE_MAX_LENGTH = 500;

/**
 * A founding member's state, driven only by Stripe's webhooks:
 * - `active`: paid and counted against the seat cap.
 * - `overCap`: paid after the cap was reached; refunded automatically, not counted.
 * - `refunded`: fully refunded; not counted, listing removed.
 * - `disputed`: under a chargeback; still counted (a reversal returns it to `active`), listing hidden.
 */
export const FOUNDING_MEMBER_STATUSES = {
  active: "active",
  disputed: "disputed",
  overCap: "overCap",
  refunded: "refunded",
} as const;

/** One of {@link FOUNDING_MEMBER_STATUSES}. */
export type FoundingMemberStatus = (typeof FOUNDING_MEMBER_STATUSES)[keyof typeof FOUNDING_MEMBER_STATUSES];

/** Statuses that hold a seat. */
export const SEAT_HOLDING_STATUSES: readonly FoundingMemberStatus[] = [
  FOUNDING_MEMBER_STATUSES.active,
  FOUNDING_MEMBER_STATUSES.disputed,
];

/** Longest display name a buyer can choose for the listing. */
export const LISTING_DISPLAY_NAME_MAX_LENGTH = 60;
