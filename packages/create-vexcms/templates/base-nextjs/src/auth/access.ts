import { defineAccess } from "@vexcms/core"

import {
  TABLE_SLUG_ORGANIZATIONS,
  TABLE_SLUG_USERS,
  USER_ROLES,
} from "~/db/constants"
import {
  images,
  posts, // Example: posts
  users,
} from "~/vex/collections"

/**
 * Access control (RBAC) for the admin panel and every registered collection.
 *
 * Roles (`~/db/constants/auth.ts`):
 * - `admin` — unrestricted.
 * - `editor` — admin panel; full control of posts and images.
 * - `viewer` — admin panel, read-only.
 * - `user` — every new sign-up. Own profile and `images` read; no admin panel.
 *
 * Each subject (collection, global, `adminPanel`) takes `true`/`false` or a
 * per-action map; `"*"` sets the default for whatever isn't named. A check
 * can also be a constraint (`where`/`withIndex`) or a function returning a
 * field map, which allows or denies individual fields. Add a resource here
 * whenever you register a new collection in `vex.config.ts`.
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
