"use client"

import type { ReactNode } from "react"

import { AuthUIProvider } from "@daveyplate/better-auth-ui"
import Link from "next/link"

import { authClient } from "~/auth/client"

/**
 * Mounts `@daveyplate/better-auth-ui`'s `AuthUIProvider` around `AuthView`
 * only, at the two places it renders — not at the app root.
 *
 * `navigate`/`replace` use a hard navigation (`window.location`) rather than
 * `router.push`/`replace`: the library's success transition does an async
 * `refetchSession()` before navigating, and a client-side push raced that
 * refresh and could land back on the sign-in page despite a real session.
 */
export default function AuthViewProvider({ children }: { children: ReactNode }) {
  return (
    <AuthUIProvider
      authClient={authClient}
      /* {{EMAIL_PASSWORD_CREDENTIALS}} */
      // {{OAUTH_UI_PROVIDERS}}
      Link={Link}
      navigate={(href) => {
        window.location.href = href
      }}
      replace={(href) => {
        window.location.replace(href)
      }}
    >
      {children}
    </AuthUIProvider>
  )
}
