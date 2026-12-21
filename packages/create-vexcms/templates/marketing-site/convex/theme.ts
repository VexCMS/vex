import { GLOBAL_SLUG_SITE_SETTINGS, TABLE_SLUG_THEMES } from "~/db/constants"
import { get, globals, normalizeId } from "~/vex/api"
import type { Theme } from "~/vex.types"

import type { QueryCtx } from "./_generated/server"

import { v } from "convex/values"

import { query } from "./_generated/server"

type ActiveTheme = Theme | null

async function resolveTheme(props: {
  ctx: QueryCtx
  field: "activeTheme" | "adminTheme"
}): Promise<ActiveTheme> {
  const settings = await globals.get({
    ctx: props.ctx,
    slug: GLOBAL_SLUG_SITE_SETTINGS,
    access: { bypass: true },
  })
  if (!settings) {return null}

  const themeId = normalizeId({
    ctx: props.ctx,
    collection: TABLE_SLUG_THEMES,
    id: settings[props.field]?.[0] ?? "",
  })
  if (!themeId) {return null}

  return await get({ ctx: props.ctx, collection: TABLE_SLUG_THEMES, id: themeId, access: { bypass: true } })
}

/**
 * The theme applied to the public site — `siteSettings.activeTheme`.
 *
 * Read by `<ThemeStyle />` in the root layout on every render.
 */
export const getActive = query({
  args: {},
  handler: async (ctx): Promise<ActiveTheme> => await resolveTheme({ ctx, field: "activeTheme" }),
})

/**
 * The theme applied to the admin panel.
 *
 * Falls back to `activeTheme` when `adminTheme` is unset, which is the default:
 * the admin adopts the site's palette. Setting `adminTheme` is the opt-out.
 */
export const getAdmin = query({
  args: {},
  handler: async (ctx): Promise<ActiveTheme> =>
    (await resolveTheme({ ctx, field: "adminTheme" })) ??
    (await resolveTheme({ ctx, field: "activeTheme" })),
})

/**
 * One theme document by id, for the client to resolve a theme reference itself.
 *
 * Exists for live preview: `getActive`/`getAdmin` resolve
 * `siteSettings -> theme` on the SERVER, so they answer from the saved global
 * and cannot see an editor's unsaved `activeTheme`. `<ThemeLive />` therefore
 * does the join on the client — overlaid settings, then this lookup.
 *
 * Access is bypassed for the same reason as `resolveTheme`: a palette is public.
 */
export const byId = query({
  args: { id: v.string() },
  handler: async (ctx, args): Promise<ActiveTheme> => {
    const id = normalizeId({ ctx, collection: TABLE_SLUG_THEMES, id: args.id })
    return id ? await get({ ctx, collection: TABLE_SLUG_THEMES, id, access: { bypass: true } }) : null
  },
})
