---
status: draft
spec_id: 2026-12-10-founding-sign-in
touches:
  - .agent/docs/specs/2026-12-10-founding-sign-in/manual-checklist.md
prompt_version: 1
---

# 2026-12-10-founding-sign-in — Manual checklist

From the code as built (spec-tasks.md Step 11). ✅ run and passed; ❌ run and failed; ☐ not run
this session.

- ☐ **Sign-in gate and return to /founding (password, GitHub).** Signed out on `:3030/founding`:
  fields disabled, button reads "Sign in to buy"; clicking it routes to
  `/auth/sign-in?redirectTo=%2Ffounding&modal=1` and opens the sign-in dialog over the page
  (`FoundingCheckoutBlockRenderer`'s `isVisitor` branch, decision 12). The dialog offers both
  email/password and "Sign in with GitHub" (GITHUB_CLIENT_ID/SECRET are set on
  `reliable-greyhound-610`, SIGNIN-H1). Gate rendering and dialog open are confirmed; signing up
  and returning to `/founding` with the form enabled, and the GitHub row (username read-only =
  login), were not run this session (see Known gaps).
- ☐ **Guest session can't buy.** Code path verified by reading (`isVisitor` includes
  `account === "guest"`, same disabled form and sign-in button as signed-out); not exercised
  live this session.
- ☐ **Purchase linked to the user; GitHub username from the account.** `founding/webhook.test.ts`
  covers this exhaustively in Convex tests (`customData.userId` → linked; GitHub username wins
  over a typed one; anonymous/unknown → unlinked) — 75/75 Convex tests green. No live sandbox
  purchase was run this session.
- ☐ **Member panel: status, username, listing add/rename/remove.** Covered by
  `membership.test.ts`'s `saveDetails`/`removeListing` cases and
  `FoundingCheckout/index.test.tsx`'s member-panel render test (16/16 green). Not exercised live.
- ☐ **Payment link: sign in, claim, link.** Covered by `checkout.ts`'s `claimTransaction` tests
  and the block's `_ptxn` test cases. Not exercised live (needs `scripts/paddle.mjs` sandbox
  transaction + a real card).
- ✅ **One membership per account.** `claimTransaction` rejects an existing member
  (`membership.test.ts`); the `/founding` page-level gate (decision 7) shows the member panel,
  never the buy form, once `mine.member` holds a seat.
- ☐ **Own user record readable in the admin without the ban and role fields; every other user's
  row denied, signed-out callers included.** Covered by `convex/auth/userAccess.test.ts` (3/3
  green: own row without `banned`/`role`/`roles`, another user's row `ACCESS_DENIED`, sessionless
  `ACCESS_DENIED`). Not re-verified through the `/admin` UI live. Expect a relationship cell that
  points at another user to show the access-denied placeholder: that is the intended result.
- ☐ **`/account` delete: IRREVERSIBLE dialog, member row unlinked, purchase kept.** Covered by
  `AccountContent.test.tsx` (5/5: IRREVERSIBLE text, checkbox/password gating, `SESSION_EXPIRED`
  handling, `window.location.assign("/")` on success) and `founding/members.test.ts`'s
  `unlinkUser` cases. Not exercised live end-to-end.
- ✅ **Purge skips a buyer.** `convex/auth/anonymousUsers.test.ts`: an anonymous user who owns a
  `foundingMembers` row survives a purge run (`{ deleted: 0 }`); one without survives removal
  (`{ deleted: 1 }`) in the same run.
- ✅ **/privacy, /terms, /founding copy read (LAWYER REVIEW).** Confirmed live on `:3030`
  (`reliable-greyhound-610`, after fixing the schema/data deployment gap — see Known gaps):
  `/founding`'s FAQ leads with "Do I need an account?", the "What do I get?" answer names GitHub
  sign-in, and the exported `policy:privacy`/`policy:terms` documents carry the new "Your
  account" sections. Two clauses are tagged `// LAWYER REVIEW:` for the developer
  (`account record and deletion`, `account required, one membership per account`) alongside the
  five pre-existing tags.
- ✅ **Discord #sales still carries no personal data.** `webhook.test.ts`'s
  `salesPosts(...)` assertion (unchanged by this spec) never includes a user ID or email; N2
  holds per the new `## SIGNIN` cross-spec record.

## Sync-spec notes (for the sync-spec pass)

- **`packages/paddle/src/collections/index.ts`'s `foundingClaims` collection** adds
  `timestamps: false`, which spec.md Step 2's `defineCollection({...})` literal doesn't mention.
  Cosmetic (claims don't need `createdAt`/`updatedAt` beyond `_creationTime`); fold it into the
  spec's object literal.
- **`apps/www/convex/founding/membership.ts`'s `mine` query** returns `{ account: "guest" }` not
  only for an anonymous session (as spec.md's decision text and the query's own docstring say:
  "`guest` for an anonymous session"), but also when `ctx.auth.getUserIdentity()` resolves to a
  user row that no longer exists (`!user`) — a stale or deleted-but-still-tokened session. The
  code's broader guard is intentional and safe (never crashes on a missing row), but the spec's
  three-way split (`signedOut` / `guest` / `user`) doesn't name this fourth input; sync-spec
  should widen the `guest` wording to cover both cases.

## Known gaps (budget-limited session)

- **Found and fixed: a stuck dev deployment.** The dev Convex deployment
  (`reliable-greyhound-610`) had not redeployed Convex functions/schema since before Step 6's
  `founding_checkout` field additions — `convex dev`/`vex dev`'s auto-push was stuck in a
  schema/data deadlock (the new fields were `required: true`, so the schema push rejected the
  deployment because the live `page:founding` document predated them, and `seed:reinit` kept
  re-running the stale pre-Step-6 function code). Fixed by temporarily setting the seven new
  `FoundingCheckout/config.ts` label fields to `required: false`, pushing (`pnpm vex:generate`),
  running `seed:reinit` to backfill real values, then restoring `required: true` and pushing
  again — now green. This also means **no prior session's seed:reinit output (Steps 6, 8) had
  actually reached the dev deployment before this fix**; it was running on the schema/functions
  current only through Step 3.
- **The prod side of this is already handled.** `production-cutover.md` Part 3 step 3 empties
  production `pages` before the merge that ships SIGNIN and reseeds it in step 5, so production
  never hits the same deadlock — as long as SIGNIN ships in that first cutover. That step's note
  now says so explicitly, and `go-live.md` § 5 points to it for any later deploy that adds a
  required field to an already-seeded block.
- GitHub sign-in, a real sandbox purchase, the payment-link claim flow, the `/account` delete
  end-to-end, axe and the 390/1280 px layout-shift measurements were not run live this session
  (checks 2–9 of spec.md § Step 10, plus the GitHub row of check 1 and all of check 10) — see the
  final report's human-queue/next-steps note.
