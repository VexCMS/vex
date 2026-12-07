---
"create-vexcms": patch
---

Fix new projects failing `typecheck` with a Better Auth plugin type error (TS2322 in
`convex/auth/options.ts`). `@better-auth/utils@0.5.2` was published after `better-auth@1.7.18`,
which pins `0.5.1`, while its plugins and adapters accept `^0.5.0`; installs then resolved two
copies of `@better-auth/core` whose plugin types don't match. The template now pins
`@better-auth/utils` to `0.5.1` through its `overrides`, which `create-vexcms` carries into
every package manager's format.
