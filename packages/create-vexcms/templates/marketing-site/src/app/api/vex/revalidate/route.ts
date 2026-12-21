import { api } from "@convex/_generated/api"
import { createVexRevalidateRoute } from "@vexcms/next/cache"

import { getToken, getUserOrgForVexApi } from "~/auth/server"
import { vex } from "~/lib/vex"
import config from "~/vex.config.server"

/**
 * `POST /api/vex/revalidate` — session-authorized path purge, called by the
 * admin panel after a write or via its Revalidate control.
 */
export const { POST } = createVexRevalidateRoute({
  config,
  getToken,
  getAuth: getUserOrgForVexApi,
  listCollection: async (collection) => {
    if (collection !== "pages") return []
    const entries = await vex.query(api.pages.publishedSlugs, {})
    return entries.map(({ slug }) => ({ slug }))
  },
})
