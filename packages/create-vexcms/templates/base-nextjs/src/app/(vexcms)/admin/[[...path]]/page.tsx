import { canAccessAdminPanel, loadVexConfigModule } from "@vexcms/core";
import { VexConfigErrorBanner } from "@vexcms/react";
import { NextAdminPage } from "@vexcms/next/server";
import { redirect } from "next/navigation";

import { getToken, getUserOrgForVexApi } from "~/auth/server";

export const dynamic = "force-dynamic";

/**
 * Admin panel route. Gates on authentication and authorization, both
 * resolved before anything streams. Denied redirects to `/auth/sign-in`
 * when there was no token, else `/unauthorized` (a signed-in caller whose
 * role doesn't pass).
 */
export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [resolvedParams, resolvedSearchParams] = await Promise.all([params, searchParams]);

  const clientConfig = await loadVexConfigModule({ load: () => import("~/vex.config") });
  if (clientConfig.status === "invalid") {
    return <VexConfigErrorBanner error={clientConfig.error} />;
  }

  const session = await loadAdminSession();
  if (!session) {
    redirect("/unauthorized");
  }
  const { token, auth } = session;

  if (
    !canAccessAdminPanel({
      access: clientConfig.config.access,
      user: auth.user,
      organization: auth.organization,
    })
  ) {
    redirect(
      token
        ? "/unauthorized"
        : `/auth/sign-in?redirectTo=${encodeURIComponent(
            buildAdminRequestPath(resolvedParams.path, resolvedSearchParams),
          )}`,
    );
  }

  const serverConfig = await loadVexConfigModule({ load: () => import("~/vex.config.server") });
  if (serverConfig.status === "invalid") {
    return <VexConfigErrorBanner error={serverConfig.error} />;
  }

  return (
    <NextAdminPage
      config={serverConfig.config}
      params={params}
      searchParams={searchParams}
      tokenPromise={Promise.resolve(token)}
      authPromise={Promise.resolve(auth)}
    />
  );
}

async function loadAdminSession() {
  try {
    const token = await getToken();
    const auth = await getUserOrgForVexApi();
    return { token, auth };
  } catch {
    return null;
  }
}

function buildAdminRequestPath(
  path: string[] | undefined,
  searchParams: Record<string, string | string[] | undefined>,
): string {
  const segments = path?.length ? `/${path.join("/")}` : "";
  const query = Object.entries(searchParams).flatMap(([key, value]) =>
    value === undefined ? [] : (Array.isArray(value) ? value : [value]).map((v) => `${key}=${v}`),
  );
  return `/admin${segments}${query.length ? `?${query.join("&")}` : ""}`;
}
