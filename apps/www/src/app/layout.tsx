import type { Metadata, Viewport } from "next";

import "./globals.css";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { loadVexConfigModule } from "@vexcms/core";
import { LivePreviewProvider, Toaster, VexConfigErrorBanner } from "@vexcms/react";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { archivo, martianMono } from "~/fonts";

import ClientProviders from "~/components/providers/client";
import ServerProviders from "~/components/providers/server";
import { ThemeLive } from "~/components/ThemeLive";
import { ThemeScript } from "~/components/ThemeScript";
import { ScrollRestoreScript } from "~/components/ScrollRestoreScript";
import { SPEED_INSIGHTS_SAMPLE_RATE } from "~/lib/analytics";

/*
 * Geist carries the whole type system — weight is the only axis the design
 * varies. `fontFamily` theme tokens can override `--font-sans` later in the
 * document, so an editor can change the family without a redeploy.
 *
 * Fonts come from the `geist` package's own exports rather than
 * `next/font/google` (Google Fonts intermittently breaks Turbopack builds,
 * vercel/next.js#99114) or a hand-written node_modules path (breaks under
 * workspace hoisting).
 */

/**
 * The Key favicon set (`src/app/favicon.ico`, `icon.svg`, `icon.png`,
 * `apple-icon.png`, `manifest.ts`) is wired entirely through Next's App
 * Router file conventions, not this `Metadata` object: Next discovers those
 * files itself, fingerprints each one's URL from its own content (the cache
 * bust the old hand-written `?v=` query used to do by hand) and emits the
 * `<link>`/`<meta>` tags server-side on first paint.
 */
export const metadata: Metadata = {
  appleWebApp: { title: "Vex" },
  description: "Built with VexCMS",
  title: "VexCMS",
};

export const viewport: Viewport = {
  themeColor: [
    { color: "#F2F3F5", media: "(prefers-color-scheme: light)" },
    { color: "#08090C", media: "(prefers-color-scheme: dark)" },
  ],
};

/**
 * Root layout. Loads `~/vex.config` through `loadVexConfigModule` before mounting the client
 * providers: the config throws while its module evaluates, so a static import would take the
 * whole app down before any error boundary exists. When it fails, the body is the server-rendered
 * `VexConfigErrorBanner` instead (message in development only), and the providers that would
 * import the broken module never mount.
 *
 * Development only, and the production build strips it: importing the config into this server
 * component makes Next ship every `"use client"` module the config reaches (the Plate editor
 * among them) to every route — measured +683 KB on `/`. A config that always throws already
 * fails `next build`; one that throws only at runtime falls to `global-error.tsx`.
 */
export default async function RootLayout({
  auth,
  policy,
  children,
}: Readonly<{
  auth: React.ReactNode;
  policy: React.ReactNode;
  children: React.ReactNode;
}>) {
  const clientConfig =
    process.env.NODE_ENV === "development"
      ? await loadVexConfigModule({ load: () => import("~/vex.config") })
      : undefined;
  return (
    <html
      className={`${GeistSans.variable} ${GeistMono.variable} ${archivo.variable} ${martianMono.variable} antialiased`}
      lang="en"
      suppressHydrationWarning
    >
      <head>
        {/* `~/components/ThemeScript`, not `@vexcms/react/server`'s directly
            — see that component's doc comment. Applies the persisted
            light/dark class before first paint. ThemeStyle is NOT here (it
            reads Convex); it's emitted per-layout group instead. */}
        <ThemeScript />
        {/* Same App Router wrapper pattern as `ThemeScript` above. Restores
            the edit view's scroll position before first paint on reload. */}
        <ScrollRestoreScript />
      </head>
      <body>
        {clientConfig?.status === "invalid" ? (
          <VexConfigErrorBanner className="min-h-svh" error={clientConfig.error} />
        ) : (
          <ServerProviders>
            <ClientProviders>
              {/* Wraps the whole app, not just `(site)`: `<ThemeLive />`
                  lives here and the overlay only reaches consumers inside
                  the provider. Gates itself on the session-verified cookie
                  plus the live-preview marker, so every public route stays
                  prerenderable. */}
              <LivePreviewProvider>
                <ThemeLive />
                {children}
                {/* `@auth` parallel slot, sibling of this layout. Rendered
                    after `children` so the auth dialog paints over the page
                    that triggered it. */}
                {auth}
                {/* `@policy` parallel slot, same shape as `@auth`. */}
                {policy}
                <Toaster />
              </LivePreviewProvider>
            </ClientProviders>
          </ServerProviders>
        )}
        <Analytics />
        <SpeedInsights sampleRate={SPEED_INSIGHTS_SAMPLE_RATE} />
      </body>
    </html>
  );
}
