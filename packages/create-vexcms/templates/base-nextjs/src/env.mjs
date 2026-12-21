import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"

export const env = createEnv({
  client: {
    NEXT_PUBLIC_CONVEX_SITE_URL: z.string(),
    NEXT_PUBLIC_CONVEX_URL: z.string(),
    NEXT_PUBLIC_SITE_URL: z.string(),
  },

  emptyStringAsUndefined: true,

  runtimeEnv: {
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    // {{OAUTH_ENV_RUNTIME_MAPPING}}
    NEXT_PUBLIC_CONVEX_SITE_URL: process.env.NEXT_PUBLIC_CONVEX_SITE_URL,
    NEXT_PUBLIC_CONVEX_URL: process.env.NEXT_PUBLIC_CONVEX_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NODE_ENV: process.env.NODE_ENV,
  },
  server: {
    BETTER_AUTH_SECRET: z.string(),
    // {{OAUTH_ENV_SERVER_SCHEMA}}
    NODE_ENV: z.enum(["development", "test", "production"]),
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION || !!process.env.CONVEX_CLOUD_URL,
})
