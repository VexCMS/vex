import type { ReactNode } from "react"

import { NextAdminLayout } from "@vexcms/next/client"

import { getToken, getUserOrgForVexApi } from "~/auth/server"

/**
 * Admin layout. Streams `{children}` and its own chrome immediately: the
 * auth promise is resolved inside `NextAdminLayout`'s own sidebar Suspense
 * boundary rather than awaited here.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const authPromise = getUserOrgForVexApi()
  const sessionToken = await getToken()
  return (
    <>
      {sessionToken ? <meta name="vex-session" content="1" /> : null}
      <NextAdminLayout authPromise={authPromise}>{children}</NextAdminLayout>
    </>
  )
}
