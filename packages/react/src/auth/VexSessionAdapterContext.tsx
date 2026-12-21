"use client";

import type { VexApiAuth } from "@vexcms/core";
import { createContext, useContext, type ReactNode } from "react";

import { globalSingleton } from "../utils/globalSingleton";

/**
 * The reactive session shape `useCanAccessAdminPanel` and `useVexAuth` need:
 * on a public page, where no `VexAuthProvider` is mounted at all (the
 * server-resolved `{ user, organization }` that provider seeds only exists
 * inside `/admin`), and inside `/admin` itself, where `useVexAuth()` overlays
 * this live session on top of the server-resolved seed once it settles (a
 * same-tab or cross-tab sign-in/out after the admin route's own server
 * layout already rendered).
 */
export interface VexSessionState extends VexApiAuth {
  /**
   * Whether the underlying auth client's session is still resolving — e.g.
   * Better Auth's `authClient.useSession().isPending`, `true` on the very
   * first client render before the session store settles. While pending,
   * `user`/`organization` are not yet meaningful either way.
   */
  isPending: boolean;
}

/**
 * App-provided bridge from the host app's own auth client to
 * `useCanAccessAdminPanel` (public pages) and `useVexAuth` (every page,
 * including `/admin`, once the session settles).
 *
 * @see {@link VexSessionAdapterProvider}
 */
export interface VexSessionAdapter {
  /**
   * Reactive client session hook — called unconditionally by
   * `useCanAccessAdminPanel`, like `FrameworkComponents.useNavigate`/
   * `useIsRouteCovered`. Next.js + Better Auth: wrap `authClient.useSession()`,
   * mapping its `{ data, isPending }` to `{ user: data?.user ?? null,
   * organization: data?.activeOrganization, isPending }`.
   *
   * @returns The current caller plus whether the session is still resolving.
   */
  useSession: () => VexSessionState;
}

/**
 * Carries the app's client session hook from wherever
 * {@link VexSessionAdapterProvider} is mounted (the app root, so both the
 * public site and the admin tree see it) down to `useCanAccessAdminPanel`
 * and `useVexAuth`. The admin tree DOES need it, despite `VexAuthProvider`
 * already answering synchronously there: that answer is resolved once, by
 * the admin route's own Server Component layout, and never updates again on
 * its own — `useVexAuth()` reads this adapter too so an already-open admin
 * view notices a sign-in/out that happens after it mounted (same tab or a
 * different one) instead of staying stuck on the value seeded at navigation
 * time until a hard refresh.
 *
 * `undefined` default — an app that never wires this adapter keeps every
 * consumer's existing fail-closed/seed-only behavior (`canAccess: false` on
 * a public page, the static server-seeded value inside `/admin`) instead of
 * throwing, since not every project needs live cross-tab reactivity.
 */
export const VexSessionAdapterContext = globalSingleton("auth/VexSessionAdapterContext", () =>
  createContext<VexSessionAdapter | undefined>(undefined),
);

/**
 * Reads the session adapter mounted by {@link VexSessionAdapterProvider}, if
 * any.
 *
 * @returns The adapter, or `undefined` when no provider is mounted.
 */
export function useVexSessionAdapter(): VexSessionAdapter | undefined {
  return useContext(VexSessionAdapterContext);
}

/**
 * Mounts the client session adapter `useCanAccessAdminPanel` (public pages)
 * and `useVexAuth` (every page, admin included) read. Mount once, at the app
 * root, beside `VexConfigProvider` — the same root `VexConfigProvider`
 * already carries `access` to every route, public and admin alike (P-004);
 * this is the matching bridge for `user`.
 *
 * @example
 * ```tsx
 * // ~/components/providers/client.tsx ("use client")
 * import { VexSessionAdapterProvider, VexConfigProvider } from "@vexcms/react";
 * import { useSession } from "~/auth/client";
 * import config from "~/vex.config";
 *
 * function ClientProviders({ children }: { children: React.ReactNode }) {
 *   return (
 *     <VexSessionAdapterProvider
 *       value={{
 *         useSession: () => {
 *           const { data, isPending } = useSession();
 *           return { user: data?.user ?? null, isPending };
 *         },
 *       }}
 *     >
 *       <VexConfigProvider config={config}>{children}</VexConfigProvider>
 *     </VexSessionAdapterProvider>
 *   );
 * }
 * ```
 *
 * @param props.value - The session adapter to provide.
 * @param props.children - The subtree that should see it — the whole app, so
 *   every public-page header can gate on `useCanAccessAdminPanel`.
 * @returns The context provider wrapping `props.children`.
 */
export function VexSessionAdapterProvider(props: {
  value: VexSessionAdapter;
  children: ReactNode;
}) {
  return (
    <VexSessionAdapterContext.Provider value={props.value}>
      {props.children}
    </VexSessionAdapterContext.Provider>
  );
}
