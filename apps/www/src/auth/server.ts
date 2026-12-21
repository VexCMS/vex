import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs"
import type { VexApiAuth } from "@vexcms/core"
import { api } from "@convex/_generated/api"
import { cache } from "react"

import { AUTH_COOKIE_PREFIX } from "~/db/constants"
import { env } from "~/env.mjs"

import { withClientIpAttestation } from "./serverUtils"

// Whether a caught query error looks like a stale/invalid token — used only
// to decide whether `jwtCache` should force a refresh and retry once.
function isAuthTokenError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /unauthenticated|not authenticated|invalid token|expired/i.test(message)
}

export const {
  fetchAuthAction,
  fetchAuthMutation,
  fetchAuthQuery,
  getToken: getTokenUncached,
  handler: rawHandler,
  isAuthenticated,
  preloadAuthQuery,
} = convexBetterAuthNextJs({
  convexSiteUrl: env.NEXT_PUBLIC_CONVEX_SITE_URL,
  convexUrl: env.NEXT_PUBLIC_CONVEX_URL,
  // `getToken`'s own jwtCache path reads `cookiePrefix` as a top-level
  // option to find this app's `<prefix>.convex_jwt` cookie; without it
  // every call silently fell through to the network path.
  cookiePrefix: AUTH_COOKIE_PREFIX,
  // Trusts a locally-decoded, non-expired JWT cookie instead of hitting
  // `/api/auth/convex/token` on every request (perf fix). An SSR permission
  // change can lag by up to the JWT's lifetime before this cache notices,
  // but Convex re-checks `hasPermission` against the token's own claims on
  // every query regardless, so this is a latency tradeoff, not a security hole.
  jwtCache: {
    enabled: true,
    isAuthError: isAuthTokenError,
  },
})

export const handler = withClientIpAttestation({ handler: rawHandler })

/**
 * Memoized per request (React `cache()`). `layout.tsx`, `page.tsx`, and
 * `AuthServerProvider` each independently need the session token — before
 * this, each called the uncached version, so one admin page load cost 2-3
 * real cookie-verify round trips for identical data. `cache()` collapses
 * every call within one render pass into the FIRST one's promise; the rest
 * await it for free.
 */
export const getToken = cache(getTokenUncached)

/**
 * Memoized per request (React `cache()`), for the same reason as `getToken`
 * above: `layout.tsx`, `page.tsx`, and `AuthServerProvider` each
 * independently fetched `{ user, organization }` via `getUserOrg` — 3 real
 * Convex round trips for identical data on one admin page load. Safe to call
 * unconditionally regardless of whether a session exists: an unauthenticated
 * caller resolves to `{ user: null, organization: undefined }`, never throws
 * (see `convex/auth/api.ts`'s own `getUserOrg` handler).
 */
export const getUserOrg = cache(() => fetchAuthQuery(api.auth.api.getUserOrg, {}))

/**
 * `getUserOrg()`'s `user`/`organization`, widened to
 * `Record<string, unknown>` for callers that only need `VexApiAuth` (RBAC
 * checks, `NextAdminPage`'s `authPromise`, the revalidate route) — never
 * the concrete generated `UserDocument`/`OrganizationDocument` shapes
 * `AuthServerProvider`'s `AuthProvider` needs.
 *
 * The cast is the documented bridge for a GENERIC-field-access consumer
 * (`VexApiAuth.user`'s own doc comment: "shape is caller-defined") reading
 * a generated document that is now deliberately closed (no index
 * signature) — see `VexDocumentShape` in `@vexcms/core`.
 */
export async function getUserOrgForVexApi(): Promise<VexApiAuth> {
  const result = await getUserOrg()
  return {
    ...result,
    user: result.user as Record<string, unknown> | null,
    organization: result.organization as Record<string, unknown> | undefined,
  }
}
