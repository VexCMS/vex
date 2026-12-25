import { date, defineCollection, email, select, text } from "@vexcms/core";

import {
  FOUNDING_MEMBER_STATUSES,
  TABLE_SLUG_FOUNDING_CLAIMS,
  TABLE_SLUG_FOUNDING_LISTINGS,
  TABLE_SLUG_FOUNDING_MEMBERS,
  TABLE_SLUG_STRIPE_EVENTS,
} from "./constants";

export * from "./constants";
export * from "./stripeCheckoutData";

/**
 * Founding buyers, written only by the Stripe webhook. Holds exactly what a
 * later Pro-licence claim needs (`transactionId`, `customerId`, `email`), the
 * GitHub username the buyer gave at checkout (for bug-report priority and
 * weighted roadmap votes), and the state the webhook runs on (`status`,
 * `purchasedAt`, `lastEventAt`). `transactionId` holds the Stripe
 * PaymentIntent id and `customerId` the Stripe Customer id — the field names
 * stay as Paddle left them so the table needs no migration. `purchasedAt`
 * stays empty when a refund or dispute event for the payment arrives before
 * its `checkout.session.completed`. `userId` is the buyer's account in the
 * host app, set by the webhook from the checkout or a claim, cleared when
 * that account is deleted.
 */
export const foundingMembers = defineCollection({
  slug: TABLE_SLUG_FOUNDING_MEMBERS,
  interfaceName: "FoundingMember",
  timestamps: false,
  disableCreate: true,
  labels: {
    singular: "Founding Member",
    plural: "Founding Members",
  },
  admin: {
    useAsTitle: "transactionId",
    icon: "BadgeCheck",
    view: {
      sort: { field: "lastEventAt", order: "desc" },
      searchFields: ["transactionId", "email"],
      columns: [
        { field: "transactionId", pinned: "left", width: 260 },
        { field: "status", width: 110 },
        { field: "email", width: 240 },
        { field: "githubUsername", width: 180 },
        { field: "userId", width: 260 },
        { field: "customerId", width: 260 },
        { field: "purchasedAt", width: 170 },
        { field: "lastEventAt", width: 170 },
      ],
      bulkActions: { delete: false },
    },
  },
  fields: {
    transactionId: text({
      label: "Transaction ID",
      required: true,
      index: "by_transactionId",
      searchIndex: { name: "search_founding_members_transaction_id", filterFields: [] },
    }),
    customerId: text({
      label: "Customer ID",
      index: "by_customerId",
    }),
    email: email({
      label: "Email",
      index: "by_email",
      searchIndex: { name: "search_founding_members_email", filterFields: [] },
    }),
    githubUsername: text({
      label: "GitHub Username",
      index: "by_githubUsername",
    }),
    userId: text({
      label: "User ID",
      index: "by_userId",
    }),
    status: select({
      label: "Status",
      required: true,
      index: "by_status",
      hasMany: false,
      schema: { validator: "literal" },
      options: [
        { label: "Active", value: FOUNDING_MEMBER_STATUSES.active },
        { label: "Over cap (refunded)", value: FOUNDING_MEMBER_STATUSES.overCap },
        { label: "Refunded", value: FOUNDING_MEMBER_STATUSES.refunded },
        { label: "Disputed", value: FOUNDING_MEMBER_STATUSES.disputed },
      ],
    }),
    purchasedAt: date({
      label: "Purchased At",
      index: "by_purchasedAt",
      admin: { enableSorting: true },
    }),
    lastEventAt: date({
      label: "Last Event At",
      required: true,
      index: "by_lastEventAt",
      admin: { enableSorting: true },
    }),
  },
});

/**
 * Founding members who opted in to the public listing after checkout, under a
 * display name they chose (never the billing name). Deleted on opt-out or refund.
 */
export const foundingListings = defineCollection({
  slug: TABLE_SLUG_FOUNDING_LISTINGS,
  interfaceName: "FoundingListing",
  timestamps: false,
  disableCreate: true,
  labels: {
    singular: "Founding Listing",
    plural: "Founding Listings",
  },
  admin: {
    useAsTitle: "displayName",
    icon: "ListChecks",
    view: {
      sort: { field: "_creationTime", order: "asc" },
      columns: [
        { field: "displayName", pinned: "left", width: 240 },
        { field: "transactionId", width: 260 },
      ],
      bulkActions: { delete: false },
    },
  },
  fields: {
    transactionId: text({
      label: "Transaction ID",
      required: true,
      index: "by_transactionId",
    }),
    displayName: text({
      label: "Display Name",
      required: true,
    }),
  },
});

/**
 * Payment-link checkouts a signed-in buyer claimed before paying: payment
 * intent → host-app user.
 */
export const foundingClaims = defineCollection({
  slug: TABLE_SLUG_FOUNDING_CLAIMS,
  interfaceName: "FoundingClaim",
  timestamps: false,
  disableCreate: true,
  labels: {
    singular: "Founding Claim",
    plural: "Founding Claims",
  },
  admin: {
    useAsTitle: "transactionId",
    icon: "Link",
    view: {
      sort: { field: "_creationTime", order: "desc" },
      columns: [
        { field: "transactionId", pinned: "left", width: 260 },
        { field: "userId", width: 260 },
      ],
      bulkActions: { delete: false },
    },
  },
  fields: {
    transactionId: text({
      label: "Transaction ID",
      required: true,
      index: "by_transactionId",
    }),
    userId: text({
      label: "User ID",
      required: true,
      index: "by_userId",
    }),
  },
});

/**
 * The processed-webhook ledger: one row per Stripe event id, written in the
 * same mutation as the event's effects, so a duplicate delivery is a no-op.
 * `@convex-dev/stripe`'s own claim table covers signature-verified delivery
 * only — it does not survive a crash mid-handler, so the custom event
 * handlers in apps/www read and write this table themselves before applying
 * any effect.
 */
export const stripeEvents = defineCollection({
  slug: TABLE_SLUG_STRIPE_EVENTS,
  interfaceName: "StripeEvent",
  timestamps: false,
  disableCreate: true,
  labels: {
    singular: "Stripe Event",
    plural: "Stripe Events",
  },
  admin: {
    useAsTitle: "eventId",
    icon: "Webhook",
    view: {
      sort: { field: "occurredAt", order: "desc" },
      columns: [
        { field: "eventId", pinned: "left", width: 260 },
        { field: "eventType", width: 200 },
        { field: "occurredAt", width: 170 },
      ],
      bulkActions: { delete: false },
    },
  },
  fields: {
    eventId: text({
      label: "Event ID",
      required: true,
      index: "by_eventId",
    }),
    eventType: text({
      label: "Event Type",
      required: true,
    }),
    occurredAt: date({
      label: "Occurred At",
      required: true,
      index: "by_occurredAt",
      admin: { enableSorting: true },
    }),
  },
});
