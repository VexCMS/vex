import type { ReactNode } from "react"

/**
 * Public-site layout. The `@auth` parallel slot is mounted by the root
 * layout (`app/@auth`), not here, so it also covers `(vexcms)`.
 */
export default function FrontendLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return children
}
