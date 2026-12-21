"use client";

import { convexQuery } from "@convex-dev/react-query";
import { api } from "@convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { buildThemeCss } from "@vexcms/core";
import { useLivePreviewDocumentQuery } from "@vexcms/react";
import { useEffect, useRef } from "react";

import { GLOBAL_SLUG_SITE_SETTINGS } from "~/db/constants";

/**
 * Client companion to the server `<ThemeStyle />`: keeps the applied theme
 * live without a page reload.
 *
 * Resolves `siteSettings -> theme` in two steps rather than subscribing to
 * `api.theme.getActive`, which joins server-side and is blind to an
 * editor's unsaved `activeTheme` in live preview. The CSS goes into an
 * effect-managed `<style>` appended to the end of `<body>` (hoisted styles
 * don't reliably update in place) — the one position after both server
 * blocks, so it wins at equal specificity once it exists.
 *
 * @param props - Input props.
 * @param props.scope - Same contract as `<ThemeStyle />`: `"site"` emits
 * `:root`, `"admin"` emits `:root:root` with the `adminTheme` fallback.
 * @returns Nothing — the style element is managed imperatively.
 */
export function ThemeLive(props: { scope?: "admin" | "site" }) {
  const scope = props.scope ?? "site";

  const { data: settings } = useLivePreviewDocumentQuery(
    convexQuery(api.siteSettings.get, {}),
    GLOBAL_SLUG_SITE_SETTINGS,
  );

  const themeIds =
    scope === "admin" ? (settings?.adminTheme ?? settings?.activeTheme) : settings?.activeTheme;
  const themeId = themeIds?.[0];

  const { data: theme } = useQuery({
    ...convexQuery(api.theme.byId, themeId ? { id: themeId } : "skip"),
    enabled: Boolean(themeId),
  });

  // Owning the element in its own mount-scoped effect is load-bearing:
  // creating it in the CSS-writing effect meant a dependency change ran
  // cleanup first, exposing the server CSS for the length of the round trip.
  const styleElementRef = useRef<HTMLStyleElement | null>(null);
  useEffect(() => {
    const element = document.createElement("style");
    element.id = `vex-theme-live-${scope}`;
    document.body.appendChild(element);
    styleElementRef.current = element;

    return () => {
      // Admin routes unmount their scope on navigation back to the site; the
      // override must not outlive the layout that owns it.
      element.remove();
      styleElementRef.current = null;
    };
  }, [scope]);

  useEffect(() => {
    const element = styleElementRef.current;
    if (!element) {
      return;
    }

    // Still resolving — hold whatever is already applied. Before first paint
    // that is the server CSS; mid-preview it is the last previewed theme.
    if (settings === undefined) {
      return;
    }
    if (themeId && theme === undefined) {
      return;
    }

    element.textContent = theme ? buildThemeCss({ theme, scope }) : "";
  }, [settings, theme, themeId, scope]);

  return null;
}
