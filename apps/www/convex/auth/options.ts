import type { BetterAuthOptions } from "better-auth"

import { AUTH_COOKIE_PREFIX } from "~/db/constants"

import { createPlugins } from "./plugins"
import { authSchema } from "./schema"
import { userDatabaseHooks } from "./userHooks"

// `plugins` on the shared schema is a descriptor map for
// `betterAuthCollections`, not Better Auth plugin instances — dropped by name
// so the intent survives a reordering of the object literal below.
const { plugins: _pluginDescriptors, ...schemaOptions } = authSchema

/**
 * GitHub sign-in, enabled only when both Convex env vars are set — unset on
 * CI and a fresh deployment, so neither needs to carry a GitHub OAuth app.
 * `mapProfileToUser` stores the verified GitHub login as `githubUsername`
 * (only this callback may write it, see `userDatabaseHooks`);
 * `overrideUserInfoOnSignIn` refreshes it (plus name and image) on every
 * sign-in, so a GitHub rename follows.
 */
function githubProvider(): BetterAuthOptions["socialProviders"] {
  const clientId = process.env.GITHUB_CLIENT_ID
  const clientSecret = process.env.GITHUB_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    return undefined
  }
  return {
    github: {
      clientId,
      clientSecret,
      mapProfileToUser: (profile) => ({ githubUsername: profile.login }),
      overrideUserInfoOnSignIn: true,
    },
  }
}

/**
 * Better Auth options for the marketing site.
 *
 * Model names and `user.additionalFields` come from `./schema`, the one module
 * both this file and `~/vex.config` read, so a field added there reaches the
 * database and the admin panel without being written twice.
 *
 * @see ./schema for the shared, client-safe half
 */
export const authOptions: BetterAuthOptions = {
  ...schemaOptions,
  account: { encryptOAuthTokens: true },
  // Unique per app so another Better Auth app on localhost cannot share or
  // shadow this session cookie — see AUTH_COOKIE_PREFIX.
  advanced: { cookiePrefix: AUTH_COOKIE_PREFIX, ipAddress: { disableIpTracking: true } },
  baseURL: process.env.SITE_URL,
  databaseHooks: {
    user: userDatabaseHooks,
  },
  emailAndPassword: {
        enabled: true
      },
  plugins: createPlugins(),
  secret: process.env.BETTER_AUTH_SECRET,
  socialProviders: githubProvider(),
  trustedOrigins: [process.env.SITE_URL!],
  user: { ...schemaOptions.user, deleteUser: { enabled: true } },
}
