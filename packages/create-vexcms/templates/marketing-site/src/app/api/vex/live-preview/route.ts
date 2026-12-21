import { createVexDraftModeRoute } from "@vexcms/next/livePreview"

import { getToken, getUserOrgForVexApi } from "~/auth/server"
import config from "~/vex.config.server"

/**
 * `GET /api/vex/live-preview` — enables or disables Next.js Draft Mode for
 * live-preview sessions, requiring the caller to have preview access on at
 * least one collection or global before enabling it.
 */
export const { GET } = createVexDraftModeRoute({ getToken, getRequestAuth: getUserOrgForVexApi, config })
