import { defineSchema } from "convex/server"

import {
  account,
  apikey,
  footers,
  headers,
  images,
  invitation,
  jwks,
  member,
  organization,
  pages,
  posts, // Example: posts
  session,
  themes,
  user,
  verification,
  vex_globals,
  vex_versions,
  vex_views,
} from "./vex.schema"

export default defineSchema({
  pages,
  posts, // Example: posts
  headers,
  footers,
  themes,
  user,
  vex_versions,
  vex_views,
  vex_globals,
  images,
  organization,
  member,
  invitation,
  session,
  verification,
  account,
  apikey,
  jwks,
})
