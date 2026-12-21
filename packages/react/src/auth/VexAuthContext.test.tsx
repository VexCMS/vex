import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { useVexAuth, VexAuthProvider } from "./VexAuthContext";
import { VexSessionAdapterProvider, type VexSessionState } from "./VexSessionAdapterContext";

function Probe() {
  const auth = useVexAuth();
  return <span data-testid="probe">{JSON.stringify(auth)}</span>;
}

describe("useVexAuth — no session adapter mounted", () => {
  it("returns the seeded VexAuthProvider value unchanged (today's server-only behaviour)", () => {
    render(
      <VexAuthProvider value={{ user: { _id: "u1", roles: "admin" } }}>
        <Probe />
      </VexAuthProvider>,
    );
    expect(screen.getByTestId("probe").textContent).toBe(JSON.stringify({ user: { _id: "u1", roles: "admin" } }));
  });

  it("returns the default signed-out value with no provider at all", () => {
    render(<Probe />);
    expect(screen.getByTestId("probe").textContent).toBe(JSON.stringify({ user: null }));
  });
});

/**
 * Regression coverage for the production bug: an admin edit view opened
 * signed out stayed readonly after a DIFFERENT tab signed in, until a hard
 * refresh. `VexAuthProvider`'s own seeded value never changes once mounted
 * (it is a Server Component's one-time resolution) — the fix is this
 * session adapter overlay, which a host app's reactive `authClient.useSession()`
 * (same-tab instantly, cross-tab via Better Auth's own `storage`-event
 * broadcast) drives without any polling.
 */
describe("useVexAuth — session adapter mounted alongside VexAuthProvider (inside /admin)", () => {
  function withSession(session: VexSessionState) {
    return function Wrapper({ children }: { children: ReactNode }) {
      return (
        <VexAuthProvider value={{ user: null }}>
          <VexSessionAdapterProvider value={{ useSession: () => session }}>{children}</VexSessionAdapterProvider>
        </VexAuthProvider>
      );
    };
  }

  it("keeps the seeded (signed-out) value while the live session is still pending", () => {
    render(<Probe />, { wrapper: withSession({ user: null, isPending: true }) });
    expect(screen.getByTestId("probe").textContent).toBe(JSON.stringify({ user: null }));
  });

  it("prefers the settled live session over the seeded value once it resolves", () => {
    render(<Probe />, {
      wrapper: withSession({ user: { _id: "u1", roles: "admin" }, isPending: false }),
    });
    expect(screen.getByTestId("probe").textContent).toBe(
      JSON.stringify({ user: { _id: "u1", roles: "admin" }, organization: undefined }),
    );
  });

  it("flips reactively mid-mount when the live session changes — no remount, no refresh", () => {
    // `Wrapper` reads `sessionBox.current` at render time, the same technique
    // `usePermission.test.tsx`'s own "re-render stability" test uses to drive
    // one mounted instance through two different auth values without
    // remounting it — exactly what a cross-tab sign-in does to an
    // already-open edit view.
    const sessionBox: { current: VexSessionState } = { current: { user: null, isPending: false } };
    function Wrapper({ children }: { children: ReactNode }) {
      return (
        <VexAuthProvider value={{ user: null }}>
          <VexSessionAdapterProvider value={{ useSession: () => sessionBox.current }}>
            {children}
          </VexSessionAdapterProvider>
        </VexAuthProvider>
      );
    }

    const { rerender } = render(<Probe />, { wrapper: Wrapper });
    expect(screen.getByTestId("probe").textContent).toBe(JSON.stringify({ user: null }));

    sessionBox.current = { user: { _id: "u1", roles: "admin" }, isPending: false };
    rerender(<Probe />);

    expect(screen.getByTestId("probe").textContent).toBe(
      JSON.stringify({ user: { _id: "u1", roles: "admin" }, organization: undefined }),
    );
  });

  it("falls back to the seeded organization when the adapter's own mapping omits it", () => {
    render(<Probe />, {
      wrapper: function Wrapper({ children }: { children: ReactNode }) {
        return (
          <VexAuthProvider value={{ user: null, organization: { _id: "org1" } }}>
            <VexSessionAdapterProvider
              value={{ useSession: () => ({ user: { _id: "u1" }, isPending: false }) }}
            >
              {children}
            </VexSessionAdapterProvider>
          </VexAuthProvider>
        );
      },
    });
    expect(screen.getByTestId("probe").textContent).toBe(
      JSON.stringify({ user: { _id: "u1" }, organization: { _id: "org1" } }),
    );
  });
});
