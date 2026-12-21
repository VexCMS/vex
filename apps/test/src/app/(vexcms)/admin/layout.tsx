import type { ReactNode } from "react";

import { NextAdminLayout } from "@vexcms/next/client";

import { getToken, getUserOrgForVexApi } from "~/auth/server";
import { ThemeLive } from "~/components/ThemeLive";
import { ThemeStyle } from "~/components/ThemeStyle";

import { ClientProviders } from "./clientProviders";

/**
 * No `AuthServerProvider` wrapper here (perf fix, measured): it awaits auth before
 * returning `{children}`, blocking all streaming under it. Safe to remove — nothing
 * in the admin tree reads its `AuthContext`.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Not awaited (perf/streaming fix): `NextAdminLayout` resolves this inside its own
  // `<Suspense>` boundary, so chrome streams immediately instead of waiting on Convex.
  const authPromise = getUserOrgForVexApi();
  // Awaited, unlike `authPromise`: cheap (cache()-memoized, local JWT decode) and the
  // `<meta name="vex-session">` below must land in the initial SSR HTML, pre-hydration.
  const sessionToken = await getToken();
  return (
    <ClientProviders>
      {/* Presence marker only (never the token itself) for `hasSessionHint()`:
          the session cookie is httpOnly so client JS can't see it otherwise. */}
      {sessionToken ? <meta name="vex-session" content="1" /> : null}
      {/* Outranks the root layout's site theme on admin routes; falls back to it
        when `siteSettings.adminTheme` is empty. */}
      <ThemeStyle scope="admin" />
      <ThemeLive scope="admin" />
      <NextAdminLayout authPromise={authPromise}>{children}</NextAdminLayout>
    </ClientProviders>
  );
}
