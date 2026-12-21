import { defineAccess } from "@vexcms/core"

import {
  TABLE_SLUG_ORGANIZATIONS,
  TABLE_SLUG_USERS,
  USER_ROLES,
} from "~/db/constants"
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

/**
 * Access control (RBAC) for the admin panel and every registered collection.
 *
 * Roles: `admin` (unrestricted), `editor` (full content control), `viewer`
 * (read-only), `user` (every sign-up — own profile and `images` read only).
 * Each subject takes `true`/`false`, a per-action map, a constraint
 * (`where`/`withIndex`), or a function returning a field map.
 *
 * @see https://docs.vexcms.dev/guides/access-control/
 */
export const access = defineAccess({
  anonRole: USER_ROLES.user,
  roles: Object.values(USER_ROLES),
  userRolesField: "roles",
  userCollectionSlug: TABLE_SLUG_USERS,
  orgCollectionSlug: TABLE_SLUG_ORGANIZATIONS,
  resources: [
    images,
    users,
    pages,
    headers,
    footers,
    themes,
    siteSettings,
    posts, // Example: posts
  ],
  permissions: {
    [USER_ROLES.admin]: {
      "*": true,
    },
    [USER_ROLES.editor]: {
      "*": false,
      adminPanel: {
        access: true,
      },
      images: true,
      pages: true,
      headers: true,
      footers: true,
      themes: true,
      siteSettings: true,
      // Example: posts
      posts: {
        "*": true,
        update: () => ({ "*": true, author: false }),
        saveDraft: () => ({ "*": true, author: false }),
      },
      user: {
        "*": false,
        read: ({ user, data }) => (data?.email === user.email ? { "*": true } : { "*": false, name: true }),
        update: {
          where: ({ user, q }) => q.eq("email", user.email),
        },
      },
    },
    [USER_ROLES.viewer]: {
      "*": false,
      adminPanel: {
        access: true,
      },
      images: {
        "*": false,
        read: true,
      },
      pages: {
        "*": false,
        read: true,
        readDrafts: true,
      },
      headers: {
        "*": false,
        read: true,
      },
      footers: {
        "*": false,
        read: true,
      },
      themes: {
        "*": false,
        read: true,
      },
      siteSettings: {
        "*": false,
        read: true,
      },
      // Example: posts
      posts: {
        "*": false,
        read: true,
        readDrafts: true,
        readViews: true,
      },
      user: {
        "*": false,
        read: ({ user, data }) => (data?.email === user.email ? { "*": true } : { "*": false, name: true }),
        update: {
          where: ({ user, q }) => q.eq("email", user.email),
        },
      },
    },
    [USER_ROLES.user]: {
      "*": false,
      adminPanel: {
        access: false,
      },
      images: {
        "*": false,
        read: true,
      },
      user: {
        "*": false,
        read: {
          withIndex: ({ user }) => ({ name: "by_email", range: (ix) => ix.eq("email", user.email) }),
        },
        update: {
          where: ({ user, q }) => q.eq("email", user.email),
        },
      },
    },
  },
})
