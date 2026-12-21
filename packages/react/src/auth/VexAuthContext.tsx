"use client";

import type { VexApiAuth } from "@vexcms/core";
import { createContext, useContext, useMemo } from "react";

import { globalSingleton } from "../utils/globalSingleton";
import { useVexSessionAdapter } from "./VexSessionAdapterContext";

// A stable, module-private reference — `createContext()` runs once, so this
// object's IDENTITY (not its shape) is what `useIsVexAuthProviderMounted`
// below compares against. `VexAuthProvider` always passes a FRESH `{ user,
// organization }` literal as `value`, even when seeding `{ user: null }` for
// a signed-out admin caller, so that literal is never `===` this constant —
// only "no provider in the tree at all" is. This is how
// `useCanAccessAdminPanel` tells "inside the admin tree, signed out" apart
// from "outside the admin tree entirely" (every public page), which the
// VALUE `{ user: null }` alone cannot distinguish.
const DEFAULT_VEX_AUTH: VexApiAuth = { user: null };
const VexAuthContext = globalSingleton("auth/VexAuthContext", () => createContext<VexApiAuth>(DEFAULT_VEX_AUTH));

/**
 * Reads the current caller `{ user, organization }` for permission checks
 * (`usePermission`, `useFieldPermissions`, `useVexPermissions`, nav gating).
 *
 * Merges two layers:
 * - The SEEDED value `VexAuthProvider` carries — the admin server layout's
 *   own auth resolution at the time this route was navigated into.
 *   Synchronous and correct for first paint, but otherwise static: a Server
 *   Component layout never re-renders just because a DIFFERENT browser tab
 *   signed in or out.
 * - The LIVE value from `useVexSessionAdapter()`, if the host app mounted
 *   one (most apps mount `VexSessionAdapterProvider` once at the root,
 *   covering `/admin` too — see that module's own doc comment). This is the
 *   SAME reactive client session (e.g. Better Auth's
 *   `authClient.useSession()`) a public-page header already reads via
 *   `useCanAccessAdminPanel()`. Better Auth's client session store updates
 *   immediately on a same-tab sign-in/out and, for a DIFFERENT tab's
 *   sign-in/out, via its own `storage`-event broadcast
 *   (`better-auth/client/broadcast-channel`) — no polling required.
 *
 * Once the live session settles (`isPending: false`), it wins: it is
 * strictly newer information than whatever the server resolved at
 * navigation time. While it is still resolving, or no adapter is mounted at
 * all, the seeded value is used, so first paint never blocks on a client
 * round trip and a project with no session adapter wired keeps today's
 * (purely server-resolved) behaviour exactly. `organization` falls back to
 * the seeded value whenever the adapter's own mapping omits it (most apps
 * do — see `VexSessionAdapter.useSession`'s own doc comment).
 *
 * @returns The current caller `{ user, organization }`, live once a session
 *   adapter is mounted and resolved.
 */
export function useVexAuth(): VexApiAuth {
  const seeded = useContext(VexAuthContext);
  // Called unconditionally, like `useCanAccessAdminPanel`'s own identical
  // call — an adapter's presence is fixed for the app's lifetime (it never
  // toggles render to render), only whether the optional call below fires
  // does.
  const session = useVexSessionAdapter()?.useSession();
  return useMemo(() => {
    if (!session || session.isPending) return seeded;
    return { user: session.user, organization: session.organization ?? seeded.organization };
  }, [seeded, session?.user, session?.organization, session?.isPending]);
}

/**
 * Whether `VexAuthProvider` is mounted above the calling component —
 * `useCanAccessAdminPanel`'s sole use case, to pick between the
 * server-resolved admin auth (`useVexAuth()`) and a client session adapter
 * (`useVexSessionAdapter()`) for a public page outside `/admin`, where no
 * `VexAuthProvider` is ever mounted.
 *
 * @returns `true` once any `VexAuthProvider` ancestor exists, regardless of
 *   what it seeds `value` to (including `{ user: null }`, a signed-out admin
 *   caller) — `false` only when the context never resolved past its own
 *   module-private default.
 */
export function useIsVexAuthProviderMounted(): boolean {
  return useContext(VexAuthContext) !== DEFAULT_VEX_AUTH;
}
/**
 * Seeds `VexAuthContext` with the server-resolved caller for the client tree
 * beneath it, so `useVexAuth`/`usePermission` see the same `{ user, organization }`
 * without an extra round trip.
 *
 * @param props - The resolved caller to provide, and the subtree that consumes it.
 * @returns The context provider wrapping `props.children`.
 */
export function VexAuthProvider(props: { value: VexApiAuth; children: React.ReactNode }) {
  return <VexAuthContext.Provider value={props.value}>{props.children}</VexAuthContext.Provider>;
}
