"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { ConvexQueryClient } from "@convex-dev/react-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConvexReactClient } from "convex/react";
import { AuthTransitionProvider, useAuthTransition } from "@vexcms/react";

import { authClient } from "~/auth/client";
import { env } from "~/env.mjs";

/**
 * Whether this request's SSR HTML already told us a Better Auth session
 * exists, via the `<meta name="vex-session" content="1" />` tag a signed-in
 * server render emits. A synchronous DOM check, not a session fetch.
 *
 * SECURITY: the hint is a timing hint only, never an auth signal — it only
 * holds queries until the auth handshake (`expectAuth`), carries no token,
 * user or role, and can be forged. Never use it to show signed-in UI, gate
 * a route, or decide access: read the session for that.
 */
export function hasSessionHint() {
  if (typeof document === "undefined") {
    return false;
  }
  return document.querySelector('meta[name="vex-session"]') !== null;
}

// Releases an `expectAuth`-paused socket when Better Auth resolves to no
// session even though the SSR hint saw one — `setAuth` with a null-token
// fetcher still calls `resumeSocket()` unconditionally, so this unpauses
// without claiming a real identity. Fires at most once per client; a later
// real session calls `setAuth` again through the normal path.
function useResumeIfStaleSessionHint(convex: ConvexReactClient, startedPaused: boolean) {
  const { data: session, isPending } = authClient.useSession();
  const resumed = useRef(false);
  useEffect(() => {
    if (startedPaused && !resumed.current && !isPending && !session) {
      resumed.current = true;
      void convex.setAuth(
        () => Promise.resolve(null),
        () => undefined,
      );
    }
  }, [convex, isPending, session, startedPaused]);
}

// Sets the shared auth-transition marker whenever this browser's session
// identity changes, covering every sign-in/out path through one call site.
// `useLayoutEffect`, not render-phase: `beginTransition` updates an
// ancestor's state, which React only allows from an effect.
function useBeginAuthTransitionOnSessionChange() {
  const { beginTransition } = useAuthTransition();
  const { data: session } = authClient.useSession();
  const identity = session?.user?.id ?? null;
  const lastIdentityRef = useRef(identity);
  useLayoutEffect(() => {
    if (identity !== lastIdentityRef.current) {
      lastIdentityRef.current = identity;
      beginTransition(identity);
    }
  }, [identity, beginTransition]);
}

function makeClients() {
  // `expectAuth` pauses the socket until `setAuth()` is called, which never
  // happens for a genuinely anonymous visitor — so start unpaused unless
  // the SSR session hint says to wait (avoids a flash of anon-role query
  // results before `setAuth` re-subscribes with the real identity).
  const startedPaused = hasSessionHint();
  const convex = new ConvexReactClient(env.NEXT_PUBLIC_CONVEX_URL, {
    expectAuth: startedPaused,
  });
  const convexQueryClient = new ConvexQueryClient(convex);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        queryFn: convexQueryClient.queryFn(),
        queryKeyHashFn: convexQueryClient.hashFn(),
        // Deterministic: a thrown ConvexError re-fails identically.
        retry: false,
        // Convex queries ride the WebSocket, not `fetch`, so TanStack's
        // `onlineManager` must never gate them.
        networkMode: "always",
      },
    },
  });
  convexQueryClient.connect(queryClient);
  return { convex, queryClient, startedPaused };
}

let browserClients: ReturnType<typeof makeClients> | undefined;

/**
 * Wires Convex, TanStack Query, and Better Auth together for the app.
 *
 * Clients are module-level singletons connected synchronously so Convex
 * reactive subscriptions are established before any query is added to the
 * TanStack Query cache. See module-level comment above.
 *
 * @param props.children - The subtree that needs Convex and query access.
 */
export default function ConvexClientProvider({ children }: { children: ReactNode }) {
  const { convex, queryClient, startedPaused } = getClients();
  useResumeIfStaleSessionHint(convex, startedPaused);
  return (
    <AuthTransitionProvider>
      <ConvexBetterAuthProvider authClient={authClient} client={convex}>
        <QueryClientProvider client={queryClient}>
          <AuthTransitionSessionWatcher>{children}</AuthTransitionSessionWatcher>
        </QueryClientProvider>
      </ConvexBetterAuthProvider>
    </AuthTransitionProvider>
  );
}

// Needs an `AuthTransitionProvider` ancestor (established one level up).
function AuthTransitionSessionWatcher({ children }: { children: ReactNode }) {
  useBeginAuthTransitionOnSessionChange();
  return <>{children}</>;
}

function getClients() {
  if (typeof window === "undefined") {
    // Server: brand-new clients every request → no cross-request cache leak
    return makeClients();
  }
  // Browser: singleton → preserves Convex WebSocket reactivity
  browserClients ??= makeClients();
  return browserClients;
}
