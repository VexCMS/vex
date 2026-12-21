"use client";

import { disableLivePreview } from "@vexcms/next/livePreview/client";
import { buttonVariants, clearEditScrollStorage } from "@vexcms/react";
import { LoaderCircle, LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { signOut, useSession } from "~/auth/client";
import { cn } from "~/lib/utils";

import { Button } from "./ui/button";

/**
 * One header slot that is always occupied: a disabled "Sign in" while the
 * session resolves, "Sign in" for a visitor (including an anonymous demo
 * session, which counts as signed out), "Sign out" for a real account.
 * Always rendering something keeps the bar's right edge stable across loads.
 *
 * "Sign in" links to `/auth/sign-in`; a client navigation renders it in a
 * dialog via the `@auth` intercepting route. `router.refresh()` after
 * `signOut()` is required: `AuthServerProvider` resolves the user
 * server-side, so a client-only sign-out would leave the server tree
 * showing the old user.
 */
export function SessionButton({
  className,
  size = "sm",
}: {
  className?: string;
  /** `sm` in the bar; `default` in the mobile Sheet, which needs a 44px row. */
  size?: "default" | "sm";
}) {
  const { data: session, isPending: isSessionPending } = useSession();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  // The server has no session store; `useSyncExternalStore` reads the server
  // snapshot while hydrating so the first client render matches it exactly.
  const isHydrated = useSyncExternalStore(subscribeNever, () => true, () => false);

  const classes = cn(
    buttonVariants({ size, variant: "ghost" }),
    "gap-1.5 active:translate-y-px",
    className,
  );

  // While the session resolves, show the signed-out control disabled
  // rather than a spinner, so the right-aligned bar doesn't shift.
  if (!isHydrated || isSessionPending) {
    return (
      <button aria-busy className={classes} disabled type="button">
        <LogIn size={14} />
        Sign in
      </button>
    );
  }

  if (!session?.user || session.user.isAnonymous === true) {
    return (
      <Link className={classes} href="/auth/sign-in" title="Sign in to your account">
        <LogIn size={14} />
        Sign in
      </Link>
    );
  }

  return (
    <>
      <Link className={classes} href="/account" title="Manage your account">
        Account
      </Link>
      <Button
        aria-busy={isSigningOut}
        className={classes}
        disabled={isSigningOut}
        onClick={() => {
          setIsSigningOut(true);
          // Clears stale live-preview cookies from this or the pop-out tab.
          void disableLivePreview();
          // Clears persisted edit-view scroll offsets so a different
          // identity signing in on this tab doesn't inherit them.
          clearEditScrollStorage();
          signOut()
            .then(() => {
              router.refresh();
            })
            .catch(() => {
              // Stale client cache is worse than a redundant refresh.
              router.refresh();
            })
            .finally(() => {
              setIsSigningOut(false);
            });
        }}
        title="Sign out and return to browsing anonymously"
        type="button"
        variant="ghost"
      >
        {isSigningOut ? (
          <LoaderCircle className="animate-spin" size={14} />
        ) : (
          <LogOut size={14} />
        )}
        Sign out
      </Button>
    </>
  );
}

// Nothing to subscribe to; module-level so its identity is stable across
// renders.
function subscribeNever(): () => void {
  return () => undefined;
}
