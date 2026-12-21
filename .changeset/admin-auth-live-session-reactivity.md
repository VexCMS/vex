---
"@vexcms/react": patch
---

`useVexAuth()` (and everything built on it — `usePermission`, `useFieldPermissions`,
`useVexPermissions`, `useCanAccessAdminPanel`, `AdminTopNav`'s sign-in/out control, the
RBAC-gated list/paginated-query hooks) now overlays a live client session on top of the
admin server layout's one-time, server-resolved `{ user, organization }`, when the host
app mounts `VexSessionAdapterProvider` (most apps mount it once at the root, covering
`/admin` too).

Fixes a developer-reported bug: an admin edit view opened signed out (readonly) stayed
readonly after a DIFFERENT browser tab signed in with admin privileges — returning to the
already-open tab kept showing readonly until a hard refresh. Root cause: `VexAuthProvider`'s
seeded value is resolved once by the admin route's own Server Component layout at
navigation time and never updates again on its own — a different tab's sign-in never
re-renders it. `useVexAuth()` now also reads the host app's reactive client session (e.g.
Better Auth's `authClient.useSession()`, already bridged through `VexSessionAdapterProvider`
for public-page nav gating) and prefers it once it settles, so the SAME reactive primitives
that already sync it (same-tab, instantly; a different tab's sign-in/out, via Better Auth's
own `storage`-event broadcast and refetch-on-tab-focus — no polling) now also reach every
RBAC check inside `/admin`. A project with no session adapter wired keeps today's
server-only behaviour exactly.

No `@vexcms/better-auth` changes: it has no React/client surface (its `/client` entry point
is plugin-free collection/schema derivation only), so the reactive primitive this fix relies
on is `authClient.useSession()` from `better-auth/react` itself, bridged entirely through
`@vexcms/react`'s existing `VexSessionAdapterProvider`.
