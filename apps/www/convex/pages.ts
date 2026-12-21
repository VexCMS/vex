import { v } from "convex/values";

import { TABLE_SLUG_PAGES } from "~/db/constants";
import { find, publishedSlugs as readPublishedSlugs } from "~/vex/api";

import { query } from "./_generated/server";

/**
 * Returns the page document matching the given slug, or an empty array if
 * none exists. Byte-identical in shape to `apps/test/convex/pages.ts:57-77`'s
 * `getBySlug` (same collection-level `find` + `withIndex` + `access.bypass`
 * pattern) with only the collection constant swapped.
 *
 * Access is bypassed: rendered by `[slug]/page.tsx` and `page.tsx` for
 * anonymous visitors, who have no roles and would otherwise be filtered out.
 */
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
    });
  },
});

/**
 * Returns the page document matching `slug`, preferring its draft row when
 * one exists — the live-preview base layer's authenticated counterpart to
 * `getBySlug`. Called only when an active live-preview session is detected.
 *
 * Passes `drafts: true` with no `access` override, so `find`'s own fallback
 * decides: a resolved session granted `readDrafts` gets the draft-merged
 * row, everyone else silently falls back to the published-only row — the
 * same guarantee an explicit `readDrafts` override gave, without also
 * denying the published row to a caller without that grant.
 *
 * @param args.slug - The page slug to preview.
 * @returns The draft row for `slug` if the caller may read drafts, else the
 *   published row, else an empty array. Never throws.
 */
export const getBySlugPreview = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    // No `limit`: a published row and its draft twin both carry this slug
    // until an editor changes it, so both must be seen before choosing.
    const matches = await find({
      ctx,
      collection: TABLE_SLUG_PAGES,
      withIndex: {
        name: "by_slug",
        range: (q) => q.eq("slug", slug),
      },
      drafts: true,
    });
    // Prefer the draft — the only match for a never-published draft.
    const draft = matches.find((doc) => doc.vex_status === "draft");
    return draft ? [draft] : matches.filter((doc) => doc.vex_status === "published");
  },
});

/**
 * Returns `{ slug, createdAt, updatedAt? }` for every page document.
 *
 * Consumed by `app/sitemap.ts` and `[slug]/page.tsx`'s
 * `generateStaticParams`. Access is bypassed for the same reason `getBySlug`
 * bypasses it: both are read at build time and by anonymous crawlers, neither
 * of which carries a session.
 */
export const publishedSlugs = query({
  args: {},
  handler: async (ctx) => {
    return await readPublishedSlugs({
      access: { bypass: true },
      collection: TABLE_SLUG_PAGES,
      ctx,
    });
  },
});
