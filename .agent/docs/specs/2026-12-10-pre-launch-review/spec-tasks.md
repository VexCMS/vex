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

# 2026-12-10-pre-launch-review — Tasks

REVIEW (launch plan phase G): the developer's read of every public surface on production, plus
every launch interaction, as two hand-filled checklists. The agent applies feedback everywhere it
reaches and grows the voice rules as it goes.

## Step 1 — Board rows, locks, human queue [agent]
Why: four-plus sessions share one tree; REVIEW needs its own rows and locks for the rule logs.
Verify:
- [x] `§ REVIEW` section with REVIEW-0…9 on `launch-coordination.md`; LK-12/13 notes point here
- [x] lock rows for the rule logs and `public-copy.md`
- [x] human queue: CW-8 drift, second GitHub account, sandbox cleanup at the live switch, LI-9

## Step 2 — Inventory from commands [agent]
Why: the page list must come from sitemaps, content trees, seeds, `gh`, `npm` and template trees, never memory.
Verify:
- [x] `inventory.md` with the counts table, the commands, and every anomaly found

## Step 3 — review-checklist.md [agent]
Why: one entry per public page or authored file, with what to check, in reading order.
Verify:
- [x] every inventory item has exactly one entry; counts printed in the file header
- [x] structure check: each entry has `- [ ] reviewed`, a Link, Check bullets and an empty Feedback block; two empty lines between entries

## Step 4 — interaction-checklist.md [agent]
Why: every interaction anyone can have on launch, each passing only when its notification arrived.
Verify:
- [x] every group the developer named is covered; I-ids continuous; each row has actor, device, steps, expected, notification, cleanup and an empty Feedback block

## Step 5 — Review tooling: link check [agent]
Why: every batch ends with a link check. Processing is triggered manually by the developer (Design Decision 9).
Verify:
- [x] `link-check.mjs` exits 1 on a fixture with a known 404 (negative test, AP-013) and 0 on a clean fixture

## Step 6 — Review loop [dev + agent]
Why: the developer names the sections they've reviewed; the agent applies their feedback there and to every section not yet reviewed, and asks before touching any other reviewed section.
Verify (per batch):
- [ ] every processed Feedback block's bullets are resolved (struck through with `→ fixed:`) or deferred to `backlog.md`
- [ ] no change to a reviewed section beyond its own feedback unless the developer approved it
- [ ] VW/AP/P entries logged in the same batch
- [ ] `pnpm --filter docs build`, `pnpm --filter www typecheck`, `pnpm --filter www test`, `link-check.mjs` green
- [ ] batch report: deploy / `seed:reinit --prod` / alpha needs, proposed changes to reviewed sections awaiting approval

## Step 7 — Review alpha + package re-checks [dev]
Why: one alpha near the end carries every package and template fix; npm, create-vexcms and the scaffold interaction rows re-check against it.
Verify:
- [ ] changesets for every package fix; developer publishes the alpha
- [ ] every `> awaiting alpha` line re-checked

## Step 8 — Consistency matrix + findings closure [agent]
Why: decision 17's blocker class (cross-surface contradictions) needs one sweep after every domain is processed.
Verify:
- [ ] `surface-review.md` § Consistency matrix filled from production evidence
- [ ] `l-findings.md`: no open `blocker`; every `backlog` row has its `backlog.md` entry

## Step 9 — pass-1-summary.md + bookkeeping [agent]
Why: launch posts are written from the confirmed rules and phrasings; the board needs to show REVIEW done.
Verify:
- [ ] `pass-1-summary.md`: confirmed VW rules, final key phrasings, notes for launch posts, sign-off SHA, freeze exceptions
- [ ] REVIEW rows `done`; LK-25 unblocked; launch plan item 26 note

## Step 10 — Manual checklist [agent]
Why: the developer's acceptance of the REVIEW process itself.
Verify:
- [ ] `manual-checklist.md` covers: checklist structure and counts, link-check negative test, one processed batch end to end (feedback → rule → propagation to unreviewed sections only → strike-through → verification), freeze state at sign-off
