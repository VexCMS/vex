import type { DataModel } from "@convex/_generated/dataModel"

import {
  array,
  beforeChangeHook,
  checkbox,
  date,
  defineCollection,
  group,
  relationship,
  richtext,
  text,
  textarea,
  upload,
  url,
} from "@vexcms/core"
import { assertUniqueAmongPublished } from "@vexcms/core/server"

import { TABLE_SLUG_IMAGES, TABLE_SLUG_POSTS, TABLE_SLUG_USERS } from "~/db/constants"

/**
 * Example collection: a blog post that uses most collection and field options
 * once. Copy what you need into your own collections, then delete this one.
 *
 * To remove it, delete this file and every line marked `Example: posts`:
 * - `./index.ts` (the `export * from "./posts"` line)
 * - `src/vex.config.ts` (the `posts` import and its `collections` entry)
 * - `src/auth/access.ts` (the `posts` import, resource, and each role's `posts` block)
 * - `convex/schema.ts` (the `posts` import and table)
 * then run `vex dev` to regenerate the schema.
 *
 * Who may do what with posts lives in `src/auth/access.ts`, not here.
 */
export const posts = defineCollection({
  slug: TABLE_SLUG_POSTS,
  interfaceName: "Post",
  labels: { singular: "Post", plural: "Posts" },
  admin: {
    useAsTitle: "title",
    icon: "FilePen",
    view: {
      columns: ["title", "slug", "author", "publishedAt", "featured"],
      sort: { field: "publishedAt", order: "desc" },
      searchFields: ["title", "slug"],
    },
  },
  versions: {
    drafts: true,
    autosave: { enabled: true },
  },
  hooks: {
    beforeChange: beforeChangeHook<typeof TABLE_SLUG_POSTS, DataModel>(
      TABLE_SLUG_POSTS,
      async ({ doc, ctx, vex }) => {
        if (doc.author?.length) {
          return doc
        }
        const email = (await ctx.auth.getUserIdentity())?.email
        if (!email) {
          return doc
        }
        const author = await vex.find({
          collection: TABLE_SLUG_USERS,
          withIndex: { name: "by_email", range: (q) => q.eq("email", email) },
          unique: true,
          access: { bypass: true },
        })
        return author ? { ...doc, author: [author._id] } : doc
      },
    ),
  },
  fields: {
    title: text({
      label: "Title",
      required: true,
      searchIndex: { name: "search_posts_title", filterFields: [] },
    }),
    slug: text<typeof TABLE_SLUG_POSTS>({
      label: "Slug",
      required: true,
      description: "URL path, e.g. hello-world. Unique among published posts.",
      index: { name: "by_slug", draftStatus: "both" },
      searchIndex: { name: "search_posts_slug", filterFields: [] },
      validate: async ({ value, doc, vex }) => {
        await assertUniqueAmongPublished({
          vex,
          collection: TABLE_SLUG_POSTS,
          indexName: "by_slug",
          field: "slug",
          value,
          excludeId: doc._id,
        })
      },
    }),
    author: relationship({
      label: "Author",
      collection: { slug: TABLE_SLUG_USERS },
      admin: { position: "sidebar" },
    }),
    publishedAt: date({
      label: "Published At",
      index: "by_publishedAt",
      admin: { position: "sidebar", enableSorting: true },
    }),
    cover: upload({
      label: "Cover Image",
      to: TABLE_SLUG_IMAGES,
      admin: { position: "sidebar" },
    }),
    featured: checkbox({
      label: "Featured",
      admin: { position: "sidebar" },
    }),
    featuredUntil: date({
      label: "Featured Until",
      admin: {
        position: "sidebar",
        condition: ({ siblingData }) => siblingData.featured === true,
      },
    }),
    excerpt: textarea({
      label: "Excerpt",
      description: "One or two sentences for post lists and link previews.",
    }),
    body: richtext({
      label: "Body",
      mediaCollectionSlug: TABLE_SLUG_IMAGES,
    }),
    seo: group({
      label: "SEO",
      fields: {
        title: text({ label: "Meta Title" }),
        description: textarea({ label: "Meta Description" }),
      },
    }),
    sources: array({
      label: "Sources",
      items: group({
        label: "Source",
        fields: {
          label: text({ label: "Label", required: true }),
          url: url({ label: "URL", required: true }),
        },
      }),
    }),
  },
})
