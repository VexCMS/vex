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
 * server render emits. Used only to decide whether to hold queries until the
 * auth handshake — never a real auth signal, since the tag can be forged.
 */
export function hasSessionHint() {
  if (typeof document === "undefined") {
    return false;
  }
  return document.querySelector('meta[name="vex-session"]') !== null;
}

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
        retry: false,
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

function AuthTransitionSessionWatcher({ children }: { children: ReactNode }) {
  useBeginAuthTransitionOnSessionChange();
  return <>{children}</>;
}

function getClients() {
  if (typeof window === "undefined") {
    return makeClients();
  }
  browserClients ??= makeClients();
  return browserClients;
}
