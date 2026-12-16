import type { Metadata } from "next"

import { api } from "@convex/_generated/api"
import { redirect } from "next/navigation"

import { AccountContent } from "~/components/AccountContent"
import { getUserOrg, preloadAuthQuery } from "~/auth/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "Account | VexCMS",
}

/**
 * Self-service account page: signed-in content only. A sessionless or
 * anonymous caller is redirected to sign in and come back here, matching
 * `/admin`'s own `redirect("/auth/sign-in?redirectTo=…")` pattern. `force-dynamic`
 * because the account summary is per-caller and must never be cached.
 */
export default async function AccountPage() {
  const { user } = await getUserOrg()
  if (!user || user.isAnonymous) {
    redirect("/auth/sign-in?redirectTo=/account")
  }
  const preloaded = await preloadAuthQuery(api.account.me, {})
  return <AccountContent preloaded={preloaded} />
}
