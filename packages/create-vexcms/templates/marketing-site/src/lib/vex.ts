import { createVexServerClient } from "@vexcms/next/cache"

import { env } from "~/env.mjs"

/** The single shared Convex read client, so repeated reads in one request collapse into one round trip. */
export const vex = createVexServerClient({ url: env.NEXT_PUBLIC_CONVEX_URL })
