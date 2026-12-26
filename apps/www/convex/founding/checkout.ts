import { FOUNDING_CHECKOUT_DATA_KEYS } from "@vexcms/stripe/collections"
import { StripeSubscriptions } from "@convex-dev/stripe"
import { ConvexError, v } from "convex/values"

import { components, internal } from "../_generated/api"
import { action, internalQuery, query } from "../_generated/server"
import { readFoundingEnv } from "./env"
import { requireBuyer } from "./membership"
import { countSeatsTaken } from "./seats"

const stripeClient = new StripeSubscriptions(components.stripe)

/**
 * Whether `/founding` may open a checkout, and for which price. `unavailable`
 * when the price, product or seat cap isn't configured on this deployment;
 * `soldOut` once the seats taken reach `FOUNDING_SEAT_CAP`. The webhook still
 * refunds any sale over the cap, so this is the first gate, not the only one.
 */
export const availability = query({
  args: {},
  returns: v.object({
    status: v.union(v.literal("open"), v.literal("soldOut"), v.literal("unavailable")),
    priceId: v.union(v.string(), v.null()),
  }),
  handler: async (ctx) => {
    const env = readFoundingEnv()
    if (!env.priceId || env.seatCap === null) {
      return { priceId: null, status: "unavailable" as const }
    }
    const seatsTaken = await countSeatsTaken({ ctx })
    return { priceId: env.priceId, status: seatsTaken >= env.seatCap ? ("soldOut" as const) : ("open" as const) }
  },
})

/**
 * The founding offer card's live numbers: whether the offer is open, how
 * many seats are taken and the cap. Mirrors `availability`'s status but
 * never returns the Stripe price ID, which the card never needs.
 */
export const offerStatus = query({
  args: {},
  returns: v.object({
    seatCap: v.union(v.number(), v.null()),
    seatsTaken: v.number(),
    status: v.union(v.literal("open"), v.literal("soldOut"), v.literal("unavailable")),
  }),
  handler: async (ctx) => {
    const env = readFoundingEnv()
    const seatsTaken = await countSeatsTaken({ ctx })
    if (!env.priceId || env.seatCap === null) {
      return { seatCap: null, seatsTaken, status: "unavailable" as const }
    }
    return { seatCap: env.seatCap, seatsTaken, status: seatsTaken >= env.seatCap ? ("soldOut" as const) : ("open" as const) }
  },
})

/**
 * Resolves a returning `?session_id=` to whether the buyer submitted
 * GitHub/listing details at checkout, so the success panel can show
 * "pending" before the webhook lands and then read the settled member row
 * once it has. Reads the component's synced session record: `null`, or not
 * yet `"complete"`, until `checkout.session.completed` is delivered, which
 * is the panel's pending state; no live Stripe call. `@convex-dev/stripe`'s
 * `checkout_sessions` table carries no PaymentIntent id (only its own
 * `payments` table does, keyed by PaymentIntent, with no back-reference to
 * the originating session), so this can't name which `foundingMembers` row
 * the session produced — the caller pairs this with its own
 * `membership.mine` member row, which is already scoped to the signed-in
 * buyer.
 *
 * `foreign` guards the success panel itself: a signed-out caller, or one
 * signed in as someone other than the session's own buyer, must never see
 * it (it would otherwise spin on "pending" forever — there's no member row
 * to settle it for anyone but the buyer). The check only runs once the
 * session is synced complete — `metadata.userId` is server-stamped at
 * session creation from the authenticated buyer, so it's trustworthy, but
 * it isn't readable before sync. An unsynced session with *any*
 * authenticated caller stays `pending`, trusting the URL came from that
 * caller's own just-completed checkout.
 *
 * @param props.sessionId - The Stripe Checkout Session ID from the return URL.
 * @returns `{ status: "foreign" }` for a signed-out caller or a confirmed
 * non-buyer; `{ status: "pending" }` until the session is synced complete;
 * else `{ status: "resolved", collected }`.
 */
export const sessionStatus = query({
  args: { sessionId: v.string() },
  returns: v.union(
    v.object({ status: v.literal("foreign") }),
    v.object({ status: v.literal("pending") }),
    v.object({ collected: v.boolean(), status: v.literal("resolved") }),
  ),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return { status: "foreign" as const }
    }
    const session = await ctx.runQuery(components.stripe.public.getCheckoutSession, { stripeCheckoutSessionId: args.sessionId })
    if (session?.status !== "complete") {
      return { status: "pending" as const }
    }
    const metadata = session.metadata as Partial<Record<string, string>> | undefined
    if (metadata?.[FOUNDING_CHECKOUT_DATA_KEYS.userId] !== identity.subject) {
      return { status: "foreign" as const }
    }
    return {
      collected: Boolean(metadata?.githubUsername) || Boolean(metadata?.listingName),
      status: "resolved" as const,
    }
  },
})

/**
 * The signed-in caller's identity and the founding offer's current
 * availability, read once for `createCheckoutSession` via `ctx.runQuery`
 * (actions have no direct database access).
 *
 * @throws ConvexError when signed out or a guest, the offer isn't
 * configured on this deployment, or the seat cap has been reached.
 */
export const prepareCheckout = internalQuery({
  args: {},
  returns: v.object({ githubUsername: v.union(v.string(), v.null()), userId: v.string() }),
  handler: async (ctx) => {
    const buyer = await requireBuyer({ ctx })
    const env = readFoundingEnv()
    if (!env.priceId || env.seatCap === null) {
      throw new ConvexError("The founding offer isn't open right now")
    }
    const seatsTaken = await countSeatsTaken({ ctx })
    if (seatsTaken >= env.seatCap) {
      throw new ConvexError("Founding seats are sold out")
    }
    return { githubUsername: buyer.githubUsername, userId: buyer.userId }
  },
})

/**
 * Opens a hosted Stripe Checkout session for the founding offer: gates on
 * sign-in and a seat-cap pre-check (`prepareCheckout`), links or creates
 * the buyer's Stripe customer, and returns the session URL to redirect to.
 * `customData` carries the GitHub username and listing name the buyer typed
 * (built client-side with `@vexcms/stripe/collections`'s
 * `buildFoundingCheckoutData`); its `userId` entry is always overwritten
 * with the server-authenticated buyer's own id, so a forged value can never
 * attribute the purchase to another account. `applyStripeEvent`
 * (`founding/ingest.ts`) re-validates this metadata and stores it once the
 * webhook confirms payment — the seat cap is enforced there too,
 * authoritatively; this pre-check only keeps an already-sold-out buyer from
 * reaching Stripe at all.
 *
 * @param args.customData - The checkout metadata built client-side.
 * @returns `{ url }` — the hosted Checkout page to redirect to.
 * @throws ConvexError from `prepareCheckout`, or when Stripe returns no URL.
 */
export const createCheckoutSession = action({
  args: { customData: v.record(v.string(), v.string()) },
  returns: v.object({ url: v.string() }),
  handler: async (ctx, args) => {
    const buyer = await ctx.runQuery(internal.founding.checkout.prepareCheckout, {})
    const env = readFoundingEnv()
    if (!env.secretKey || !env.priceId) {
      throw new ConvexError("The founding offer isn't open right now")
    }
    const customer = await stripeClient.getOrCreateCustomer(ctx, { userId: buyer.userId })
    const customData: Record<string, string> = { ...args.customData, [FOUNDING_CHECKOUT_DATA_KEYS.userId]: buyer.userId }
    const session = await stripeClient.createCheckoutSession(ctx, {
      cancelUrl: `${process.env.SITE_URL ?? ""}/founding`,
      customerId: customer.customerId,
      metadata: customData,
      mode: "payment",
      // `automatic_tax` with an existing Customer needs an address; `auto`
      // saves the one the buyer enters in Checkout onto the Customer.
      params: { allow_promotion_codes: false, automatic_tax: { enabled: true }, customer_update: { address: "auto" } },
      paymentIntentMetadata: customData,
      priceId: env.priceId,
      successUrl: `${process.env.SITE_URL ?? ""}/founding?session_id={CHECKOUT_SESSION_ID}`,
    })
    if (!session.url) {
      throw new ConvexError("Stripe didn't return a checkout URL")
    }
    return { url: session.url }
  },
})
