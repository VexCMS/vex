---
"@vexcms/core": patch
"@vexcms/cli": patch
"create-vexcms": patch
---

`generateVexSchema` now always emits the `vex_globals` table, even with no globals registered, so
`convex/schema.ts` imports every framework and auth table from `./vex.schema` instead of
hand-writing `vex_globals`, `account` and the organization tables. Both create-vexcms templates
ship an org-enabled `vex.schema.ts`/`vex.types.ts`; scaffolding without `--orgs` strips the
`organization`/`member`/`invitation` tables and `session.activeOrganizationId` from them. The
`vex doctor` `convex-schema` check now compares `convex/schema.ts` against the tables in the
generated `convex/vex.schema.ts` (warning when it's missing) instead of a fixed hand-written list.

A `where`/`filter` permission check answered with no document under the `any` scope now runs its
`filter` instead of granting every field. create-vexcms's next steps start with `vex dev` rather
than `convex dev --once`.
