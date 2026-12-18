import type { FoundingCheckoutData } from "@vexcms/paddle/collections"

import {
  FOUNDING_MEMBER_STATUSES,
  isValidGithubUsername,
  LISTING_DISPLAY_NAME_MAX_LENGTH,
  normalizeGithubUsername,
  normalizeListingName,
  TABLE_SLUG_FOUNDING_LISTINGS,
  TABLE_SLUG_FOUNDING_MEMBERS,
} from "@vexcms/paddle/collections"
import { ConvexError, v } from "convex/values"

import { create, find, remove, update } from "~/vexcms/api"

import type { MutationCtx } from "../_generated/server"

import { internalQuery } from "../_generated/server"
import { scheduleDiscordMessage } from "../notify/discord"
import { NOTIFY_RATE_LIMIT_NAMES } from "../notify/rateLimits"
import { vexInternalMutation, vexMutation } from "../vex"
import { findListings, findMember } from "./lookup"
import { requireBuyer } from "./membership"
import { findMembersForUser, pickMembership } from "./members"
import { formatFoundingListingEmbed } from "./notify"

/**
 * Deletes every listing row of one transaction.
 *
 * @param props.ctx - Mutation context.
 * @param props.transactionId - The member's checkout.
 * @returns How many rows were deleted.
 */
export async function deleteListings(props: { ctx: MutationCtx; transactionId: string }): Promise<number> {
  const listings = await findListings(props)
  if (listings.length > 0) {
    await remove({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_LISTINGS,
      ctx: props.ctx,
      ids: listings.map((listing) => listing._id),
    })
  }
  return listings.length
}

/**
 * Stores a founding member's details: the GitHub username on the member row,
 * the display name as their listing entry (created, or renamed). `null`
 * values are left untouched. Callers have already validated both. A new or
 * changed display name schedules a #sales post so the developer can review
 * it; re-saving the same name changes nothing.
 *
 * @param props.ctx - Mutation context.
 * @param props.transactionId - The member's checkout.
 * @param props.details - Normalized details.
 */
export async function saveMemberDetails(props: { ctx: MutationCtx; details: FoundingCheckoutData; transactionId: string }) {
  const { ctx, details, transactionId } = props
  if (details.githubUsername) {
    const member = await findMember({ ctx, transactionId })
    if (member) {
      await update({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { githubUsername: details.githubUsername },
        id: member._id,
      })
    }
  }
  if (details.listingName) {
    const [listing] = await findListings({ ctx, transactionId })
    if (listing?.displayName === details.listingName) {
      return
    }
    if (listing) {
      await update({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_LISTINGS,
        ctx,
        data: { displayName: details.listingName },
        id: listing._id,
      })
    } else {
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_LISTINGS,
        ctx,
        data: { displayName: details.listingName, transactionId },
      })
    }
    await scheduleDiscordMessage({
      ctx,
      message: { channel: "sales", embed: formatFoundingListingEmbed({ change: listing ? "renamed" : "added" }) },
      rateLimit: { key: transactionId, name: NOTIFY_RATE_LIMIT_NAMES.foundingListingPost },
    })
  }
}

/**
 * Saves details an active founding member adds after paying: a GitHub
 * username, and/or a display name for the public listing (1–60 characters).
 * Calling it again replaces either. Keyed by the caller's session, not a
 * transaction ID: it acts on the seat-holding membership
 * (`pickMembership`) of the signed-in, non-anonymous caller. A GitHub
 * username argument is ignored for a caller whose account already carries
 * one (the verified value always wins). For every other caller, omitting
 * the argument leaves the stored username alone; sending it empty clears
 * it.
 *
 * @throws ConvexError when signed out or a guest, a value is invalid,
 * nothing at all is being saved or cleared, or the caller holds no active
 * membership.
 */
export const saveDetails = vexMutation({
  args: { displayName: v.optional(v.string()), githubUsername: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const buyer = await requireBuyer({ ctx })
    const rawName = args.displayName?.trim() ?? ""
    const listingName = rawName.length > 0 ? normalizeListingName(rawName) : null
    if (rawName.length > 0 && !listingName) {
      throw new ConvexError(`Display name must be 1–${LISTING_DISPLAY_NAME_MAX_LENGTH} characters`)
    }
    let usernameToSave: string | null | undefined
    if (buyer.githubUsername) {
      usernameToSave = buyer.githubUsername
    } else if (args.githubUsername === undefined) {
      usernameToSave = undefined
    } else {
      const typedUsername = normalizeGithubUsername(args.githubUsername)
      if (typedUsername.length > 0 && !isValidGithubUsername(typedUsername)) {
        throw new ConvexError("That isn't a valid GitHub username")
      }
      usernameToSave = typedUsername.length > 0 ? typedUsername : null
    }
    if (!listingName && usernameToSave === undefined) {
      throw new ConvexError("Enter a GitHub username or a display name")
    }
    const members = await findMembersForUser({ ctx, userId: buyer.userId })
    const membership = pickMembership({ members })
    if (membership?.status !== FOUNDING_MEMBER_STATUSES.active) {
      throw new ConvexError("No active founding membership")
    }
    if (usernameToSave !== undefined) {
      await update({
        access: { bypass: true },
        collection: TABLE_SLUG_FOUNDING_MEMBERS,
        ctx,
        data: { githubUsername: usernameToSave ?? undefined },
        id: membership._id,
      })
    }
    if (listingName) {
      await saveMemberDetails({
        ctx,
        details: { githubUsername: null, listingName, userId: null },
        transactionId: membership.transactionId,
      })
    }
    return null
  },
})

/**
 * Self-service opt-out: deletes the listings of the caller's seat-holding
 * membership (`pickMembership`), and posts a `removed` #sales card when at
 * least one row was deleted.
 *
 * @throws ConvexError when signed out or a guest.
 * @returns How many listing rows were deleted.
 */
export const removeListing = vexMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const buyer = await requireBuyer({ ctx })
    const members = await findMembersForUser({ ctx, userId: buyer.userId })
    const membership = pickMembership({ members })
    if (!membership) {
      return 0
    }
    const deleted = await deleteListings({ ctx, transactionId: membership.transactionId })
    if (deleted > 0) {
      await scheduleDiscordMessage({
        ctx,
        message: { channel: "sales", embed: formatFoundingListingEmbed({ change: "removed" }) },
        rateLimit: { key: membership.transactionId, name: NOTIFY_RATE_LIMIT_NAMES.foundingListingPost },
      })
    }
    return deleted
  },
})

/**
 * The README's Founding members list: display names of active, opted-in
 * members in purchase order. Run with
 * `pnpm --filter www exec convex run founding/listing:readme` (add `--prod`).
 */
export const readme = internalQuery({
  args: {},
  returns: v.array(v.string()),
  handler: async (ctx) => {
    const members = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_MEMBERS,
      ctx,
      order: "asc",
      withIndex: { name: "by_purchasedAt" },
    })
    const names: string[] = []
    for (const member of members) {
      if (member.status !== FOUNDING_MEMBER_STATUSES.active || !member.purchasedAt) {
        continue
      }
      const [listing] = await findListings({ ctx, transactionId: member.transactionId })
      if (listing) {
        names.push(listing.displayName)
      }
    }
    return names
  },
})

/**
 * Carries out an opt-out emailed to business@: deletes the listing of every
 * founding member with that email. Tries the `by_email` index first (an
 * exact match on the email as Paddle returned it — `setMemberEmail` stores
 * it unchanged, so it isn't normalized to lowercase), then falls back to a
 * case-insensitive scan for a differently-cased stored email. Run with
 * `pnpm --filter www exec convex run founding/listing:removeByEmail '{"email":"…"}'`.
 *
 * @returns How many listings were removed.
 */
export const removeByEmail = vexInternalMutation({
  args: { email: v.string() },
  returns: v.number(),
  handler: async (ctx, args) => {
    const email = args.email.trim()
    const exact = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_FOUNDING_MEMBERS,
      ctx,
      withIndex: { name: "by_email", range: (q) => q.eq("email", email) },
    })
    const matches =
      exact.length > 0
        ? exact
        : (await find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx })).filter(
            (candidate) => candidate.email?.toLowerCase() === email.toLowerCase(),
          )
    let removed = 0
    for (const member of matches) {
      removed += await deleteListings({ ctx, transactionId: member.transactionId })
    }
    return removed
  },
})
