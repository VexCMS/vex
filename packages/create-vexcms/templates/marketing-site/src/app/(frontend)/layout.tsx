import type { ReactNode } from "react"

import { FirstAdminBootstrap } from "~/components/FirstAdminBootstrap"
import { ThemeStyle } from "~/components/ThemeStyle"

/**
 * Frontend shell: first-paint theme CSS and the first-admin bootstrap. The
 * marketing chrome (header/footer) lives in the nested `(site)` group, so
 * auth routes render standalone — themed, but without site navigation.
 */
export default function FrontendLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <>
      <ThemeStyle />
      <FirstAdminBootstrap />
      {children}
    </>
  )
}
