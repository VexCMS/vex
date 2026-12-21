"use client";

import { buildScrollRestoreInitScript } from "@vexcms/react/server";

/**
 * Next.js App Router wrapper around `@vexcms/react/server`'s
 * `buildScrollRestoreInitScript` — renders the real head-level scroll-restore
 * script during SSR, but renders nothing on any CLIENT render of this
 * component. Same rationale as `~/components/ThemeScript.tsx`.
 *
 * @returns The real scroll-restore-init script during SSR; `null` on every client render.
 */
export function ScrollRestoreScript() {
  if (typeof window !== "undefined") {
    return null
  }

  return <script dangerouslySetInnerHTML={{ __html: buildScrollRestoreInitScript() }} suppressHydrationWarning />
}
