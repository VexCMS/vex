import { createVexDraftModeRoute } from "@vexcms/next/livePreview"

import { getToken, getUserOrgForVexApi } from "~/auth/server"
import config from "~/vex.config.server"

/**
 * `GET /api/vex/live-preview` — enables or disables Next.js Draft Mode for
 * this app's live-preview sessions. Verifies the session, resolves the
 * caller, and requires that they could preview at least one collection or
 * global before enabling Draft Mode and redirecting back.
 *
 * Also handles leaving preview mode via `?disable=1`. See
 * `createVexDraftModeRoute`'s own doc comment for the full decision tree.
 */
export const { GET } = createVexDraftModeRoute({ getToken, getRequestAuth: getUserOrgForVexApi, config })
