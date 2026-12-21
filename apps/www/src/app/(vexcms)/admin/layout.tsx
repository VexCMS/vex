import type { ReactNode } from "react";

import { NextAdminLayout } from "@vexcms/next/client";

import { getToken, getUserOrgForVexApi } from "~/auth/server";
import { ThemeLive } from "~/components/ThemeLive";
import { ThemeStyle } from "~/components/ThemeStyle";

/**
 * Overlays `base-nextjs`'s admin layout to wire the theme system in:
 * `<ThemeStyle scope="admin" />` covers first paint, `<ThemeLive scope="admin" />`
 * keeps it live after a save. Falls back to the site theme when
 * `siteSettings.adminTheme` is empty.
 *
 * `AuthServerProvider` used to wrap `{children}` here — removed (measured
 * perf fix): it blocked streaming on `getToken()`/`getUserOrg()` resolving,
 * and its `AuthContext` has zero consumers inside the admin tree.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Not awaited (streaming fix) — `NextAdminLayout` resolves it inside the
  // sidebar's own `<Suspense>` boundary, so `{children}` streams immediately.
  const authPromise = getUserOrgForVexApi();
  // Awaited, unlike `authPromise`: `getToken()` is cheap (cached, often a
  // local JWT decode) and must land in the initial SSR HTML for
  // `hasSessionHint()` to see it synchronously at hydration time.
  const sessionToken = await getToken();
  return (
    // `VexConfigProvider` is no longer mounted here — the root layout's
    // `ClientProviders` mounts it once for the whole app.
    <>
      {/* Tells `hasSessionHint()` a session exists, before hydration —
          Better Auth's cookie is httpOnly so JS can't read it directly.
          Never the token itself, just a presence marker. */}
      {sessionToken ? <meta name="vex-session" content="1" /> : null}
      <ThemeStyle scope="admin" />
      <ThemeLive scope="admin" />
      <NextAdminLayout authPromise={authPromise}>{children}</NextAdminLayout>
    </>
  );
}
