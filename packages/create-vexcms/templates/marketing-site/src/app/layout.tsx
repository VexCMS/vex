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
import { ThemeLive } from "~/components/ThemeLive"

/** All three `icons.icon` assets are the ember chevron from `BrandMark` — placeholder branding. Replace them, and the "VexCMS" title, with your own. */
export const metadata: Metadata = {
  description: "Built with VexCMS",
  icons: {
    apple: "/favicons/apple-touch-icon.png",
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicons/favicon.ico", sizes: "16x16 32x32 48x48" },
    ],
  },
  title: "VexCMS",
}

/**
 * Root layout. Loads `~/vex.config` before mounting the client providers;
 * falls back to `VexConfigErrorBanner` if it throws, in development only.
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
    <html
      className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}
      lang="en"
      suppressHydrationWarning
    >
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
                <ThemeLive />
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
