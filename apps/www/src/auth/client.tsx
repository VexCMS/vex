import type { ReactNode } from "react"

import { apiKeyClient } from "@better-auth/api-key/client"
import { convexClient } from "@convex-dev/better-auth/client/plugins"
import { VexAdminAuthAdapterProvider } from "@vexcms/next/auth"
import { disableLivePreview } from "@vexcms/next/livePreview/client"
import { clearEditScrollStorage, useAuthTransition } from "@vexcms/react"
import { adminClient, anonymousClient } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

import { env } from "~/env.mjs"

/**
 * Global Better Auth client for this project.
 *
 * Configured with the site's auth base URL and plugins for admin roles,
 * anonymous access, API key auth, and Convex session storage. Add
 * `organizationClient()` from `better-auth/client/plugins` here if you enable
 * organizations (`--orgs`, or by hand later) — the server-side `organization()`
 * plugin alone does not surface org UI on the client.
 *
 * @see signIn, signOut, useSession — destructured from this client
 * @see BetterAuthClientProvider — wraps the app with this client
 */
export const authClient = createAuthClient({
  basePath: "/api/auth",
  // Same-origin in the browser (CSP's `connect-src 'self'` blocks
  // cross-origin); the env value only serves server renders.
  baseURL: typeof window === "undefined" ? env.NEXT_PUBLIC_SITE_URL : window.location.origin,
  plugins: [adminClient(), anonymousClient(), apiKeyClient(), convexClient()],
})

export const { signIn, signOut, useSession } = authClient

// eslint-disable-next-line @typescript-eslint/no-empty-function
authClient.$store.listen("$sessionSignal", () => {})

/**
 * Mounts `VexAdminAuthAdapterProvider` so the admin panel's top-bar
 * sign-in/out control has a `signInHref`/`signOut` to call. `signOut`
 * signs out then full-reloads the page (never `router.refresh()`) so the
 * admin shell never re-renders in a signed-out state while queries re-run
 * anonymously underneath it.
 */
export default function BetterAuthClientProvider({ children }: { children: ReactNode }) {
  // Needs an `AuthTransitionProvider` ancestor (mounted by
  // `ConvexClientProvider` one level up).
  const { beginTransition } = useAuthTransition()
  return (
    <VexAdminAuthAdapterProvider
      value={{
        // `modal=1` tells this deliberate "Sign in" click apart from a
        // server guard redirect that also carries `redirectTo`.
        signInHref: (redirectTo) =>
          `/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}&modal=1`,
        signOut: () => {
          // Set before the network call resolves so list hooks start
          // ignoring stale pages early; `skipRefresh` avoids racing the
          // full reload below.
          beginTransition(null, { skipRefresh: true })
          // Clears stale live-preview cookies from this or the pop-out tab.
          void disableLivePreview()
          // Clears persisted edit-view scroll offsets so a different
          // identity signing in on this tab doesn't inherit them.
          clearEditScrollStorage()
          const reloadPage = () => {
            window.location.reload()
          }
          // Reload either way — a stale cache after a failed sign-out is
          // worse than a redundant reload.
          return signOut().then(reloadPage).catch(reloadPage)
        },
      }}
    >
      {children}
    </VexAdminAuthAdapterProvider>
  )
}
