import type { Metadata } from "next"

import "./globals.css"

import { loadVexConfigModule } from "@vexcms/core"
import { LivePreviewProvider, VexConfigErrorBanner } from "@vexcms/react"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"

import ClientProviders from "~/components/providers/client"
import ServerProviders from "~/components/providers/server"
import { ThemeScript } from "~/components/ThemeScript"
import { ScrollRestoreScript } from "~/components/ScrollRestoreScript"

export const metadata: Metadata = {
  description: "Built with VexCMS",
  icons: { icon: "/favicons/favicon.ico" },
  title: "VexCMS",
}

/**
 * Root layout. Loads `~/vex.config` through `loadVexConfigModule` before
 * mounting the client providers, so a config that throws while its module
 * evaluates renders the server-rendered `VexConfigErrorBanner` instead of
 * crashing the app. Development only — the production build strips it.
 */
export default async function RootLayout({
  auth,
  children,
}: Readonly<{
  auth: React.ReactNode
  children: React.ReactNode
}>) {
  const clientConfig =
    process.env.NODE_ENV === "development"
      ? await loadVexConfigModule({ load: () => import("~/vex.config") })
      : undefined
  return (
    <html className={`${GeistSans.variable} ${GeistMono.variable} antialiased`} lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
        <ScrollRestoreScript />
      </head>
      <body>
        {clientConfig?.status === "invalid" ? (
          <VexConfigErrorBanner className="min-h-svh" error={clientConfig.error} />
        ) : (
          <ServerProviders>
            <ClientProviders>
              <LivePreviewProvider>
                {children}
                {auth}
              </LivePreviewProvider>
            </ClientProviders>
          </ServerProviders>
        )}
      </body>
    </html>
  )
}
