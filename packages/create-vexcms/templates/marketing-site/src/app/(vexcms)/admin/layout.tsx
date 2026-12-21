import type { ReactNode } from "react";

import { NextAdminLayout } from "@vexcms/next/client";

import { getToken, getUserOrgForVexApi } from "~/auth/server";
import { ThemeLive } from "~/components/ThemeLive";
import { ThemeStyle } from "~/components/ThemeStyle";

/**
 * Overlays `base-nextjs`'s admin layout to wire the theme system in:
 * `<ThemeStyle scope="admin" />` covers first paint, `<ThemeLive scope="admin" />`
 * keeps it live after a save, falling back to the site theme when
 * `siteSettings.adminTheme` is empty.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const authPromise = getUserOrgForVexApi();
  const sessionToken = await getToken();
  return (
    <>
      {sessionToken ? <meta name="vex-session" content="1" /> : null}
      <ThemeStyle scope="admin" />
      <ThemeLive scope="admin" />
      <NextAdminLayout authPromise={authPromise}>{children}</NextAdminLayout>
    </>
  );
}
