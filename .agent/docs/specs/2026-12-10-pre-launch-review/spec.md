---
status: in-progress
spec_id: 2026-12-10-pre-launch-review
touches:
  - .agent/docs/specs/2026-12-10-pre-launch-review/**
  - .agent/docs/product/launch-coordination.md
  - .agent/docs/product/backlog.md
  - .agent/docs/standards/**
  - .agent/docs/specs/2026-11-06-public-presence/public-copy.md
  - .agent/docs/specs/2026-11-06-public-presence/release-notes.md
  - .agent/docs/specs/2026-11-06-launch-kit-final-review/l-findings.md
  - .agent/docs/specs/2026-11-06-launch-kit-final-review/surface-review.md
  - apps/docs/src/content/docs/**
  - apps/docs/astro.config.mjs
  - apps/www/**
  - apps/test/**
  - packages/create-vexcms/**
  - packages/*/README.md
  - packages/*/package.json
  - packages/*/src/**
  - .changeset/*.md
  - README.md
  - CONTRIBUTING.md
  - SECURITY.md
  - CODE_OF_CONDUCT.md
  - .github/**
  - skills/**
prompt_version: 1
---

# 2026-12-10-pre-launch-review — Spec

## Overview

REVIEW is launch plan phase G (item 26's big review). It replaces LK's L pass 1 (LK Design
Decision 27). The developer reads every public surface on **production** and runs every
interaction anyone can have with the project on launch. Both happen in two hand-filled checklists:
`review-checklist.md` (content and public code) and `interaction-checklist.md` (flows and
notifications). In one long session the agent picks up the feedback for the sections the developer
names as reviewed and carries it to every surface **not yet reviewed**, code included. It also grows
the voice rules (VW), anti-patterns (AP) and preferences (P) as it goes, so later pages need fewer
corrections. The review ends with `pass-1-summary.md`,
which the developer uses to write the launch posts (LK-6).

## Design Decisions

1. **REVIEW reads production, not previews (supersedes LK Design Decision 14).** Everything is
   deployed from `master` before the review starts, and every checklist link is a production URL.
   Code entries link `https://github.com/VexCMS/vex/blob/master/<path>`. Why: one read of what
   visitors actually get. A working-tree read would be invalidated by every later deploy.
2. **Production state during the review:** Paddle stays on the sandbox. npm and the copy say alpha
   until Release, and `copy-flip.patch` (reviewed in LK pass 2) flips them. Alpha wording the patch
   covers is not a finding; alpha wording it misses is a finding. There are no example apps, so
   https://vexcms.dev/admin is the only live demo.
3. **Scope:** every public surface except JSDoc and the TypeDoc API pages (`docs.vexcms.dev/api/**`).
   Covered: docs.vexcms.dev; vexcms.dev (every seeded page and route, the auth pages, 404, the
   anonymous admin); GitHub (README, community files, issue forms and chooser, PR template,
   Discussions welcome post and vote #97, starter issues, About/topics/social preview, Sponsors,
   Buy Me a Coffee, Buttondown); the npm pages of the 8 published packages; the output of both
   create-vexcms templates; the agent skill; the release-notes draft; and the code of `apps/www`,
   `apps/test` and the two templates, reviewed like a public docs page. Why: developer scope,
   2026-12-10.
4. **The page list is derived from commands, never from memory.** Sources: sitemaps, the docs
   content tree, the www seed, `gh`, `npm view` and `git ls-files` over the template trees.
   `inventory.md` records the commands and the counts, and the checklist header repeats the counts.
   Why: parallel specs kept adding pages. Mirrors LK Design Decision 15.
5. **review-checklist.md layout.** It has one `#` per domain in voice-first order: vexcms.dev →
   docs.vexcms.dev → GitHub → npmjs.com → create-vexcms output → template and site code → release
   notes. Each domain opens with its landing page, then follows nav/sidebar order. A page is a `##`
   titled with its full URL, or with a file path for template output and release-notes sections.
   Under it: `- [ ] reviewed`, a link, the source (with every mirror of the same text), page-specific
   checks, open findings, the QP-9 a11y rows that apply, and then an empty `### Feedback` with one blank bullet. **No check guidance in the file** (developer, 2026-12-11): it is only a vehicle for the developer's feedback; what-to-check notes live in agents' heads and `inventory.md`. Entries
   are separated by two empty lines. In code, each file is a `###` under a `## <root> · <area>`
   group (areas: config and collections, convex functions, app routes, components, lib, tests,
   other), with `#### Feedback`. Skipped classes are listed with reasons in the domain notes. There
   are no width/theme lines (developer: QP's automated matrix and the M- rows cover them). Why:
   voice-dense surfaces first set the rules early, so later domains need fewer corrections
   (developer's plan).
6. **interaction-checklist.md layout.** One `#` per actor group, ending with Prerequisites and
   Cleanup. Each interaction is a `## I-NN · <actor> · <title>` with `- [ ] passed`, the actor and
   test identity, the device, prerequisites, exact production steps, the expected result, the
   notification and where it arrives, cleanup, and an empty `### Feedback`. **A row that should
   notify passes only when the notification arrived.** Why: NOTIFY exists so the developer hears
   about every launch event; a silent success is a NOTIFY bug.
7. **Identities and devices.** Buyers and sign-ups use plus-addresses (`zaye+review-iNN@vexcms.dev`),
   one per row. Contributor rows use a second GitHub account the developer controls (username to
   come) so the fork-only checks run. These rows run on a real iPhone: www nav and sign-up, the
   anonymous admin, the /founding checkout, and receiving notifications. Why: developer, 2026-12-10.
8. **Carry-over.** REVIEW owns `l-findings.md` (new rows from L-015), `surface-review.md` (its
   per-surface questions are folded into the entries; its consistency matrix is filled in Step 8)
   and `l-prepass.md`/`l-evidence/`. The VW log applies unchanged and REVIEW appends to it. The open
   rulings (VW-011 licence/license, VW-012 serial comma, and prices on /founding and /services
   against VW-002/`public-copy.md`'s header) are flagged at the first entry they touch. Why: LK
   Design Decision 27.
9. **Processing trigger: manual.** The developer tells the agent which sections they have reviewed
   ("process <domain | page | file | I-NN>"), and only then does the agent process them. Nothing
   polls the checklists. Why: developer, 2026-12-12 (replaces the `watch-review.mjs` watcher).
10. **Reviewed sections are frozen; changes spread only to unreviewed ones.** A section is reviewed
    once the developer has named it as reviewed or ticked its box. Feedback on a reviewed section is
    applied to that section (that is what the developer asked for) and then to every surface not yet
    reviewed. The agent changes nothing else in a reviewed section unless the developer approves the
    specific change. When a new rule would also improve a reviewed section, the agent asks in the
    batch report, listing each proposed change with its file and line, and applies only what's
    approved. Unreviewed entries the agent changes get a `> pre-applied: <rule id> — <file:line>` line
    above their Feedback block. Why: developer, 2026-12-12. Early corrections spread forward so later
    pages need fewer of them, without undoing what the developer already signed off.
11. **Rule logs.** Wording feedback becomes a `VW` entry in `standards/docs/voice-and-wording.md`.
    Feedback that corrects an agent's mistake becomes an `AP` entry in `standards/anti-patterns.md`.
    New convention feedback on code becomes a `P-`/`AP-` entry (or a standards-file section) so
    later code follows it. Each entry is written in the same batch it's given. A changed
    `public-copy.md` string is changed there first, then everywhere it's quoted (VW-001). Why: the
    same loop as LK Design Decision 25.
12. **Code and packages.** Template changes follow the template-sync skill (apps/www → marketing
    overlay; apps/test → base). A library bug found by an interaction gets a test that fails
    without the fix, plus a patch changeset. Rows that can only be re-checked on npm (npm pages,
    create-vexcms output, the scaffold interaction rows) carry `> awaiting alpha` until **one alpha
    near the end of the review** (developer). Why: one publish, then one re-check pass.
13. **Batches and deploys.** Each processed unit is a batch. After it: `pnpm --filter docs build`,
    `pnpm --filter www typecheck`, `pnpm --filter www test` and `link-check.mjs` on the touched
    sources, then a batch report naming what needs a deploy, a `seed:reinit --prod` or the alpha,
    and which entries to re-check. **Deploys happen when the developer asks.** Agents do no git
    writes and have no prod CLI access. The developer commits, merges dev → master through the
    ruleset (axe and lighthouse required) and runs `pnpm --filter www exec convex run seed:reinit
    --prod` when seed copy changed. `seed:reinit` patches by slug/name and deletes nothing. The
    Vercel build runs `convex deploy` but not the reseed. Why: developer, 2026-12-10.
14. **Subagents.** The lead session integrates everything and is the only writer of shared files:
    the rule logs, `public-copy.md`, the three seeds, block-config defaults, the board and both
    checklists. Per batch it can run a **voice** subagent (frontier tier) that drafts VW/AP/P entries
    from the Feedback blocks, **fixer** subagents (standard tier) that apply confirmed rules with
    `rg` sweeps over disjoint file sets, and a **reviewer** that checks the batch diff against the
    rules. Why: single-session review with parallel propagation (developer), with one owner per
    shared file (coordination board rule 6).
15. **Done** means: every `reviewed`/`passed` box is ticked by the developer, every Feedback block
    ends in `> applied:` or `> deferred → backlog.md`, `l-findings.md` has no open blocker, and the
    last batch is deployed and re-checked. Then `pass-1-summary.md` is written and the board rows
    are updated. The agent never ticks a box.
16. **Freeze at the sign-off SHA.** After it, only these change: `copy-flip.patch`, the posts,
    `/launch-week` and media (LK pass 2), the Release version bumps, and the Paddle live-switch env.
    Any other fix (e.g. one LK pass 2 finds) reopens just its entry here and goes through the same
    loop. Why: developer, 2026-12-10; launch plan constraint 9.
17. **Cleanup.** Each sandbox purchase is refunded in its own row, which deletes its listing row;
    the member stays `refunded`. At the Paddle live switch the developer clears `foundingMembers`,
    `foundingListings` and `paddleEvents` on prod. Rows don't record sandbox vs live, and go-live.md
    has no purge step. Review-created telemetry projects (`deleteTelemetryProject`) and plus-address
    users are deleted afterwards, and `FOUNDING_SEAT_CAP` is restored. All of this is interaction
    I-Cleanup plus a human-queue line. Why: developer, 2026-12-10; the Founding members list must be
    empty at launch.
18. **The TEL consent/legal gate stays a separate Release gate.** The review only checks that
    `/privacy`, `guides/telemetry` and the CLI notice say the same thing, and links the open gate
    from those rows. Why: developer, 2026-12-10.
19. **Mirrors:** the L fix loop (`l-findings.md` § Fix loop), LK Design Decision 25's
    review-and-iterate loop, and QP-9's manual-checklist row format. Deviation:
    `surface-review.md`'s tables are replaced by per-entry checklists, because the developer
    writes feedback inline under each page, which a table cell can't hold.

## Out of Scope

- JSDoc and the TypeDoc API reference (`/api/**`, 1063 sitemap URLs).
- Draft posts (`/posts/*`), `/launch-week`, launch clips, `/tour` PNG recapture and the launch kit
  slots: LK pass 2 (LK-14). The kit refresh after REVIEW is LK-25.
- `copy-flip.patch` contents: rebuilt and read in LK-11/LK-22.
- `2026-12-10-founding-sign-in`: a draft, not on production.
- The TEL consent/legal review (Release gate).
- The QP-9 a11y rows themselves: they are tagged on the entries they apply to, but results are
  still recorded in `quality-pass/manual-checklist.md` and `findings.md`.
- Paddle live go-live (`paddle-founding-checkout/go-live.md`).
- Starting dev servers (P-024) and any git write.

## Implementation

### Step 1 — Board rows, locks, human queue [agent]

- [x] `launch-coordination.md`: § REVIEW with rows REVIEW-0…9; lock rows for
      `standards/docs/voice-and-wording.md` + `anti-patterns.md` + `preferences.md` and for
      `public-copy.md`; human queue lines; § Log line.

Verify: re-read the board; only REVIEW rows, the two new lock rows, human queue and log changed.

### Step 2 — Inventory from commands [agent]

- [x] `inventory.md`: counts, commands and anomalies, condensed from five read-only inventory
      passes (docs, www, GitHub/npm/skill/release notes, code, interactions).

Verify: counts agree with `curl` on both sitemaps, `git ls-files` per root, and `npm view`.

### Step 3 — review-checklist.md [agent]

- [x] Generated by seven section writers (www, docs, GitHub + npm + release notes, template output,
      code ×3), stitched in the decision 5 order, with a header covering how to use it, a legend,
      the counts and the processing rules.

Verify: `node`/`awk` structure check (each entry has exactly one `reviewed` box, a Link, Check
bullets and an empty Feedback heading; entry counts match inventory counts).

### Step 4 — interaction-checklist.md [agent]

- [x] Generated from the interaction inventory; header with identities, devices, prerequisite
      status and the notification map.

Verify: structure check (each `## I-NN` has `passed`, Actor, Device, Steps, Expected, Notification,
Cleanup and an empty Feedback heading).

### Step 5 — Review tooling [agent]

#### .agent/docs/specs/2026-12-10-pre-launch-review/link-check.mjs

`link-check.mjs prod` crawls both production sitemaps (docs without `/api/`) plus the non-sitemap
routes and checks every href. `link-check.mjs src <files…>` checks the absolute URLs in source files
before a deploy. Exits 1 on any broken link. Hosts that block bots (npmjs.com 403) are reported as
`manual` and don't fail the run.

Verify: negative fixtures (a known 404 → exit 1) and a clean fixture → exit 0.

### Step 6 — Review loop [dev + agent]

#### Processing a unit

1. Start when the developer names the reviewed sections. Re-read the coordination board. Take the
   locks for the shared files this batch will touch.
2. Read every Feedback block in the named sections, plus any blocks from earlier batches whose
   bullets aren't all resolved yet.
3. Classify each item:
   - wording rule → VW;
   - agent mistake → AP;
   - code convention → P-/AP- (standards);
   - fact fix (a claim or a link);
   - finding → `l-findings.md` row (blocker/backlog per LK Design Decision 17);
   - library bug → test + changeset;
   - deferral → `backlog.md`.

   Ambiguous items are asked about in one batch before anything is applied.
4. Write the rule entries (lead only). Draft them with the voice subagent when a unit carries more
   than a handful of items.
5. Propagate. `rg` each old wording or pattern across every surface: the VW `applies_to` globs, the
   docs, the three seeds and block defaults, the READMEs, `.github/`, `skills/`, and the four code
   roots. Split the hits into the named sections, other reviewed sections and unreviewed sections.
   Apply the fixes to the named sections and the unreviewed ones. Hits in other reviewed sections
   go into the batch report as approval requests and stay untouched until the developer approves
   them (Design Decision 10). Fan out fixers on disjoint file sets. Each fixer gets the exact hits
   (`file:line`) it may change. Hits that render on a reviewed section are left out, even inside a
   shared source such as `seed.ts` or a block default. Template changes follow the template-sync skill. A change to a
   `public-copy.md` string lands there first.
6. Annotate. Strike through each resolved feedback bullet (`~~…~~ → fixed: <what> (<rule id>)`); the developer adds new bullets below as they iterate. Previously: Under each processed Feedback block, write `> applied: <what> — <rule id> — <files>`.
   Entries not yet reviewed get `> pre-applied: …`. Rows that depend on npm get `> awaiting alpha`.
   An approved change to a reviewed entry gets `> changed after review (approved): …` and a
   re-check line in the batch report.
7. Verify: docs build, www typecheck and test, and `link-check.mjs src <touched files>`, plus the
   package's tests when a package changed. Release the locks.
8. Report the batch: the rules added, the files changed, the changes proposed for reviewed sections
   (awaiting approval), and whether it needs a deploy, a `seed:reinit --prod` or the alpha.

### Step 7 — Review alpha + package re-checks [dev]

- [ ] Changesets exist for every package/template fix (patch only, per contributor workflow).
- [ ] The developer publishes the alpha. The agent re-runs `npm view` and the scaffold smoke, and
      the developer re-checks the `> awaiting alpha` entries and runs the create-vexcms interaction
      rows.

### Step 8 — Consistency matrix + findings closure [agent]

- [ ] Fill `surface-review.md` § Consistency matrix from production (both sitemaps crawled, `gh`,
      `npm view`), reading both sides of each cell.
- [ ] `l-findings.md`: re-check column filled, no open blocker; backlog rows → `backlog.md` (lock).

### Step 9 — pass-1-summary.md + bookkeeping [agent]

- [ ] `pass-1-summary.md`: the VW rules confirmed or added in REVIEW (ids + one line each); the
      final key phrasings (one-liner, install command, roadmap order, funding, contact, licence,
      telemetry, founding/services wording), quoted from production; notes for the launch posts
      (what changed, what proved confusing, claims now safe to make, claims to avoid); the sign-off
      SHA; the freeze exceptions.
- [ ] Board: REVIEW rows `done`; LK-25 waits only on REVIEW. Launch plan item 26 gets a note
      (launch-plan lock).

### Step 10 — Manual checklist [agent]

- [ ] `manual-checklist.md` written from the process as run.

## Verification

Per batch: `pnpm --filter docs build`, `pnpm --filter www typecheck`, `pnpm --filter www test`,
`.agent/docs/specs/2026-12-10-pre-launch-review/link-check.mjs src <files>`; when a package changed,
that package's `test` and `typecheck`. After a deploy: `link-check.mjs prod`. Developer acceptance:
`manual-checklist.md`.
