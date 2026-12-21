"use client"

import { disableLivePreview } from "@vexcms/next/livePreview/client"
import { buttonVariants, clearEditScrollStorage, cn } from "@vexcms/react"
import { LoaderCircle, LogIn, LogOut } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useSyncExternalStore } from "react"

import { signOut, useSession } from "~/auth/client"

import { Button } from "./ui/button"

/**
 * One header slot that is always occupied: a disabled "Sign in" while the
 * session resolves, "Sign in" for a visitor, "Sign out" for a real account.
 */
export function SessionButton({
  className,
  size = "sm",
}: {
  className?: string
  /** `sm` in the bar; `default` in the mobile Sheet, which needs a 44px row. */
  size?: "default" | "sm"
}) {
  const { data: session, isPending: isSessionPending } = useSession()
  const router = useRouter()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const isHydrated = useSyncExternalStore(subscribeNever, () => true, () => false)

  const classes = cn(
    buttonVariants({ size, variant: "ghost" }),
    "gap-1.5 active:translate-y-px",
    className,
  )

  if (!isHydrated || isSessionPending) {
    return (
      <button aria-busy className={classes} disabled type="button">
        <LogIn size={14} />
        Sign in
      </button>
    )
  }

  if (!session?.user) {
    return (
      <Link className={classes} href="/auth/sign-in" title="Sign in to your account">
        <LogIn size={14} />
        Sign in
      </Link>
    )
  }

  return (
    <Button
      aria-busy={isSigningOut}
      className={classes}
      disabled={isSigningOut}
      onClick={() => {
        setIsSigningOut(true)
        void disableLivePreview()
        clearEditScrollStorage()
        signOut()
          .then(() => {
            router.refresh()
          })
          .catch(() => {
            router.refresh()
          })
          .finally(() => {
            setIsSigningOut(false)
          })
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
  )
}

function subscribeNever(): () => void {
  return () => undefined
}
