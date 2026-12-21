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
  baseURL: typeof window === "undefined" ? env.NEXT_PUBLIC_SITE_URL : window.location.origin,
  plugins: [adminClient(), anonymousClient(), apiKeyClient(), convexClient()],
})

export const { signIn, signOut, useSession } = authClient

// eslint-disable-next-line @typescript-eslint/no-empty-function
authClient.$store.listen("$sessionSignal", () => {})

/**
 * Mounts `VexAdminAuthAdapterProvider` (`@vexcms/next/auth`) so the admin
 * panel's top-bar sign-in/out control has a `signInHref`/`signOut` to call.
 */
export default function BetterAuthClientProvider({ children }: { children: ReactNode }) {
  const { beginTransition } = useAuthTransition()
  return (
    <VexAdminAuthAdapterProvider
      value={{
        signInHref: (redirectTo) =>
          `/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}&modal=1`,
        signOut: () => {
          beginTransition(null, { skipRefresh: true })
          void disableLivePreview()
          clearEditScrollStorage()
          const reloadPage = () => {
            window.location.reload()
          }
          return signOut().then(reloadPage).catch(reloadPage)
        },
      }}
    >
      {children}
    </VexAdminAuthAdapterProvider>
  )
}
