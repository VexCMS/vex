import { authSchema } from "@convex/auth/schema"
import { betterAuthCollections } from "@vexcms/better-auth/client"
import { defineConfig } from "@vexcms/core"
import { uploadFile } from "@vexcms/file-storage-convex/client"
import { plateEditor } from "@vexcms/richtext-plate"

import { access } from "~/auth/access"
import { resolvePagePath } from "~/lib/resolvePagePath"
import {
  footers,
  headers,
  images,
  pages,
  posts, // Example: posts
  themes,
  users,
} from "~/vex/collections"
import { siteSettings } from "~/vex/globals"

import { TABLE_SLUG_PAGES } from "./db/constants"

/**
 * VexCMS client-safe configuration for the marketing site. Imported directly
 * by the browser via `VexConfigProvider`.
 *
 * @see ./vex.config.server for the auth adapter and storage adapter wiring
 */
const vexConfig = defineConfig({
  access,
  authCollections: betterAuthCollections(authSchema),
  editor: plateEditor(),
  admin: {
    sidebar: {
      side: "right",
    },
    livePreview: {
      collections: {
        headers: { url: "/" },
      },
      globals: {
        siteSettings: {
          url: {
            server: async ({ vex }) => {
              const [page] = await vex.find({
                collection: TABLE_SLUG_PAGES,
                withIndex: {
                  name: "by_slug",
                  range: (q) => q.eq("slug", "home"),
                },
                limit: 1,
              })
              return page ? `/${String(page.slug)}` : "/"
            },
          },
        },
      },
      allowedOrigins: [
        "http://localhost:3000",
        ...(process.env.NEXT_PUBLIC_SITE_URL ? [process.env.NEXT_PUBLIC_SITE_URL] : []),
      ],
    },
  },
  storage: {
    clientUploads: { convex: uploadFile },
  },
  collections: [
    users,
    pages,
    posts, // Example: posts
    headers,
    footers,
    themes,
  ],
  mediaCollections: [images],
  globals: [siteSettings],
  routes: {
    map: ({ collection, doc }) => {
      if (collection !== pages.slug) return []
      const { slug } = doc
      if (typeof slug !== "string") return []
      const path = resolvePagePath(slug)
      return path === undefined ? [] : [path]
    },
  },
})

export default vexConfig
