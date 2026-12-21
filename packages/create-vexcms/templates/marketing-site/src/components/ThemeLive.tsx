"use client"

import { convexQuery } from "@convex-dev/react-query"
import { api } from "@convex/_generated/api"
import { useQuery } from "@tanstack/react-query"
import { buildThemeCss } from "@vexcms/core"
import { useLivePreviewDocumentQuery } from "@vexcms/react"
import { useEffect, useRef } from "react"

import { GLOBAL_SLUG_SITE_SETTINGS } from "~/db/constants"

/**
 * Client companion to `<ThemeStyle />`: keeps the applied theme live without
 * a page reload, resolving `siteSettings -> theme` through the live-preview
 * overlay so editing it in live preview updates immediately.
 *
 * @param props.scope - Same contract as `<ThemeStyle />`.
 */
export function ThemeLive(props: { scope?: "admin" | "site" }) {
  const scope = props.scope ?? "site"

  const { data: settings } = useLivePreviewDocumentQuery(
    convexQuery(api.siteSettings.get, {}),
    GLOBAL_SLUG_SITE_SETTINGS,
  )

  const themeIds =
    scope === "admin" ? (settings?.adminTheme ?? settings?.activeTheme) : settings?.activeTheme
  const themeId = themeIds?.[0]

  const { data: theme } = useQuery({
    ...convexQuery(api.theme.byId, themeId ? { id: themeId } : "skip"),
    enabled: Boolean(themeId),
  })

  const styleElementRef = useRef<HTMLStyleElement | null>(null)
  useEffect(() => {
    const element = document.createElement("style")
    element.id = `vex-theme-live-${scope}`
    document.body.appendChild(element)
    styleElementRef.current = element

    return () => {
      element.remove()
      styleElementRef.current = null
    }
  }, [scope])

  useEffect(() => {
    const element = styleElementRef.current
    if (!element) {return}

    if (settings === undefined) {return}
    if (themeId && theme === undefined) {return}

    element.textContent = theme ? buildThemeCss({ theme, scope }) : ""
  }, [settings, theme, themeId, scope])

  return null
}
