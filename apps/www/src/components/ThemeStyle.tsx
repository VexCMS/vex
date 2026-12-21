import { api } from "@convex/_generated/api";
import { buildThemeCss } from "@vexcms/core";

import { vex } from "~/lib/vex";
import type { Theme } from "~/vex.types";

/**
 * Server component that inlines a theme's CSS custom properties: covers the
 * first paint only (no flash of unthemed content) — live updates after a
 * save are `<ThemeLive />`'s job.
 *
 * Rendered at `:root` for the site theme and `:root:root` for the admin
 * theme (0,2,0 specificity wins over 0,1,0 wherever both apply). Only the
 * site block opts into React 19 style hoisting; the admin block renders in
 * place so React tears it down with the admin layout instead of leaving a
 * stale `:root:root` block re-skinning the public site after a client nav
 * out of `/admin`.
 *
 * Renders nothing when Convex is unreachable or no theme is active.
 *
 * @param props - Input props.
 * @param props.scope - `"site"` emits `:root`; `"admin"` emits `:root:root` and
 * reads `adminTheme` with a fallback to the site theme.
 * @returns A `<style>` element, or `null`.
 */
export async function ThemeStyle(props: { scope?: "admin" | "site" }) {
  const scope = props.scope ?? "site";

  let theme: null | Theme = null;
  try {
    theme = await vex.query(scope === "admin" ? api.theme.getAdmin : api.theme.getActive);
  } catch {
    // No deployment reachable at build time — fall back to globals.css.
    return null;
  }
  if (!theme) {
    return null;
  }

  const css = buildThemeCss({ theme, scope });
  if (!css) {
    return null;
  }

  // Only the site block hoists (`react-dom` keeps a hoisted stylesheet
  // resource in `<head>` for the document's life). Admin renders in place
  // so its lifetime is tied to the admin layout.
  if (scope === "admin") {
    return <style dangerouslySetInnerHTML={{ __html: css }} data-vex-theme="admin" />;
  }

  return (
    <style
      dangerouslySetInnerHTML={{ __html: css }}
      href="vex-theme-site"
      precedence="high"
    />
  );
}
