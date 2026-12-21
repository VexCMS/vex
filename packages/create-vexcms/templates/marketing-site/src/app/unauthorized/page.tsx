import { UnauthorizedView } from "@vexcms/react"
import Link from "next/link"

import { ThemeStyle } from "~/components/ThemeStyle"

export const metadata = {
  title: "Access denied",
}

/**
 * Landing page for callers who are signed in but fail the
 * `adminPanel.access` check. Lives outside `(vexcms)/admin`, which redirects
 * here, and outside `(frontend)`, so it emits `<ThemeStyle />` itself.
 */
export default function UnauthorizedPage() {
  return (
    <>
      <ThemeStyle />
      <UnauthorizedView>
        <Link className="text-primary underline" href="/">
          Return to site
        </Link>
      </UnauthorizedView>
    </>
  )
}
