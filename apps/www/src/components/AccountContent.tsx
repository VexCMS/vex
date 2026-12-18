"use client"

import type { Preloaded } from "convex/react"

import type { api } from "@convex/_generated/api"

import { FOUNDING_MEMBER_STATUSES, type FoundingMemberStatus } from "@vexcms/paddle/collections"
import { usePreloadedQuery } from "convex/react"
import Link from "next/link"
import { useState } from "react"

import { DeleteAccountDialog } from "./DeleteAccountDialog"
import { Button } from "./ui/button"

const MEMBERSHIP_LABELS: Record<FoundingMemberStatus, string> = {
  [FOUNDING_MEMBER_STATUSES.active]: "Active",
  [FOUNDING_MEMBER_STATUSES.disputed]: "Under review",
  [FOUNDING_MEMBER_STATUSES.overCap]: "None",
  [FOUNDING_MEMBER_STATUSES.refunded]: "None",
}

const ACCOUNT_FRAME_CLASS = "mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16"

const ACCOUNT_ROW_LABELS = ["Name", "Email", "Sign-in", "Founding membership"] as const

/**
 * `/account` while its data loads (`loading.tsx`, or a client session change
 * that leaves `api.account.me` empty): the same frame, heading, row labels and
 * button slot as {@link AccountContent}, with pulsing placeholders where the
 * values go, so the settled page replaces it without moving anything.
 */
export function AccountSkeleton() {
  return (
    <div aria-busy className={ACCOUNT_FRAME_CLASS}>
      <h1 className="text-2xl font-semibold">Account</h1>
      <dl className="mt-8 flex flex-col gap-4 text-sm">
        {ACCOUNT_ROW_LABELS.map((label) => (
          <div className="flex justify-between gap-4" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="h-5 w-40 animate-pulse rounded-sm bg-muted motion-reduce:animate-none" />
          </div>
        ))}
      </dl>
      <div className="mt-10 flex flex-col gap-2 border-t pt-6">
        <div className="h-9 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  )
}

/**
 * `/account`'s signed-in content: name, email, sign-in methods, founding
 * membership status, and self-service deletion.
 *
 * Reads `api.account.me` via `usePreloadedQuery`, so the page's server
 * render already carries the data and nothing shifts on first paint
 * (`page.tsx`'s `preloadAuthQuery`); a client navigation shows
 * {@link AccountSkeleton} from `loading.tsx` first. `account` can briefly be
 * `null` after a client-side session change the server render predates
 * (deletion, sign out); `page.tsx`'s own guard keeps a signed-out caller off
 * this route, so this component shows the skeleton rather than a misleading
 * empty summary.
 */
export function AccountContent({ preloaded }: { preloaded: Preloaded<typeof api.account.me> }) {
  const account = usePreloadedQuery(preloaded)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (!account) {
    return <AccountSkeleton />
  }

  const signInMethods = [
    account.hasGithub ? (account.githubUsername ? `GitHub @${account.githubUsername}` : "GitHub") : null,
    account.hasPassword ? "Password" : null,
  ].filter((method): method is string => method !== null)

  return (
    <div className={ACCOUNT_FRAME_CLASS}>
      <h1 className="text-2xl font-semibold">Account</h1>
      <dl className="mt-8 flex flex-col gap-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Name</dt>
          <dd>{account.name}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Email</dt>
          <dd>{account.email}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Sign-in</dt>
          <dd>{signInMethods.length > 0 ? signInMethods.join(" and ") : "—"}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Founding membership</dt>
          <dd>
            <Link className="text-primary underline underline-offset-4" href="/founding" title="Manage your founding membership">
              {account.membershipStatus ? MEMBERSHIP_LABELS[account.membershipStatus] : "None"}
            </Link>
          </dd>
        </div>
      </dl>
      <div className="mt-10 flex flex-col gap-2 border-t pt-6">
        <Button onClick={() => setIsDeleteOpen(true)} type="button" variant="destructive">
          Delete account
        </Button>
      </div>
      <DeleteAccountDialog hasPassword={account.hasPassword} onOpenChange={setIsDeleteOpen} open={isDeleteOpen} />
    </div>
  )
}
