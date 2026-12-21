"use client"

import "~/lib/zodJitless"

import { VexConfigProvider, VexSessionAdapterProvider } from "@vexcms/react"
import { type PropsWithChildren } from "react"

import BetterAuthClientProvider, { useSession } from "~/auth/client"
import ConvexClientProvider from "~/components/providers/convex"
import config from "~/vex.config"

/**
 * Mounts the app-wide client providers, including the single
 * `VexConfigProvider` for the whole app — admin and public site alike.
 *
 * Also mounts `VexSessionAdapterProvider`, wrapping Better Auth's own
 * `useSession()` so `useCanAccessAdminPanel()` can resolve the caller on
 * public pages, where no server-resolved auth provider is mounted.
 */
export default function ClientProviders({ children }: PropsWithChildren) {
  return (
    <ConvexClientProvider>
      <BetterAuthClientProvider>
        <VexSessionAdapterProvider
          value={{
            useSession: () => {
              const { data, isPending } = useSession()
              return { user: data?.user ?? null, isPending }
            },
          }}
        >
          <VexConfigProvider config={config}>{children}</VexConfigProvider>
        </VexSessionAdapterProvider>
      </BetterAuthClientProvider>
    </ConvexClientProvider>
  )
}
