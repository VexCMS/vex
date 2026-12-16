import type { BetterAuthOptions } from "better-auth"

import { anonRoleDatabaseHook } from "@vexcms/better-auth"

import { USER_ROLES } from "~/db/constants"

type UserDatabaseHooks = NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["user"]>

type HookContext = Parameters<NonNullable<NonNullable<UserDatabaseHooks["create"]>["before"]>>[1]

/** The OAuth callback route Better Auth runs a social sign-in through. */
const OAUTH_CALLBACK_PATH = "/callback/:id"

/**
 * Whether a user write comes from the GitHub OAuth callback: the only
 * request allowed to set `githubUsername`, which there holds the login
 * `mapProfileToUser` read from GitHub's verified profile.
 *
 * @param context - The Better Auth endpoint context of the write, `null` outside an endpoint.
 * @returns `true` for the GitHub callback only.
 */
export function isGithubCallback(context: HookContext): boolean {
  return context?.path === OAUTH_CALLBACK_PATH && context.params?.id === "github"
}

/**
 * Removes `githubUsername` from a user write that doesn't come from the
 * GitHub OAuth callback, so sign-up, profile updates and any other endpoint
 * that accepts user input can never set it.
 *
 * @param props.data - The user fields being written.
 * @param props.context - The Better Auth endpoint context of the write.
 * @returns The fields to write.
 */
export function stripGithubUsername(props: { context: HookContext; data: Record<string, unknown> }): Record<string, unknown> {
  if (!("githubUsername" in props.data) || isGithubCallback(props.context)) {
    return props.data
  }
  const { githubUsername: _githubUsername, ...rest } = props.data
  return rest
}

const anonRoleHook = anonRoleDatabaseHook(USER_ROLES.user)

/**
 * `databaseHooks.user` for the site: anonymous users get the `user` role
 * (`anonRoleDatabaseHook`), and `githubUsername` is written only by a GitHub
 * sign-in, on create and on the profile refresh of every later sign-in.
 */
export const userDatabaseHooks: UserDatabaseHooks = {
  create: {
    before: async (user, context) => {
      const { data } = await anonRoleHook.create.before(user)
      return { data: stripGithubUsername({ context, data }) }
    },
  },
  update: {
    before: async (data, context) => ({ data: stripGithubUsername({ context, data }) }),
  },
}
