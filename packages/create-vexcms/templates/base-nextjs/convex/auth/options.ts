import type { BetterAuthOptions } from "better-auth"

import { anonRoleDatabaseHook } from "@vexcms/better-auth"

import { AUTH_COOKIE_PREFIX, USER_ROLES } from "~/db/constants"

import { createPlugins } from "./plugins"
import { authSchema } from "./schema"

const { plugins: _pluginDescriptors, ...schemaOptions } = authSchema

/**
 * Better Auth options for this project.
 *
 * Model names and `user.additionalFields` come from `./schema`, the one module
 * both this file and `src/vex.config.ts` read, so a field added there reaches
 * the database and the admin panel without being written twice. Everything
 * below the spread is server-only.
 *
 * @see ./schema for the shared, client-safe half
 */
export const authOptions: BetterAuthOptions = {
  ...schemaOptions,
  advanced: { cookiePrefix: AUTH_COOKIE_PREFIX },
  baseURL: process.env.SITE_URL,
  databaseHooks: {
    user: anonRoleDatabaseHook(USER_ROLES.user),
  },
  // {{EMAIL_PASSWORD_AUTH}}
  // {{OAUTH_PROVIDERS}}
  plugins: createPlugins(),
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [process.env.SITE_URL!],
}
