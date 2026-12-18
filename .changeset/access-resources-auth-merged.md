---
"@vexcms/core": patch
---

A field map that hides an auth-adapter field on the user collection (for example `banned`,
`role` or `roles` from Better Auth) no longer logs `Field map for "user.read" returns a field not
declared on "user"` on every read. `defineAccess` only sees the collections you declare, so it
didn't know about the fields the auth adapter merges in; `defineConfig` now hands the returned
`access` the merged collections, and the dev-only undeclared-field warning checks against those.
The fields were already hidden correctly; only the warning was wrong.
