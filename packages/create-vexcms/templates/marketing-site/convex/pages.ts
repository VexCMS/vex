import { v } from "convex/values"

import { TABLE_SLUG_PAGES } from "~/db/constants"
import { find, publishedSlugs as readPublishedSlugs } from "~/vex/api"

import { query } from "./_generated/server"

/** Returns the page document matching `slug`, or an empty array if none exists. Access is bypassed: rendered for anonymous visitors with no session. */
export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    return await find({
      ctx,
      collection: TABLE_SLUG_PAGES,
      withIndex: {
        name: "by_slug",
        range: (q) => q.eq("slug", slug),
      },
      limit: 1,
      access: { bypass: true },
    })
  },
})

/**
 * Returns the page matching `slug`, preferring its draft row — used only
 * during an active live-preview session. Everyone else falls back to the
 * published row; a draft never reaches a caller without `readDrafts`.
 */
export const getBySlugPreview = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const matches = await find({
      ctx,
      collection: TABLE_SLUG_PAGES,
      withIndex: {
        name: "by_slug",
        range: (q) => q.eq("slug", slug),
      },
      drafts: true,
    })
    const draft = matches.find((doc) => doc.vex_status === "draft")
    return draft ? [draft] : matches.filter((doc) => doc.vex_status === "published")
  },
})

/** Returns `{ slug, createdAt, updatedAt? }` for every page document. Access is bypassed for build-time and crawler reads. */
export const publishedSlugs = query({
  args: {},
  handler: async (ctx) => {
    return await readPublishedSlugs({
      access: { bypass: true },
      collection: TABLE_SLUG_PAGES,
      ctx,
    })
  },
})
