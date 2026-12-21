import { defineAccess } from "@vexcms/core";
import {
  foundingClaims,
  foundingListings,
  foundingMembers,
  paddleEvents,
} from "@vexcms/paddle/collections";

import { TABLE_SLUG_USERS, USER_ROLES } from "~/db/constants";
import {
  footers,
  headers,
  images,
  leads,
  pages,
  policies,
  posts,
  products,
  telemetryCliEvents,
  telemetryDeploymentDays,
  telemetryDeployments,
  telemetryProjects,
  testimonials,
  themes,
  users,
} from "~/vex/collections";
import { siteSettings } from "~/vex/globals";

const readOnly = {
  "*": false,
  read: true,
};

/**
 * `pages.versions.drafts: true` adds five draft actions to `pages`' permission
 * surface. Neither role below needs a new entry: `admin`'s blanket `"*": true`
 * already covers them, and `user`'s `pages: readOnly` already denies them by
 * default. `getBySlugPreview` passes `drafts: true` with no `access` override,
 * relying on `find`'s per-caller fallback to the published row when
 * `readDrafts` isn't granted.
 */
export const access = defineAccess({
  anonRole: USER_ROLES.user,
  roles: Object.values(USER_ROLES),
  userRolesField: "roles",
  userCollectionSlug: TABLE_SLUG_USERS,
  resources: [
    images,
    users,
    pages,
    policies,
    posts,
    siteSettings,
    themes,
    headers,
    footers,
    testimonials,
    products,
    leads,
    telemetryCliEvents,
    telemetryProjects,
    telemetryDeployments,
    telemetryDeploymentDays,
    foundingMembers,
    foundingListings,
    foundingClaims,
    paddleEvents,
  ],
  permissions: {
    [USER_ROLES.admin]: {
      "*": true,
      telemetryCliEvents: {
        "*": false,
        read: true,
        readViews: true,
      },
      telemetryProjects: {
        "*": false,
        read: true,
        readViews: true,
      },
      telemetryDeployments: {
        "*": false,
        read: true,
        readViews: true,
      },
      telemetryDeploymentDays: {
        "*": false,
        read: true,
        readViews: true,
      },
      // Buyer records and the webhook ledger are written only by the Paddle
      // webhook; the demo role gets nothing (default deny).
      foundingMembers: {
        "*": false,
        read: true,
        readViews: true,
      },
      foundingListings: {
        "*": false,
        read: true,
        readViews: true,
      },
      foundingClaims: {
        "*": false,
        read: true,
        readViews: true,
      },
      paddleEvents: {
        "*": false,
        read: true,
        readViews: true,
      },
    },
    [USER_ROLES.user]: {
      "*": false,
      pages: readOnly,
      posts: readOnly,
      policies: readOnly,
      adminPanel: {
        access: true,
        impersonate: false,
      },
      themes: readOnly,
      images: readOnly,
      // ── Live-demo content (anonymous visitors resolve to this role via `anonRole`).
      // Read-only is enforced server-side by default-deny, not by hiding buttons.
      // `readViews` makes the preset tabs visible; createView/updateView/deleteView stay
      // denied by `"*": false` (view actions are collection-level booleans).
      //
      // Testimonials: every public field EXCEPT `internalScore` — the "Needs Review"
      // preset's hidden `where` filters on exactly that field, so this role sees the
      // hidden-filter badge on that tab and never the filter's own value.
      testimonials: {
        "*": false,
        read: () => ({ "*": true, internalScore: false }),
        readViews: true,
      },
      // Headers/Footers: read-only, so the demo visitor can browse the site-chrome
      // collections (incl. `headers`' live-preview config).
      headers: readOnly,
      footers: readOnly,
      // Products: fully readable — the contrast case proving the UI hides exactly the
      // denied fields elsewhere, nothing more.
      products: {
        "*": false,
        read: true,
        readViews: true,
      },
      // Leads: the hidden-fields showcase — contact email, lead score, and sales notes
      // are admin-only. "Hot Leads" filters on `score` → hidden-filter badge.
      leads: {
        "*": false,
        read: () => ({ "*": true, email: false, score: false, internalNotes: false }),
        readViews: true,
      },
      // Users: your own row only, without the ban and role fields. Every other user's row
      // is denied, signed-out callers included, so no one sees who else has an account;
      // relationship cells pointing at a user render the access-denied placeholder.
      user: {
        "*": false,
        read: {
          where: ({ q, user }) => q.eq("_id", user._id),
          filter: () => ({
            "*": true,
            banned: false,
            banExpires: false,
            banReason: false,
            role: false,
            roles: false,
          }),
        },
      },
      // `_creationTime` added (Part 6 — "hidden unless listed" now applies to system
      // fields too): this role's field map previously implicitly kept it visible;
      // listed explicitly here so a real signed-in `user` (and the anonymous visitor
      // `anonRole` resolves to) doesn't silently lose it. `updatedAt` is NOT a valid
      // key on `siteSettings` — a global, not versioned (confirmed via typecheck:
      // "field map returns a field not on this resource").
      siteSettings: {
        "*": false,
        read: () => ({
          adminTheme: true,
          ogImage: true,
          name: true,
          description: true,
          _creationTime: true,
        }),
        update: () => ({ adminTheme: true }),
      },
    },
  },
});
