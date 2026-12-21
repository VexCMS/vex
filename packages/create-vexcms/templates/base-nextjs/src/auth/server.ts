import { cache } from "react"

import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs"
import type { VexApiAuth } from "@vexcms/core"

import { api } from "@convex/_generated/api"
import { AUTH_COOKIE_PREFIX } from "~/db/constants"
import { env } from "~/env.mjs"

function isAuthTokenError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /unauthenticated|not authenticated|invalid token|expired/i.test(message)
}

export const {
  fetchAuthAction,
  fetchAuthMutation,
  fetchAuthQuery,
  getToken: getTokenUncached,
  handler,
  isAuthenticated,
  preloadAuthQuery,
} = convexBetterAuthNextJs({
  convexSiteUrl: env.NEXT_PUBLIC_CONVEX_SITE_URL,
  convexUrl: env.NEXT_PUBLIC_CONVEX_URL,
  cookiePrefix: AUTH_COOKIE_PREFIX,
  jwtCache: {
    enabled: true,
    isAuthError: isAuthTokenError,
  },
})

/** Memoized per request (React `cache()`) to avoid redundant cookie-verify round trips. */
export const getToken = cache(getTokenUncached)

/** Memoized per request (React `cache()`) to avoid redundant Convex round trips. */
export const getUserOrg = cache(() => fetchAuthQuery(api.auth.api.getUserOrg, {}))

/**
 * `getUserOrg()`'s `user`/`organization`, widened to `Record<string, unknown>`
 * for callers that only need `VexApiAuth` (RBAC checks, `NextAdminPage`'s
 * `authPromise`, the revalidate route).
 */
export async function getUserOrgForVexApi(): Promise<VexApiAuth> {
  const result = await getUserOrg()
  return {
    ...result,
    user: result.user as Record<string, unknown> | null,
    organization: result.organization as Record<string, unknown> | undefined,
  }
}
