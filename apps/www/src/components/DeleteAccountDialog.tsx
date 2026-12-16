"use client"

import { disableLivePreview } from "@vexcms/next/livePreview/client"
import { clearEditScrollStorage } from "@vexcms/react"
import Link from "next/link"
import { useState } from "react"

import { authClient } from "~/auth/client"

import { Button } from "./ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog"
import { Input } from "./ui/input"
import { Label } from "./ui/label"

/**
 * Self-service account deletion, gated behind an explicit confirmation
 * (decision 15): a required "I understand" checkbox and, for an account
 * that has a password, the password itself. `authClient.deleteUser` checks
 * the password when one is sent; otherwise Better Auth requires a session
 * younger than `freshAge` and rejects with `SESSION_EXPIRED` ("Sign in
 * again, then delete").
 *
 * Success runs the same cleanup `SessionButton`'s sign-out runs
 * (`disableLivePreview`, `clearEditScrollStorage`) before a hard navigation
 * to `/` — `deleteUser` already destroyed the session server-side, so there
 * is nothing left to sign out of.
 */
export function DeleteAccountDialog({
  hasPassword,
  onOpenChange,
  open,
}: {
  hasPassword: boolean
  onOpenChange: (open: boolean) => void
  open: boolean
}) {
  const [confirmed, setConfirmed] = useState(false)
  const [password, setPassword] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<{ code?: string; message: string } | null>(null)

  const canDelete = confirmed && (!hasPassword || password.length > 0) && !isDeleting

  async function handleDelete() {
    setIsDeleting(true)
    setError(null)
    const { error: deleteError } = await authClient.deleteUser(hasPassword ? { password } : {})
    if (deleteError) {
      setError({ code: deleteError.code, message: deleteError.message ?? "Something went wrong." })
      setIsDeleting(false)
      return
    }
    void disableLivePreview()
    clearEditScrollStorage()
    window.location.assign("/")
  }

  return (
    <Dialog
      onOpenChange={(nextOpen) => {
        if (isDeleting) {
          return
        }
        if (!nextOpen) {
          setConfirmed(false)
          setPassword("")
          setError(null)
        }
        onOpenChange(nextOpen)
      }}
      open={open}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>This is IRREVERSIBLE and cannot be undone.</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Your account, its sign-in methods and sessions are deleted. A founding purchase stays on
          record for tax and accounting, no longer tied to an account, and its README listing
          stays until you remove it first or email business@vexcms.dev.
        </p>
        <div className="flex flex-col gap-3">
          <label className="flex items-start gap-2 text-sm">
            <input
              checked={confirmed}
              className="mt-0.5 size-4 rounded-sm border border-input accent-destructive"
              onChange={(event) => setConfirmed(event.target.checked)}
              type="checkbox"
            />
            I understand this can&apos;t be undone
          </label>
          {hasPassword ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="delete-account-password">Password</Label>
              <Input
                id="delete-account-password"
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                value={password}
              />
            </div>
          ) : null}
          {error ? (
            error.code === "SESSION_EXPIRED" ? (
              <p className="text-sm text-destructive">
                <Link className="underline underline-offset-3" href="/auth/sign-in?redirectTo=/account">
                  Sign in again, then delete
                </Link>
              </p>
            ) : (
              <p className="text-sm text-destructive">{error.message}</p>
            )
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button
            aria-busy={isDeleting}
            disabled={!canDelete}
            onClick={handleDelete}
            type="button"
            variant="destructive"
          >
            Delete account permanently
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
