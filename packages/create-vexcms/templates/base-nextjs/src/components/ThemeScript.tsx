"use client";

import { buildThemeInitScript } from "@vexcms/react/server";

/**
 * Next.js App Router wrapper around `@vexcms/react/server`'s
 * `buildThemeInitScript` — renders the real blocking theme-init script during
 * SSR, but renders nothing on any CLIENT render of this component.
 *
 * Needed because `next dev` can reconcile the root layout on the client from
 * an RSC payload (e.g. after a thrown `notFound()`), which triggers React's
 * "Encountered a script tag while rendering React component" warning for a
 * `<script>` committed that way. Returning `null` on the client is a no-op:
 * the theme is applied by `.dark` already present in the SSR'd HTML either
 * way, not by this script re-running.
 *
 * @param props - Component props.
 * @param props.storageKey - localStorage key (default: `"vex-theme"`).
 * @returns The real theme-init script during SSR; `null` on every client render.
 */
export function ThemeScript({ storageKey = "vex-theme" }: { storageKey?: string } = {}) {
  if (typeof window !== "undefined") {
    return null;
  }

  return (
    <script
      dangerouslySetInnerHTML={{ __html: buildThemeInitScript({ storageKey }) }}
      suppressHydrationWarning
    />
  );
}
