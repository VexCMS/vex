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

# 2026-12-10-founding-sign-in — Tasks

## Step 1 — Board, env names, dev sandbox data [agent]
Why: SIGNIN is a new board session; GitHub OAuth needs vendor setup only the developer can do; the dev sandbox purchases are test data the developer asked to delete.
Verify: `pnpm --filter www exec convex data foundingMembers` prints no rows; board has the SIGNIN section and the human-queue item
- [x] Board: SIGNIN row in the session table, § SIGNIN rows SIGNIN-0…11, § Human queue SIGNIN-H1 (GitHub OAuth apps + Convex env), § Log line
- [x] `.agent/env.manifest.md`: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` (Convex, dev + prod)
- [x] Dev deployment: empty `foundingMembers`, `foundingListings`, `paddleEvents` (`convex import --replace` with an empty JSONL per table)

## Step 2 — Package: user link, claims, checkout data [agent]
Why: the purchase record needs the buyer's user ID and the payment-link claim needs a home; both are plain collection definitions the package already owns.
Verify: `pnpm --filter @vexcms/paddle test typecheck build`
- [x] `packages/paddle/src/collections/constants.ts`: `TABLE_SLUG_FOUNDING_CLAIMS`
- [x] `packages/paddle/src/collections/index.ts`: `foundingMembers.userId` (text, `by_userId`); new `foundingClaims` collection
- [x] `packages/paddle/src/collections/foundingCheckoutData.ts`: `userId` key in `FOUNDING_CHECKOUT_DATA_KEYS`, `buildFoundingCheckoutData`, `readFoundingCheckoutData`
- [x] `packages/paddle/src/collections/foundingCheckoutData.test.ts`: userId round trip, oversize/empty userId dropped

## Step 3 — www wiring + generated schema [agent]
Why: the new field and collection must reach the Convex schema, the types and the access matrix before any function uses them.
Verify: `pnpm --filter www vex:generate` (or the running `vex dev`) regenerates; `pnpm --filter www typecheck`; `pnpm --filter www exec vitest run convex/founding/access.test.ts`
- [x] `apps/www/src/vex.config.ts`: register `foundingClaims`
- [x] `apps/www/src/auth/access.ts`: admin read-only `foundingClaims`
- [x] `apps/www/convex/schema.ts`: import `foundingClaims`
- [x] `apps/www/convex/vex.schema.ts`, `apps/www/src/vex.types.ts`: regenerated
- [x] `apps/www/convex/founding/access.test.ts`: `foundingClaims` denied to anonymous + `user`, read by admin

## Step 4 — Auth: GitHub, own-record read, deletion, purge guard [agent]
Why: GitHub sign-in supplies a verified username; a signed-in user may read their own record; deletion must unlink a purchase; the purge must never touch a buyer.
Verify: `pnpm --filter www exec vitest run convex/auth`; `pnpm --filter www typecheck`
- [x] `apps/www/convex/auth/schema.ts`: `githubUsername` additional field (no `input: false`; `convex/auth/userHooks.ts` strips it outside the GitHub callback)
- [x] `apps/www/convex/auth/options.ts`: GitHub provider when env is set (`mapProfileToUser` → `githubUsername`, `overrideUserInfoOnSignIn`), `account.encryptOAuthTokens`, `user.deleteUser.enabled`
- [x] `apps/www/convex/auth/index.ts`: `deleteUser.beforeDelete` → `internal.founding.members.unlinkUser`
- [x] `apps/www/src/auth/AuthViewProvider.tsx`: `social={{ providers: ["github"] }}`
- [x] `apps/www/src/auth/access.ts`: `user` reads its own `user` row without the ban and role fields; every other user row denied, signed-out callers included
- [x] `apps/www/src/vexcms/collections/users.ts`: `afterDelete` schedules `unlinkUser`
- [x] `apps/www/convex/auth/anonymousUsers.ts`: skip a user who owns a `foundingMembers` row
- [x] `apps/www/convex/founding/members.ts`: `findMembersForUser`, `resolveBuyer`, `unlinkUser`, `linkUser`
- [x] `apps/www/convex/auth/anonymousUsers.test.ts`: anonymous buyer older than 24 h survives
- [x] `apps/www/convex/auth/userAccess.test.ts`: own row without the ban and role fields, another user's row and a sessionless read `ACCESS_DENIED`
- [x] `apps/www/convex/founding/members.test.ts`: `resolveBuyer` matrix, `unlinkUser`, admin delete unlinks

## Step 5 — Founding server: link, claim, session-keyed membership [agent]
Why: the webhook links each purchase to its buyer; the session replaces the transaction-ID credential; payment links claim before paying.
Verify: `pnpm --filter www exec vitest run convex/founding`
- [x] `apps/www/convex/founding/membership.ts`: `mine` query
- [x] `apps/www/convex/founding/checkout.ts`: `claimTransaction` mutation
- [x] `apps/www/convex/founding/ingest.ts`: link on `transaction.completed` (customData → claim), username from the linked GitHub account
- [x] `apps/www/convex/founding/listing.ts`: `saveDetails` keyed by session, new `removeListing`; `status` deleted
- [x] `apps/www/convex/founding/notify.ts`: listing change `removed`
- [x] `apps/www/convex/founding/webhook.test.ts`: link cases, claim, anonymous/unknown refused, GitHub username wins
- [x] `apps/www/convex/founding/membership.test.ts`: `mine` states, `saveDetails`, `removeListing`, `claimTransaction`

## Step 6 — /founding block: sign-in gate, member panel, payment-link claim [agent]
Why: the page is where buyers meet all of the above; every state shares one grid cell so nothing shifts.
Verify: `pnpm --filter www exec vitest run src/vexcms/blocks/FoundingCheckout`; `pnpm --filter www typecheck`
- [x] `apps/www/src/vexcms/blocks/FoundingCheckout/config.ts`: sign-in and member-panel label fields
- [x] `apps/www/src/vexcms/blocks/FoundingCheckout/index.tsx`: auth-aware states, `customData.userId`, member panel, `_ptxn` sign-in + claim, success panel on `mine`
- [x] `apps/www/src/vexcms/blocks/FoundingCheckout/index.test.tsx`: signed out → sign-in link, guest → sign-in link, user → checkout with userId, member → panel, GitHub user → read-only username, `_ptxn` signed out → redirect, `_ptxn` signed in → claim then open
- [x] `apps/www/convex/seed.ts` (lock): the new labels on `/founding`

## Step 7 — /account page and header link [agent]
Why: self-service deletion with an irreversible-confirmation dialog, and one place that shows what the account holds.
Verify: `pnpm --filter www exec vitest run src/components/AccountContent.test.tsx`; `pnpm --filter www typecheck lint`
- [x] `apps/www/convex/account.ts`: `me` query
- [x] `apps/www/src/app/(frontend)/(site)/account/page.tsx`: signed-in guard, metadata
- [x] `apps/www/src/components/AccountContent.tsx`, `apps/www/src/components/DeleteAccountDialog.tsx`
- [x] `apps/www/src/components/AccountContent.test.tsx`
- [x] `apps/www/src/components/SessionButton.tsx`: "Account" link beside "Sign out"

## Step 8 — Legal and founding copy [agent]
Why: an account is now required and the user record holds personal data the privacy notice must name.
Verify: `pnpm --filter www exec vitest run convex/seed.test.ts`; `rg -n "LAWYER REVIEW" apps/www/convex/seed.ts` lists the new clause names; `pnpm --filter www exec convex run seed:reinit`
- [x] `apps/www/convex/seed.ts` (lock): privacy "Accounts" section + purchase paragraph + recipients + retention; terms "Accounts" clause + founding membership sentence; founding FAQ; `POLICIES_LAST_UPDATED`
- [x] Dev `seed:reinit`

## Step 9 — Records [agent]
Why: sibling specs and Release read these decisions.
Verify: `harness doctor` clean of new errors
- [x] `launch-cross-spec-decisions.md`: § SIGNIN S1–S6; P6 and N6 amended
- [x] `backlog.md` (lock): Founding Member Discord role → Linked Roles path; GitHub link for password accounts
- [x] `go-live.md`: delete prod sandbox founding rows before the live switch; GitHub OAuth app check
- [x] `v0.1.0-final-sprint.md` § 8 SIGNIN tick; `tech-stack.md` GitHub OAuth

## Step 10 — Live verification on :3030 [agent]
Why: auth redirects, the overlay and the member panel only prove themselves in a browser.
Verify: the rows in spec.md § Step 10 pass on :3030 (GitHub rows wait on SIGNIN-H1)
- [ ] Email/password sign-up → `/account` ✅, `/account` layout at 390/1280 px + footer stable through `loading.tsx` ✅, `/account` delete ✅ (2026-12-14); still to run: guest flow, sandbox purchase linked, member panel, payment-link claim, axe on `/founding` and `/account`, GitHub sign-in storing `githubUsername`

## Step 11 — Manual checklist [agent]
Why: the developer's own acceptance pass, written from the code as built.
Verify: `manual-checklist.md` exists with every row marked ✅/❌/☐
- [ ] Sign-in gate and return to /founding (password, GitHub) — gate + dialog open ✅ live; sign-up/return-trip and GitHub sign-in not run (`manual-checklist.md`: ☐)
- [ ] Guest session can't buy (`manual-checklist.md`: ☐)
- [ ] Purchase linked to the user; GitHub username from the account (`manual-checklist.md`: ☐)
- [ ] Member panel: status, username, listing add/rename/remove (`manual-checklist.md`: ☐)
- [ ] Payment link: sign in, claim, link (`manual-checklist.md`: ☐)
- [x] One membership per account
- [ ] Own user record readable in the admin without the ban and role fields; every other user's row denied, signed-out callers included (`manual-checklist.md`: ☐)
- [x] `/account` delete: IRREVERSIBLE dialog, checkbox + password, signed out to `/` — run live 2026-12-14 (member-row unlink covered by `members.test.ts`)
- [x] Purge skips a buyer
- [x] /privacy, /terms, /founding copy read (LAWYER REVIEW)
- [x] Discord #sales still carries no personal data
