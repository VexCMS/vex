import { api } from "@convex/_generated/api"
import { buildThemeCss } from "@vexcms/core"

import { vex } from "~/lib/vex"
import type { Theme } from "~/vex.types"

/**
 * Server component that inlines a theme's CSS custom properties — the root
 * layout emits the site theme at `:root`, the admin layout emits the admin
 * theme at `:root:root`, which outranks it. Covers first paint only; live
 * updates after a save are `<ThemeLive />`'s job.
 *
 * @param props.scope - `"site"` emits `:root`; `"admin"` emits `:root:root`
 *   and reads `adminTheme` with a fallback to the site theme.
 * @returns A `<style>` element, or `null`.
 */
export async function ThemeStyle(props: { scope?: "admin" | "site" }) {
  const scope = props.scope ?? "site"

  let theme: null | Theme = null
  try {
    theme = await vex.query(scope === "admin" ? api.theme.getAdmin : api.theme.getActive)
  } catch {
    return null
  }
  if (!theme) {return null}

  const css = buildThemeCss({ theme, scope })
  if (!css) {return null}

  if (scope === "admin") {
    return <style dangerouslySetInnerHTML={{ __html: css }} data-vex-theme="admin" />
  }

  return (
    <style
      dangerouslySetInnerHTML={{ __html: css }}
      href="vex-theme-site"
      precedence="high"
    />
  )
}
