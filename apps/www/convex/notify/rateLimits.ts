import { HOUR, RateLimiter } from "@convex-dev/rate-limiter"

import { components } from "../_generated/api"

/** Names of the caps on posts that public traffic can trigger. */
export const NOTIFY_RATE_LIMIT_NAMES = {
  foundingListingPost: "notifyFoundingListingPost",
  newProjectPost: "notifyNewProjectPost",
} as const

/** One of {@link NOTIFY_RATE_LIMIT_NAMES}. */
export type NotifyRateLimitName = (typeof NOTIFY_RATE_LIMIT_NAMES)[keyof typeof NOTIFY_RATE_LIMIT_NAMES]

/**
 * Caps posts that anyone can trigger, so a script can't flood a channel that
 * pushes to the developer's phone. Over a cap the post is skipped; the event
 * itself is still stored and still counted in the digest.
 *
 * - `newProjectPost`: 20 `#telemetry` new-project posts per hour, across all
 *   projects (the receiver is public and accepts thousands of events an hour).
 * - `foundingListingPost`: 3 `#sales` listing posts per hour per transaction
 *   (renaming needs only the transaction ID).
 */
export const notifyRateLimiter = new RateLimiter(components.rateLimiter, {
  [NOTIFY_RATE_LIMIT_NAMES.foundingListingPost]: { kind: "fixed window", period: HOUR, rate: 3 },
  [NOTIFY_RATE_LIMIT_NAMES.newProjectPost]: { kind: "fixed window", period: HOUR, rate: 20 },
})
