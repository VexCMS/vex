---
status: in-progress
spec_id: 2026-12-10-founding-sign-in
touches:
  - .agent/docs/specs/2026-12-10-founding-sign-in/**
  - .agent/docs/specs/2026-12-01-paddle-founding-checkout/go-live.md
  - .agent/docs/product/launch-coordination.md
  - .agent/docs/product/launch-cross-spec-decisions.md
  - .agent/docs/product/backlog.md
  - .agent/docs/product/v0.1.0-final-sprint.md
  - .agent/docs/product/tech-stack.md
  - .agent/env.manifest.md
  - packages/paddle/src/collections/**
  - apps/www/src/vex.config.ts
  - apps/www/src/vex.types.ts
  - apps/www/src/auth/access.ts
  - apps/www/src/auth/AuthViewProvider.tsx
  - apps/www/src/vexcms/collections/users.ts
  - apps/www/src/vexcms/blocks/FoundingCheckout/**
  - apps/www/src/app/(frontend)/(site)/account/**
  - apps/www/src/components/AccountContent.tsx
  - apps/www/src/components/AccountContent.test.tsx
  - apps/www/src/components/DeleteAccountDialog.tsx
  - apps/www/src/components/SessionButton.tsx
  - apps/www/convex/schema.ts
  - apps/www/convex/vex.schema.ts
  - apps/www/convex/_generated/api.d.ts
  - apps/www/convex/auth/schema.ts
  - apps/www/convex/auth/options.ts
  - apps/www/convex/auth/index.ts
  - apps/www/convex/auth/anonymousUsers.ts
  - apps/www/convex/auth/anonymousUsers.test.ts
  - apps/www/convex/auth/userAccess.test.ts
  - apps/www/convex/account.ts
  - apps/www/convex/founding/**
  - apps/www/convex/seed.ts
prompt_version: 1
---

# 2026-12-10-founding-sign-in — Spec

## Overview

SIGNIN (`v0.1.0-final-sprint.md` § 8) makes buying founding membership on vexcms.dev require a real
www account and links every purchase to that account. GitHub OAuth joins email/password; a GitHub
sign-in supplies the verified username P6's perks run on. The signed-in session replaces PAY's
transaction-ID credential: members manage their username and README listing from a panel on
`/founding`, and `/account` offers self-service deletion. Nothing a signed-in `user` can see or do
changes, except reading their own user record. Discord gets no new data (N2); the Founding Member
role stays unbuilt, with Linked Roles recorded as its path.

## Verified facts (2026-12-10)

- **Sign-up is open on www**, email/password only: `convex/auth/options.ts` has
  `emailAndPassword.enabled` and no `disableSignUp`, there are no `socialProviders`, and
  `AuthViewProvider` passes `credentials` only. No mailer exists, so there's no email
  verification and no working password reset. Anonymous sign-in is reachable only through
  `POST /api/auth/sign-in/anonymous`; `AdminDemoButton` no longer mints a session.
- **Roles.** `hasPermission` (`packages/core/src/access/hasPermission.ts`,
  `resolveRolePermissions`) gives a caller with no roles `anonRole` (`user`). The anonymous
  plugin's users are stamped `roles: ["user"]` by `anonRoleDatabaseHook`, and a real sign-up gets
  the `roles` default `["user"]`. `isAnonymous` is never read by the access system, so "a guest
  can't buy" is enforced by SIGNIN's own checks. Per-row field maps are supported:
  `db/documents.ts` resolves `resolveFieldPermissions` with `data: doc` for every row.
- **Payment links.** `/founding?_ptxn=…` opens the overlay on mount with no session check.
  Paddle.js can't attach `customData` to an existing transaction.
- **Purge.** `purgeExpired` deletes only `isAnonymous: true` users older than 24 h.
- **Better Auth 1.7.18.** Implicit account linking requires `requireLocalEmailVerified`
  (default `true`). An unverified email/password account is therefore never auto-linked to a
  GitHub sign-in with the same email: no pre-account-takeover, but the GitHub sign-in fails with
  `account not linked`. `deleteUser` needs `user.deleteUser.enabled`. It checks the password
  when one is sent; otherwise the session must be younger than `freshAge` (1 day, else
  `SESSION_EXPIRED`). It calls `beforeDelete(user, request)` before deleting the user and their
  sessions. The adapter writes run as raw internal mutations, so no vex trigger fires.
- **Collection hooks** (`afterDelete`) run through `vexMutation` triggers. That covers an admin
  delete in the www admin, but not a Better Auth delete.
- **`/founding`** is the ISR `[slug]` route (`revalidate = 3600`), so the block can't SSR the
  session. Site routes mount `ConvexBetterAuthProvider` without `expectAuth`, so
  `useConvexAuth().isLoading` is the auth-settled signal.
- **Dev data.** Dev held 13 sandbox `foundingMembers` rows. The developer confirmed none are real
  purchases; they are deleted in Step 1.

## Design Decisions

1. **Sign-in methods: GitHub OAuth beside email/password (interview Q1).** Better Auth's built-in
   `github` provider runs in Convex. It's enabled only when `GITHUB_CLIENT_ID` and
   `GITHUB_CLIENT_SECRET` are set, so CI and an unconfigured deployment still build. Callback:
   `<SITE_URL>/api/auth/callback/github` through the existing Next proxy. Two OAuth apps (dev
   `http://localhost:3030`, prod `https://vexcms.dev`) → human queue. Preview deployments can't
   use GitHub sign-in; email/password still works there. Why: GitHub proves the username P6's
   perks hang on, and email/password stays for the admin and buyers without GitHub.
2. **`user.githubUsername`, written only by a GitHub sign-in.** It's a Better Auth
   `additionalFields` entry (`type: "string"`, `required: false`) **without** `input: false`:
   Better Auth drops `input: false` fields from what `mapProfileToUser` returns
   (`parseAdditionalUserInputFromProviderProfile`), so the flag kept the login from ever being
   stored (the developer saw "GitHub @null" on `/account`). Instead `convex/auth/userHooks.ts`
   (`userDatabaseHooks`, chained after `anonRoleDatabaseHook`) strips `githubUsername` from every
   user create/update except the GitHub OAuth callback (`ctx.path === "/callback/:id"`,
   `ctx.params.id === "github"`), which covers `/sign-up/email`, `/update-user`, the admin
   plugin and any later endpoint. The provider's `mapProfileToUser` sets it from
   `profile.login`, and `overrideUserInfoOnSignIn: true` refreshes it (plus name and image) on
   every GitHub sign-in. A password user's value stays `undefined`. Why: the username comes from
   the account and is read-only on `/founding` (Q6); the hook keeps AP-027's guarantee at the
   one choke point every user write passes (developer, fix 1).
3. **OAuth tokens encrypted at rest** (`account.encryptOAuthTokens: true`). Nothing uses the
   token after sign-in. Why: the token is the most sensitive field the new path stores.
4. **One link field, two link sources.** `foundingMembers.userId` (text, `by_userId`) holds the
   buyer's www user `_id`.
   - The page sends it as `customData.userId`.
   - A payment-link checkout records it in a `foundingClaims` row first (decision 8).
   - On `transaction.completed` the webhook takes `customData.userId`, else the claim's, and links
     the row only when `resolveBuyer` returns a user: the ID normalizes to `user`, the row exists,
     and `isAnonymous !== true`. It links whatever status the reducer sets (`active` or
     `overCap`) and never relinks an already-linked row.
   - The field is `text`, not `relationship`, because the package can't name the host app's user
     slug.

   Why: the user ID is client-supplied, so a forged one can at most gift a membership to another
   real account; an anonymous or unknown ID leaves the purchase unlinked (support fixes it with
   `linkUser`).
5. **GitHub username source.** When the linked user has `githubUsername`, the webhook stores
   that value on the member. Otherwise it stores the re-validated `customData.githubUsername`
   (PAY decision 12). In `saveDetails` a GitHub account's username always wins and any argument
   is ignored; for a password account an omitted `githubUsername` leaves the stored one alone,
   and an explicitly empty one clears it (developer amendment 1a). Why: a verified handle beats
   a typed one (Q6), and a typed one must be correctable.
6. **The session replaces the transaction-ID credential (Q2).**
   - `listing.status` (keyed by `transactionId`) is deleted.
   - `founding.membership.mine` (session-keyed) replaces it.
   - `listing.saveDetails` drops its `transactionId` arg and acts on the caller's
     seat-holding membership.
   - A new `listing.removeListing` is the self-service opt-out.
   - `listing.removeByEmail` stays for emailed opt-outs, as /privacy promises.

   Why: the transaction ID was a bearer secret; the session is the real identity.
7. **One membership per account.** A user who holds a seat (`active` or `disputed`) sees the
   member panel, never the buy button, and `claimTransaction` rejects them. A purchase that still
   gets through (two tabs) is linked like any other and left to the developer (edge cases). Why:
   a page-level gate covers every normal path without a new reducer state or NOTIFY type (P1).
8. **Payment links: sign in, claim, then pay (Q3).** With `_ptxn` in the URL, the block waits for
   auth to settle.
   - Signed out or guest: it hard-navigates to `/auth/sign-in?redirectTo=<"/founding?_ptxn=…" encoded>`
     (the full-page guard mode; `redirectTo` survives the sign-up link because better-auth-ui
     copies `window.location.search`).
   - Signed in: it calls `founding.checkout.claimTransaction({ transactionId })`, then opens the
     overlay.
   - The claim is rejected when the caller is anonymous, already holds a seat, the transaction
     already has a member row, another user claimed it (same user: no-op), or the caller already
     has `FOUNDING_CLAIMS_PER_USER_MAX` (5) unconsumed claims (claims whose transaction has no
     member row; developer amendment 2b, "Too many open checkouts. Finish or contact
     support@vexcms.dev.").

   Why: Paddle.js can't add `customData` to an existing transaction, and an email match is unsafe
   while password emails are unverified.
9. **Access (amended by the developer, 2026-12-15).** `user` reads its own `user` row without
   the ban and role fields (`banned`, `banExpires`, `banReason`, `role`, `roles`), and is denied
   every other user row, signed-out callers included, so no one sees who else has an account;
   relationship cells pointing at a user show the access-denied placeholder for this role. The
   original decision gave everyone every user's `name`. Nothing else changes for `user`.
   `foundingClaims` is admin `read`/`readViews` only, like the other founding collections (PAY
   decision 13). A field map naming an auth-adapter field no longer warns "not declared": core's
   `defineConfig` now hands `access` the auth-merged collections.
10. **Deletion (Q5, Q9).**
    - **Self-service.** `/account` → `DeleteAccountDialog` → `authClient.deleteUser`.
      `beforeDelete` (wired in `createAuth`, which has the action `ctx`) runs
      `internal.founding.members.unlinkUser`.
    - **Admin.** A user deleted in the www admin hits the `users` collection's `afterDelete` hook,
      which schedules the same mutation.
    - **What `unlinkUser` does.** It clears `userId` on every member row of that user and deletes
      their claims. Purchase records stay (tax retention, /privacy § retention), and listings
      stay (separate consent, withdrawn by email or by `removeListing` before deleting).

    Why: the developer's choice. Both delete paths unlink, and nothing ties a purchase to a
    deleted account.
11. **Purge guard.** `purgeExpired` skips a candidate that owns any `foundingMembers` row
    (`by_userId`, `limit: 1`). Together with decision 4 (the webhook never links an anonymous
    user), a buyer can never be purged. Why: two independent guards; the skip costs one indexed
    read per candidate.
12. **Block states share one grid cell (layout stability, PAY decision 17).**

    | `mine` / auth | Left-column cell |
    | --- | --- |
    | auth loading or `mine === undefined` | the form, fields disabled, button `aria-busy` with `buttonLabel` |
    | `signedOut` / `guest` | the form, fields disabled, button `signInButtonLabel` → `/auth/sign-in?redirectTo=%2Ffounding&modal=1`, `note` replaced by `signInNote` |
    | `user`, no seat | today's form; GitHub field `readOnly` with the account's username + `githubFromAccountHint` when present; checkout `customData` gains `userId` |
    | `user`, seat held | `FoundingMemberPanel` over the invisible, `inert` form |
    | sold out / unavailable, no seat | today's notice over the invisible form |

    The panel reuses `FoundingDetailsFields` and has the same rows as the form (status line in
    the note's slot, Save in the button's slot), so the cell keeps its height. Remove sits beside
    Save in that same row, and the status line reserves its height (`min-h`). Why: same pattern
    as the sold-out notice, measured at 390 and 1280 px in Step 10.
13. **Success panel on the session.** `FoundingSuccess` reads `membership.mine` and stays
    `pending` until `mine.member?.transactionId` equals the completed transaction. After that
    the states are unchanged (`eligible`/`listed`/`overCap`/`ineligible`, derived from the member
    row). Its details form calls the session-keyed `saveDetails`.
14. **`/account` is an app route, not a seeded page.** It lives at
    `src/app/(frontend)/(site)/account/page.tsx` (site chrome) and is `force-dynamic`. A
    sessionless or anonymous caller is redirected to `/auth/sign-in?redirectTo=/account`.
    `preloadAuthQuery(api.account.me)` SSRs the content, so nothing shifts on first paint. Its
    strings live in the component, like the auth pages'. Deviation from P-018 for developer
    review: it's account UI, not marketing design, and the templates don't ship it.
15. **Delete confirmation (Q5).**
    - Dialog title "Delete your account?". Body: "This is IRREVERSIBLE and cannot be undone."
      plus what is deleted and what stays.
    - A required "I understand this can't be undone" checkbox, and a password field when the
      account has one.
    - The destructive button "Delete account permanently".
    - `SESSION_EXPIRED` shows "Sign in again, then delete" with a link to
      `/auth/sign-in?redirectTo=/account`.
    - Success runs the `signOut` cleanup (`disableLivePreview`, `clearEditScrollStorage`), then
      `window.location.assign("/")`.
16. **Header.** `SessionButton`'s signed-in state renders an "Account" link (`/account`) before
    "Sign out". The bar is right-aligned, so only the slot grows leftward (the reason already
    stated in `SessionButton`'s JSDoc).
17. **Legal (Q7).** The agent writes the copy now and marks new clauses `// LAWYER REVIEW:`,
    bumps `POLICIES_LAST_UPDATED`, and queues a developer read. The exact text is in Step 8.
18. **Discord role path (Q8): Linked Roles, unbuilt.** The member connects from Discord. Discord
    opens our verification URL, the member signs in to www, and a later route reads
    `foundingMembers.userId` and pushes `is_founding_member` through
    `PUT /users/@me/applications/{app}/role-connection`. No bot token. SIGNIN only guarantees the
    join key; building it means a Discord OAuth app, a stored Discord user ID (personal data →
    /privacy names Discord) and a route. Recorded in `backlog.md` and N6.
19. **Spec code.** As in PAY decision 18: this spec gives contracts, signatures and the tests'
    expected behaviour; the code is the source of truth, and sync-spec aligns the spec after.
    Deviation from `code-rules.md`'s full-code rule, for developer review.
20. **Mirrored systems.**
    - `membership.mine` and `account.me` → `convex/auth/api.ts` `getUserOrg` (identity → user via
      the bound API, `access: { bypass: true }`).
    - `claimTransaction` / `removeListing` → `listing.saveDetails` (`vexMutation`, `ConvexError`
      strings shown inline).
    - `foundingClaims` → `foundingListings`.
    - The member panel → the sold-out notice's grid-cell overlay.
    - `/account` guard → `/admin`'s `redirect("/auth/sign-in?redirectTo=…")`.
    - The delete cleanup → `SessionButton`'s sign-out.
21. **Built beyond the spec (synced 2026-12-15).** Each came from a developer request or a
    review-loop finding during implementation:
    - **Avatar host.** `next.config.ts` `images.remotePatterns` allows
      `https://avatars.githubusercontent.com/u/**`: a GitHub sign-in's `user.image` is rendered
      by the admin's `next/image` and crashed it otherwise. The image is optimized through
      same-origin `/_next/image`, so the CSP `img-src` is unchanged.
    - **Full-height site layout.** `(site)/layout.tsx` wraps the header, `main` and footer in a
      `flex min-h-svh flex-col` column with `main` as `flex flex-1 flex-col`, so the footer sits
      at the bottom of short pages; `/account` centers its content in that space.
    - **`/account` loading state.** `account/loading.tsx` and the `null` case render
      `AccountSkeleton`, which shares the frame, heading, row labels and button slot with
      `AccountContent`, so the settled page replaces it without movement (footer top measured
      equal in both states).
    - **Membership link.** The status text ("None", "Active", "Under review") is itself the
      `/founding` link on every status, styled `text-primary underline underline-offset-4` with
      `title="Manage your founding membership"`: non-members buy there, members manage their
      username and listing there.
    - **Dialog inert.** `components/ui/dialog.tsx` set `#main` inert whenever `DialogContent`
      rendered, even closed, which made `/account` (whose delete dialog is always rendered)
      permanently unclickable. The effect now lives in an `InertMain` child of the popup, which
      Base UI mounts only while open. Mirrored to `apps/test` and the `base-nextjs` template.
    - **`foundingClaims`** carries `timestamps: false`, like the other founding collections.
    - **`membership.mine`** returns `guest` for a session whose user row no longer exists as well
      as for an anonymous one; both route to the sign-in gate.

## Edge cases

- Signed out or guest clicks Buy: sign-in dialog; after sign-in or sign-up, a hard navigation
  back to `/founding`. Typed details are not kept (the fields are disabled while signed out).
- GitHub sign-in with an email already used by an unverified password account: Better Auth's
  `account not linked` error on the auth page. Linking GitHub to a password account is out of
  scope (backlog).
- Forged `customData.userId`: an unknown or anonymous ID → unlinked; another real user's ID →
  gifted, linked to that user.
- A webhook arriving after the buyer deleted their account: `resolveBuyer` finds no user → unlinked.
- Two tabs, two purchases by one user: both linked; the panel shows the seat-holding row; the
  developer refunds the extra one (manual-checklist row).
- Payment link for a transaction another user already claimed: an inline error from the claim,
  and no overlay.
- Payment link when the caller is already a member: the panel shows, and no overlay opens.
- A member refunded or `overCap`: no seat → the buy form again (a new purchase is allowed).
- A disputed member: the panel shows `memberDisputedLabel`; Save and Remove are disabled
  (`saveDetails` requires `active`).
- A GitHub user renames on GitHub: the next GitHub sign-in refreshes `user.githubUsername`; the
  member row keeps the purchase-time value until the member presses Save.
- An anonymous user who owns a member row (impossible through the webhook): skipped by the purge.
- Account deletion with a stale GitHub session: `SESSION_EXPIRED` → sign in again.
- An admin deletes a member's user row: `afterDelete` → `unlinkUser` (scheduled).
- `unlinkUser` for a user with no rows: a no-op returning 0.

## Out of Scope

- Magic link, email OTP, any mailer, email verification, password reset.
- Linking GitHub to an existing password account, and changing email or password from `/account`.
- The Founding Member Discord role, Linked Roles, Discord OAuth (backlog).
- Auto-refunding a duplicate purchase by the same account.
- Porting to `apps/test` or the `create-vexcms` templates (www-only business feature, like PAY).
- Anything on the Paddle live account; Paddle API permission changes.
- Changing what NOTIFY posts beyond the listing `removed` headline (no personal data, N2).
- The lawyer review itself.

## Implementation

### Step 1 — Board, env names, dev sandbox data [agent]

- [ ] Board (re-read first, rule 1): add `| SIGNIN | .agent/docs/specs/2026-12-10-founding-sign-in/ | SIGNIN-* |`,
      a `### SIGNIN — founding sign-in` table with rows SIGNIN-0 (interview + spec, `done`) through
      SIGNIN-11 (one per step), `Waits for` on SIGNIN-10's GitHub rows = SIGNIN-H1.
- [ ] § Human queue: `- [ ] SIGNIN-H1 (<date>): create two GitHub OAuth apps (Homepage + callback:
      http://localhost:3030 / http://localhost:3030/api/auth/callback/github; https://vexcms.dev /
      https://vexcms.dev/api/auth/callback/github); set GITHUB_CLIENT_ID + GITHUB_CLIENT_SECRET on
      dev (strong-anteater-637) and prod (--prod) Convex → unblocks SIGNIN-10 GitHub rows`.
- [ ] `.agent/env.manifest.md`: the two names, Convex, dev + prod, "optional: unset hides nothing, GitHub sign-in errors".
- [ ] Dev data: for each of `foundingMembers`, `foundingListings`, `paddleEvents`:
      `pnpm --filter www exec convex import --table <t> --replace --yes /tmp/empty.jsonl` (the LEGAL-3 method).

Verify: `pnpm --filter www exec convex data foundingMembers` prints no rows.

### Step 2 — Package: user link, claims, checkout data [agent]

#### packages/paddle/src/collections/constants.ts

Adds `TABLE_SLUG_FOUNDING_CLAIMS = "foundingClaims" as const` (JSDoc: "Payment-link checkouts a
signed-in buyer claimed before paying: transaction → host-app user.") and
`FOUNDING_USER_ID_MAX_LENGTH = 64` ("Longest user ID the checkout carries; Convex IDs are 32.").

#### packages/paddle/src/collections/index.ts

Two edits; everything not named is unchanged.

**1 — `foundingMembers.userId`**, after `githubUsername`:

```ts
userId: text({
  label: "User ID",
  index: "by_userId",
}),
```

Plus a `{ field: "userId", width: 260 }` column after `githubUsername`. The JSDoc gains: "`userId`
is the buyer's account in the host app, set by the webhook from the checkout or a claim, cleared
when that account is deleted."

**2 — `foundingClaims`**, after `foundingListings`: `defineCollection({ slug: TABLE_SLUG_FOUNDING_CLAIMS,
interfaceName: "FoundingClaim", disableCreate: true, labels: { singular: "Founding Claim", plural:
"Founding Claims" }, admin: { useAsTitle: "transactionId", icon: "Link", view: { sort: { field:
"_creationTime", order: "desc" }, columns: [transactionId 260, userId 260], bulkActions: { delete:
false } } }, fields: { transactionId: text({ label: "Transaction ID", required: true, index:
"by_transactionId" }), userId: text({ label: "User ID", required: true, index: "by_userId" }) } })`.

#### packages/paddle/src/collections/foundingCheckoutData.ts

- `FOUNDING_CHECKOUT_DATA_KEYS` gains `userId: "userId"`.
- `FoundingCheckoutData` gains `userId: string | null`.
- `buildFoundingCheckoutData` takes `userId: string | null` and includes it when
  `1 ≤ trimmed length ≤ FOUNDING_USER_ID_MAX_LENGTH`.
- `readFoundingCheckoutData` returns it under the same rule, else `null`.

#### packages/paddle/src/collections/foundingCheckoutData.test.ts

New cases (existing ones gain `userId: null` / `"userId"` where the builder is called):

```ts
it("carries the user ID through build and read", () => {
  const data = buildFoundingCheckoutData({ githubUsername: "", listingConsent: false, listingName: "", userId: "k57abc" });
  expect(data).toEqual({ userId: "k57abc" });
  expect(readFoundingCheckoutData(data)).toEqual({ githubUsername: null, listingName: null, userId: "k57abc" });
});

it("drops an empty or oversize user ID", () => {
  expect(buildFoundingCheckoutData({ githubUsername: "", listingConsent: false, listingName: "", userId: " " })).toEqual({});
  expect(readFoundingCheckoutData({ userId: "x".repeat(65) }).userId).toBeNull();
});
```

Verify: `pnpm --filter @vexcms/paddle test typecheck build`.

### Step 3 — www wiring + generated schema [agent]

- `src/vex.config.ts`: `foundingClaims` beside `foundingListings`.
- `src/auth/access.ts`: `foundingClaims` in `resources`; admin `{ "*": false, read: true, readViews: true }`.
- `convex/schema.ts`: import `foundingClaims` from `./vex.schema` like the other three.
- Regenerate `convex/vex.schema.ts` + `src/vex.types.ts` (the running `vex dev`, or `vex generate`).
- `convex/founding/access.test.ts`: add `foundingClaims` to the slug list its three cases loop
  over (anonymous denied, `user` denied, admin reads).

Verify: `pnpm --filter www typecheck`; `pnpm --filter www exec vitest run convex/founding/access.test.ts`.

### Step 4 — Auth: GitHub, own-record read, deletion, purge guard [agent]

#### apps/www/convex/auth/schema.ts

`user.additionalFields.githubUsername: { type: "string", required: false }`, with no
`input: false` (decision 2).

#### apps/www/convex/auth/userHooks.ts (new)

`userDatabaseHooks` (`databaseHooks.user`): `create.before` runs `anonRoleDatabaseHook`'s stamp,
then both `create.before` and `update.before` drop `githubUsername` unless the write comes from
the GitHub OAuth callback (`isGithubCallback`: `ctx.path === "/callback/:id"` and
`ctx.params.id === "github"`). `options.ts` wires it as `databaseHooks.user`.
`userHooks.test.ts`: GitHub sign-up and re-sign-in keep it; `/sign-up/email`, `/update-user`,
another provider's callback and a write outside an endpoint drop it; anonymous users still get
the `user` role.

#### apps/www/convex/auth/options.ts

Three edits; everything not named is unchanged.

1. A module-level `githubProvider()` returns `undefined` unless both env vars are set, else
   `{ github: { clientId, clientSecret, mapProfileToUser: (profile) => ({ githubUsername: profile.login }), overrideUserInfoOnSignIn: true } }`.
   `authOptions.socialProviders = githubProvider()`.
2. `account: { encryptOAuthTokens: true }`.
3. `user: { ...schemaOptions.user, deleteUser: { enabled: true } }`.

#### apps/www/convex/auth/index.ts

`createAuth` spreads `authOptions`, then overrides `user` with `deleteUser.beforeDelete: async (user) => {
await ctx.runMutation(internal.founding.members.unlinkUser, { userId: user.id }) }`. The adapter
returns the Convex `_id` as Better Auth's `id`; `members.test.ts` pins that by deleting through
`unlinkUser` with the ID `insertTestUser` returns.

#### apps/www/src/auth/AuthViewProvider.tsx

`social={{ providers: ["github"] }}` on `AuthUIProvider`; the JSDoc names GitHub.

#### apps/www/src/auth/access.ts

Replaces the `user` resource entry of `[USER_ROLES.user]` and its comment, as amended by the
developer (decision 9):

```ts
user: {
  "*": false,
  read: ({ data, user }) =>
    data._id === user?._id
      ? { "*": true, banned: false, banExpires: false, banReason: false, role: false, roles: false }
      : false,
},
```

#### apps/www/src/vexcms/collections/users.ts

`hooks: { afterDelete: async ({ ctx, id }) => { await ctx.scheduler.runAfter(0, internal.founding.members.unlinkUser, { userId: id }) } }`.
It imports `internal` from `@convex/_generated/api` (`anyApi`, client-safe). If the hook `ctx`
type has no `scheduler`, stop and report (P-023).

#### apps/www/convex/founding/members.ts (new)

```ts
/** Every founding member row linked to one user (`by_userId`). */
export async function findMembersForUser(props: { ctx: QueryCtx; userId: string }): Promise<FoundingMember[]>

/** The caller's member row that holds a seat (`active` or `disputed`), else the most recent by `lastEventAt`, else `null`. */
export function pickMembership(props: { members: FoundingMember[] }): FoundingMember | null

/**
 * The www user a purchase may be linked to: `userId` normalizes to `user`, the row exists, and it
 * isn't anonymous. Returns their `_id` and `githubUsername`, or `null`.
 */
export async function resolveBuyer(props: { ctx: QueryCtx; userId: string | null }): Promise<{ githubUsername: string | null; userId: Id<"user"> } | null>

/** Clears `userId` on every member row of a deleted user and deletes their claims. Returns rows unlinked. */
export const unlinkUser = vexInternalMutation({ args: { userId: v.string() }, returns: v.number(), handler })

/**
 * Support tool: links one transaction's member row to a user (`resolveBuyer` must accept them).
 * `pnpm --filter www exec convex run founding/members:linkUser '{"transactionId":"txn_…","userId":"…"}'`
 * @throws ConvexError when the member row is missing, already linked, or the user can't buy.
 */
export const linkUser = vexInternalMutation({ args: { transactionId: v.string(), userId: v.string() }, returns: v.null(), handler })
```

`unlinkUser` writes `userId: undefined` through `update` (PAY-16: `undefined` unsets).

#### apps/www/convex/auth/anonymousUsers.ts

In the candidate loop, before the session lookup:
`const [owned] = await find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx, limit: 1, withIndex: { name: "by_userId", range: (q) => q.eq("userId", candidate._id) } })`;
`if (owned) continue`. `deleted` counts actual deletions. The JSDoc gains the guarantee: "never
deletes a user who owns a founding purchase".

Tests:

- `convex/auth/anonymousUsers.test.ts`: an anonymous user created 25 h ago who owns a
  `foundingMembers` row (`userId` = their ID) survives with `{ deleted: 0 }`. An anonymous user
  without one, also 25 h old, is deleted in the same run → `{ deleted: 1 }`.
- `convex/auth/userAccess.test.ts` (new, harness of `readOnlyAccess.test.ts`): two users A and B
  via `insertTestUser`.
  - As A, `vex:get` on A returns `email` and `name`, and no `roles`, `role` or `banned`.
  - As A, `vex:get` on B throws `ACCESS_DENIED`.
  - Unauthenticated, `vex:get` on A throws `ACCESS_DENIED`.
- `convex/founding/members.test.ts` (new):
  - `resolveBuyer`: a real user → their ID; an anonymous one → `null`; a malformed ID → `null`;
    a deleted ID → `null`.
  - `unlinkUser` clears `userId` on two rows and deletes a claim → `2`.
  - `linkUser`: links an unlinked row; throws for an already-linked one.
  - Deleting a user through `vex:remove` as admin, then `t.finishAllScheduledFunctions`, leaves
    their member row unlinked.

Verify: `pnpm --filter www exec vitest run convex/auth convex/founding/members.test.ts`; `pnpm --filter www typecheck`.

### Step 5 — Founding server: link, claim, session-keyed membership [agent]

#### apps/www/convex/founding/membership.ts (new)

```ts
/**
 * The caller's founding state for `/founding`: `signedOut` with no session, `guest` for an
 * anonymous session, otherwise the account's GitHub username and its membership
 * (`pickMembership`) with the listing name, or `member: null`.
 */
export const mine = query({
  args: {},
  returns: v.union(
    v.object({ account: v.literal("signedOut") }),
    v.object({ account: v.literal("guest") }),
    v.object({
      account: v.literal("user"),
      githubUsername: v.union(v.string(), v.null()),
      member: v.union(v.null(), v.object({
        githubUsername: v.union(v.string(), v.null()),
        listingName: v.union(v.string(), v.null()),
        status: foundingMemberStatusValidator,
        transactionId: v.string(),
      })),
      userId: v.string(),
    }),
  ),
  handler,
})
```

The identity comes from `ctx.auth.getUserIdentity()` (`subject` is the user `_id`, as in
`getUserOrg`). `foundingMemberStatusValidator` is added to `validators.ts` from
`FOUNDING_MEMBER_STATUSES`.

A `requireBuyer({ ctx }) → { githubUsername, userId }` helper (exported) throws
`ConvexError("Sign in to continue")` for no session or a guest; the mutations below use it.

#### apps/www/convex/founding/checkout.ts

Adds:

```ts
/**
 * Records that the signed-in caller is about to pay a Paddle payment-link transaction, so the
 * webhook links the purchase to them. Calling it again as the same user is a no-op.
 * @throws ConvexError when signed out or a guest, already a member, the ID isn't `txn_…`, the
 * transaction is already complete, another account claimed it, or the caller already holds
 * `FOUNDING_CLAIMS_PER_USER_MAX` unconsumed claims.
 */
export const claimTransaction = vexMutation({ args: { transactionId: v.string() }, returns: v.null(), handler })
```

Messages: "Sign in to continue" · "You're already a founding member" · "That isn't a Paddle
checkout" · "This checkout is already complete" · "Another account has claimed this checkout" ·
"Too many open checkouts. Finish or contact support@vexcms.dev.".

#### apps/www/convex/founding/ingest.ts

Inside `applyPaddleEvent`, for `event.kind === "transactionCompleted"` with a `reduction.member`:

1. `const checkoutData = readFoundingCheckoutData(event.customData)`.
2. If the row isn't linked yet, `const buyer = await resolveBuyer({ ctx, userId: checkoutData.userId ?? (await findClaim({ ctx, transactionId }))?.userId ?? null })`,
   and `data` gains `userId: buyer.userId` when found.
3. For an `active` sale, `saveMemberDetails` gets
   `{ ...checkoutData, githubUsername: buyer?.githubUsername ?? checkoutData.githubUsername }`.

`findClaim` goes in `lookup.ts` beside `findMember`.

#### apps/www/convex/founding/listing.ts

- `status`: deleted.
- `saveDetails`: args `{ displayName?, githubUsername? }`. It calls `requireBuyer`, then
  `pickMembership` must be `active` ("No active founding membership"). A `githubUsername` is
  used only when the buyer has none from GitHub. The validation messages are unchanged.
- `removeListing` (new, `vexMutation`, no args, returns `v.number()`): `requireBuyer`, then deletes
  the listings of the caller's `pickMembership` row and schedules the
  `formatFoundingListingEmbed({ change: "removed" })` post when more than 0 rows are deleted.
- `removeByEmail`, `readme`: unchanged.

#### apps/www/convex/founding/notify.ts

`formatFoundingListingEmbed`'s `change` gains `"removed"`. No other change (no personal data).

Tests:

- `convex/founding/webhook.test.ts` (new cases; `completedEvent` already takes `customData`):
  - `customData.userId` of a real user → the member row's `userId` is that user.
  - Anonymous user ID → unlinked; unknown ID → unlinked.
  - No `customData.userId` but a `foundingClaims` row → linked to the claimant.
  - A GitHub user (`githubUsername: "verified-handle"` on the user row) with
    `customData.githubUsername: "typed"` → member `githubUsername` is `"verified-handle"`.
  - An `overCap` sale with a real user ID → linked, details not stored.
  - A replay of the same event → still one row, still linked once.
  - #sales posts contain no user ID and no email: assert `salesPosts(...)` never contains the
    user's ID.
- `convex/founding/membership.test.ts` (new):
  - `mine`: unauthenticated → `{ account: "signedOut" }`; anonymous → `{ account: "guest" }`;
    a user without rows → `member: null`; a user with a refunded row and an active row → the
    active one, with `listingName`.
  - `saveDetails` as a member saves a name.
  - `saveDetails` as a guest throws "Sign in to continue".
  - `saveDetails` as a GitHub user ignores a typed username.
  - `removeListing` deletes the listing → `1`, and posts `removed`.
  - `claimTransaction`: creates a claim; is a no-op for the same user; throws for another user,
    for a completed transaction, for a member and for `"abc"`.

Verify: `pnpm --filter www exec vitest run convex/founding`.

### Step 6 — /founding block: sign-in gate, member panel, payment-link claim [agent]

#### apps/www/src/vexcms/blocks/FoundingCheckout/config.ts

New text fields (each `label` per P-017, `required: true` unless noted): `signInButtonLabel`,
`signInNote`, `githubFromAccountHint`, `memberActiveLabel`, `memberDisputedLabel`,
`memberSaveLabel`, `listingRemoveLabel`.

#### apps/www/src/vexcms/blocks/FoundingCheckout/index.tsx

- **Data.** `useConvexAuth()` plus `useQuery(api.founding.membership.mine, isLoading ? "skip" : {})`.
  The state comes from the table in decision 12.
- **Submit.** A signed-out or guest submit runs
  `router.push("/auth/sign-in?redirectTo=%2Ffounding&modal=1")`. A user submit adds
  `userId: mine.userId` to `buildFoundingCheckoutData`, and omits `githubUsername` when
  `mine.githubUsername` is set.
- **`FoundingMemberPanel` (new, file-local).** It shows the status line (active/disputed), then
  `FoundingDetailsFields` prefilled from `mine.member` (username field read-only for GitHub
  accounts), then a Save button (`saveDetails`) and a Remove button (`removeListing`, shown when
  `listingName`). Save and Remove are disabled unless the status is `active`. `savedBody` and
  errors share the reserved status line.
- **`_ptxn` effect.** It runs once auth has settled and `mine` is defined.
  - Signed out or guest: `window.location.assign("/auth/sign-in?redirectTo=" + encodeURIComponent(path + search))`.
  - User without a seat: `await claimTransaction`, then `openPaddleCheckout({ transactionId })`.
    A claim error shows the `ConvexError` text in the existing error line.
  - Seat held: nothing opens.
- **`FoundingSuccess`.** It takes `mine` instead of querying `listing.status`; decision 13. Its
  `saveDetails` call drops `transactionId`.
- **JSDoc.** The component's JSDoc names the account requirement.

#### apps/www/src/vexcms/blocks/FoundingCheckout/index.test.tsx

It mocks `convex/react` `useConvexAuth`/`useQuery`/`useMutation` and `@vexcms/paddle/client` as
the file already does. New cases:

- signed out → button text `signInButtonLabel`, fields disabled; clicking pushes
  `/auth/sign-in?redirectTo=%2Ffounding&modal=1`; no `openPaddleCheckout` call.
- guest → same as signed out.
- user → submit calls `openPaddleCheckout` with `customData` containing `userId: "user_1"`.
- GitHub user → the username input is read-only with value `octocat`; `customData` has no
  `githubUsername`.
- member (`active`) → the panel's `memberActiveLabel` is shown and the form is `inert`.
- `?_ptxn=txn_1` signed out → `window.location.assign` called with
  `/auth/sign-in?redirectTo=%2Ffounding%3F_ptxn%3Dtxn_1`.
- `?_ptxn=txn_1` as user → `claimTransaction({ transactionId: "txn_1" })` resolves before
  `openPaddleCheckout({ transactionId: "txn_1" })`.
- success panel → pending until `mine.member.transactionId === "txn_done"`.

#### apps/www/convex/seed.ts (lock)

`/founding`'s `founding_checkout` block gains:
- `signInButtonLabel`: "Sign in to buy"
- `signInNote`: "Founding membership belongs to your vexcms.dev account. Sign in or create one, and you'll come back here."
- `githubFromAccountHint`: "From your GitHub sign-in."
- `memberActiveLabel`: "You're a founding member. Thank you."
- `memberDisputedLabel`: "Your payment is under review, so your listing is hidden for now."
- `memberSaveLabel`: "Save"
- `listingRemoveLabel`: "Remove me from the list"

Then `seed:reinit` on dev (Step 8 runs it once for both edits).

Verify: `pnpm --filter www exec vitest run src/vexcms/blocks/FoundingCheckout`; `pnpm --filter www typecheck`.

### Step 7 — /account page and header link [agent]

#### apps/www/convex/account.ts (new)

`me` (query, no args) → `null` for no session or a guest; otherwise
`{ email, githubUsername, hasGithub, hasPassword, membershipStatus: FoundingMemberStatus | null, name }`.
`hasPassword`/`hasGithub` come from the caller's `account` rows (`by_userId`, `providerId`
`credential`/`github`); `membershipStatus` comes from `pickMembership`.

#### apps/www/src/app/(frontend)/(site)/account/page.tsx (new)

`dynamic = "force-dynamic"`; `metadata.title` = "Account | VexCMS"; a `noindex` robots entry. It
calls `getUserOrg()`; when there's no user or `user.isAnonymous`, it calls
`redirect("/auth/sign-in?redirectTo=/account")`. Then
`const preloaded = await preloadAuthQuery(api.account.me, {})` and
`<AccountContent preloaded={preloaded} />`.

#### apps/www/src/components/AccountContent.tsx (new, client)

`usePreloadedQuery`. It renders `<h1>Account</h1>`, then a `<dl>` with Name, Email and Sign-in
(GitHub `@{githubUsername}` and/or Password). The Founding membership row reads
"Active"/"Under review"/"None" and links to `/founding`. Under a `border-t` comes "Delete account"
(`buttonVariants({ variant: "destructive" })`), which opens `DeleteAccountDialog`.

#### apps/www/src/components/DeleteAccountDialog.tsx (new, client)

Uses `~/components/ui/dialog`, with the copy and behaviour of decision 15. The body under the
IRREVERSIBLE line: "Your account, its sign-in methods and sessions are deleted. A founding purchase
stays on record for tax and accounting, no longer tied to an account, and its README listing stays
until you remove it first or email business@vexcms.dev." The call is
`authClient.deleteUser(hasPassword ? { password } : {})`.

#### apps/www/src/components/AccountContent.test.tsx (new)

- Renders name, email and "GitHub @octocat" from a mocked preloaded result.
- The delete button is disabled until the checkbox is ticked, and for a password account until
  the password is filled.
- The dialog shows the text `IRREVERSIBLE`.
- `deleteUser` resolving → `window.location.assign("/")`.
- `deleteUser` rejecting with code `SESSION_EXPIRED` → the "Sign in again" link
  `/auth/sign-in?redirectTo=/account`.

#### apps/www/src/components/SessionButton.tsx

The signed-in branch renders `<Link className={classes} href="/account">Account</Link>` before the
Sign out button, in a fragment; the JSDoc gains one sentence about it.

Verify: `pnpm --filter www exec vitest run src/components/AccountContent.test.tsx`; `pnpm --filter www typecheck lint`.

### Step 8 — Legal and founding copy [agent]

#### apps/www/convex/seed.ts (lock)

Six edits; everything not named is unchanged.

1. `POLICIES_LAST_UPDATED` → the implementation date.
2. `privacyBody`, a new `heading({ level: 3, text: "Your account" })` before "Founding member purchases":

   ```ts
   // LAWYER REVIEW: account record and deletion
   paragraph(
     "Buying founding membership needs a vexcms.dev account; browsing, the docs and the read-only demo still don't. Your account stores your name and email address, and either a hashed password or, if you sign in with GitHub, your GitHub user id, username, profile picture address and an encrypted GitHub access token used only to sign you in. Each session stores a token, its expiry and your browser's user agent; we don't record your IP address. Legal basis: performing our contract with you. You can delete your account on your account page at any time; deletion is permanent.",
   ),
   ```
3. `privacyBody` "Founding member purchases" paragraph: replace "If you enter a GitHub username…
   with your purchase record." with "Your checkout carries your account id to Paddle, and we keep
   your purchase record tied to your account. If you signed in with GitHub we use that username;
   otherwise you can enter one before paying. A README display name you choose travels the same
   way. Deleting your account removes the tie; the purchase record itself stays as long as tax
   and accounting law requires."
4. `privacyBody` recipients: `bulletItem("GitHub: signing in with GitHub, as an independent controller")`
   after Google Workspace. Retention: `bulletItem("Accounts: until you delete yours")` after
   "Anonymous demo accounts".
5. `termsBody`, a new `heading({ level: 2, text: "Your account" })` before "Founding membership":

   ```ts
   // LAWYER REVIEW: account required, one membership per account
   paragraph(
     "Buying founding membership requires a vexcms.dev account. Keep your sign-in details safe: you're responsible for what happens under your account. A founding membership belongs to the account that bought it, one per account, and can't be transferred. Deleting your account doesn't refund a purchase; the refund policy covers that.",
   ),
   ```

   The "Founding membership" paragraph's last sentence becomes "Both use the GitHub username from
   your GitHub sign-in, or the one you enter at checkout, which is optional."
6. `/founding` FAQ: the answer "Both work through the GitHub username you can enter before
   paying…" becomes "Both work through your GitHub username: sign in with GitHub, or enter it
   before paying…". A new item goes first in `items`, "Do I need an account?" → "Yes. Founding
   membership belongs to your vexcms.dev account, so you sign in or create one before paying.
   Sign in with GitHub and your username is filled in for you."

Then `pnpm --filter www exec convex run seed:reinit`.

Verify: `pnpm --filter www exec vitest run convex/seed.test.ts`;
`rg -n "LAWYER REVIEW" apps/www/convex/seed.ts` includes `account record and deletion` and
`account required, one membership per account`.

### Step 9 — Records [agent]

- `launch-cross-spec-decisions.md`, new `## SIGNIN (<date>)` table:
  - **S1 Account required:** a non-anonymous www account; the link is `foundingMembers.userId`
    from `customData.userId` or a `foundingClaims` row, validated by the webhook.
  - **S2 GitHub OAuth:** beside email/password; `user.githubUsername` is the P6 username source
    when present.
  - **S3 Credential:** the session replaces the transaction ID; `founding.membership.mine`,
    session-keyed `saveDetails`/`removeListing`.
  - **S4 Deletion:** self-service on `/account` and admin; unlink, purchase and listing kept.
  - **S5 Purge:** never deletes a buyer.
  - **S6 Discord role path:** Linked Roles, join key `foundingMembers.userId`.

  Amend P6 ("the username comes from the GitHub sign-in when present") and N6 ("purchases are
  tied to users (SIGNIN S1); the role's path is Linked Roles (S6)").
- `backlog.md` (lock): rewrite "Founding Member Discord role" **Lift**/**Blockers** for S6. New
  entry "Link GitHub to a password account" (Better Auth `linkSocial` from `/account`; today's
  `account not linked` error).
- `go-live.md` § 5, a new step 0: "Delete the sandbox founding rows on prod (`foundingMembers`,
  `foundingListings`, `foundingClaims`, `paddleEvents`) with
  `convex import --table <t> --replace --prod`, so sandbox buyers don't hold live seats". § 6
  smoke test: "sign in with GitHub first; the member row shows your `userId`".
- `v0.1.0-final-sprint.md` § 8: tick "Start SIGNIN" with the spec path. `tech-stack.md`: GitHub
  OAuth (Better Auth `github` provider).

Verify: `harness doctor` shows no new errors.

### Step 10 — Live verification on :3030 [agent]

Attach to the developer's :3030 (P-024); Paddle sandbox test card `4242 4242 4242 4242`.

| # | Check |
| --- | --- |
| 1 | Signed out `/founding`: button reads "Sign in to buy", fields disabled; click → sign-in dialog; sign up with email/password → back on `/founding`, form enabled |
| 2 | Guest: `POST /api/auth/sign-in/anonymous` in the page, reload → still "Sign in to buy" |
| 3 | Sandbox purchase as the new user → success panel settles; `convex data foundingMembers` row has that `userId`; #sales/log line carries no user ID |
| 4 | Reload → member panel; Save a display name → listed; Remove → unlisted |
| 5 | Payment link: `scripts/paddle.mjs` sandbox transaction → open `/founding?_ptxn=…` signed out → full-page sign-in → back, claim row created, overlay opens; pay → linked |
| 6 | `/admin/collections/user` as that user: own row shows email without the ban and role fields; another user's row is denied (relationship cells show the access-denied placeholder) |
| 7 | `/account`: dialog shows IRREVERSIBLE; delete → `/`; member row `userId` empty, purchase kept |
| 8 | Layout: `/founding` left column height equal (±1 px) across signed out, user, member at 390 and 1280 px; CLS 0 on `/account` |
| 9 | axe 0 violations on `/founding` (member panel) and `/account` (dialog open), light + dark |
| 10 | GitHub (after SIGNIN-H1): sign in with GitHub → username read-only = login; purchase → member `githubUsername` = login |

Delete the test users and the sandbox rows created here afterwards (dev only).

### Step 11 — Manual checklist [agent]

`manual-checklist.md` from the code as built (`references/manual-checklist.md`), one row per
behaviour listed in spec-tasks.md Step 11, each marked ✅/❌/☐ from what the agent ran.

## Verification

`pnpm --filter @vexcms/paddle build test typecheck`, `pnpm --filter www typecheck test lint`,
`pnpm check:vercel`; then the spec's `manual-checklist.md`.
