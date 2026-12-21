import { defineSchema } from "convex/server"

import {
  account,
  apikey,
  images,
  invitation,
  jwks,
  member,
  organization,
  posts, // Example: posts
  session,
  user,
  verification,
  vex_globals,
  vex_versions,
  vex_views,
} from "./vex.schema"

export default defineSchema({
  vex_versions,
  vex_views,
  vex_globals,
  user,
  images,
  posts, // Example: posts
  organization,
  member,
  invitation,
  session,
  verification,
  account,
  apikey,
  jwks,
})
