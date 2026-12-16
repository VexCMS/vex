import { defineCollection, text } from "@vexcms/core"

import { internal } from "@convex/_generated/api"

import { TABLE_SLUG_USERS } from "~/db/constants"

export const users = defineCollection({
  slug: TABLE_SLUG_USERS,
  admin: {
    useAsTitle: "name",
    icon: "Users",
  },
  labels: {
    singular: "User",
    plural: "Users",
  },
  fields: {
    name: text({ label: "Name", required: true }),
    // Add custom user fields here — the auth adapter already contributes
    // name/email/roles/etc. from Better Auth's schema.
  },
  hooks: {
    afterDelete: async ({ ctx, id }) => {
      await ctx.scheduler.runAfter(0, internal.founding.members.unlinkUser, { userId: id })
    },
  },
})
