---
status: draft
spec_id: 2026-12-06-remove-dead-types-and-files
touches:
  - packages/core/src/media/api/types.ts
  - packages/core/src/db/index.ts
  - packages/next/src/navigation/index.ts
  - packages/react/src/ui/dnd/context.ts
  - packages/react/src/ui/pagination.tsx
  - packages/react/src/ui/pagination.test.tsx
  - packages/react/src/collections/listView/index.ts
  - packages/react/src/revalidate/index.ts
  - packages/react/src/utils/index.ts
  - packages/react/src/access/AccessDeniedItemRow.tsx
  - .changeset/remove-dead-internal-modules.md
  - .agent/docs/product/backlog.md
  - scripts/check-import-cost.mjs
  - .agent/skills/bundle-review/**
  - .agent/docs/bundle/**
  - .agent/docs/harness-guide.md
prompt_version: 1
---

# 2026-12-06-remove-dead-types-and-files — Tasks

## Step 1 — core: drop the unused media client-args family and the `db` barrel [agent]
Why: issue #55's media pair. `CreateMediaDocumentClientArgs` and its 5 siblings, plus their 2 `GenericMedia*ClientParams` bases, have no importers and no public export. `VexMediaCreateMediaDocumentArgs` is the live type.
Verify: `pnpm --filter @vexcms/core typecheck && pnpm --filter @vexcms/core build`
- [x] `packages/core/src/media/api/types.ts`: delete 8 interfaces, 2 imports, and the doc examples that cite them
- [x] Delete `packages/core/src/db/index.ts`

## Step 2 — next: drop the `navigation` barrel [agent]
Why: no importer; `NextAdminLayoutClient.tsx` imports each hook from its own file.
Verify: `pnpm --filter @vexcms/next typecheck && pnpm --filter @vexcms/next build`
- [x] Delete `packages/next/src/navigation/index.ts`

## Step 3 — react: delete dead files, merge the AccessDenied props [agent]
Why: issue #55's dnd pair (`ui/dnd/context.ts` is imported by nothing). Also `ui/pagination.tsx`, which only its own test imports, 3 unused barrels, and the duplicate `AccessDeniedChipProps`.
Verify: `pnpm --filter @vexcms/react typecheck && pnpm --filter @vexcms/react exec vitest run src/access src/fields/relationship src/fields/upload src/ui/dnd && node scripts/check-import-cost.mjs`
- [x] Delete `packages/react/src/ui/dnd/context.ts`
- [x] Delete `packages/react/src/ui/pagination.tsx` and `packages/react/src/ui/pagination.test.tsx`
- [x] Delete `packages/react/src/collections/listView/index.ts`, `packages/react/src/revalidate/index.ts`, `packages/react/src/utils/index.ts`
- [x] `packages/react/src/access/AccessDeniedItemRow.tsx`: one `AccessDeniedProps` for both components

## Step 4 — changeset, backlog, full gate [agent]
Why: the commit checklist requires a changeset for any change to a published package. The backlog entry "Collapse pre-existing duplicate types" is resolved.
Verify: every `run:` step of `.github/workflows/ci.yml`, in order
- [x] `.changeset/remove-dead-internal-modules.md`
- [x] `.agent/docs/product/backlog.md`: remove the "Collapse pre-existing duplicate types" section
- [x] Full CI gate green

## Step 5 — bundle-review: static scan script [agent]
Why: make the one-off scan repeatable. Covers dead files and exports, duplicate shapes, the client boundary, `sideEffects` accuracy, and declared vs imported dependencies. Entries come from `package.json`, so `cli`/`create-vexcms`/`richtext-plate` stop producing false positives.
Verify: `node --test .agent/skills/bundle-review/scripts/scan.test.mjs && node .agent/skills/bundle-review/scripts/scan.mjs > /tmp/bundle-scan.json`
- [x] `.agent/skills/bundle-review/scripts/scan.mjs`
- [x] `.agent/skills/bundle-review/scripts/scan.test.mjs`

## Step 6 — bundle-review: measurement script [agent]
Why: what the built packages cost: tarball size and contents, import-cost fixture bytes, site route KB (with `--site`), and dependency closure weight and duplicate versions.
Verify: `node --test .agent/skills/bundle-review/scripts/measure.test.mjs && node scripts/check-import-cost.mjs`
- [x] `scripts/check-import-cost.mjs`: export `buildFixture`
- [x] `.agent/skills/bundle-review/scripts/measure.mjs`
- [x] `.agent/skills/bundle-review/scripts/measure.test.mjs`

## Step 7 — bundle-review: ledger script [agent]
Why: reviewed findings stay quiet until they change, and metrics are compared with the last run.
Verify: `node --test .agent/skills/bundle-review/scripts/*.test.mjs`
- [x] `.agent/skills/bundle-review/scripts/ledger.mjs`
- [x] `.agent/skills/bundle-review/scripts/ledger.test.mjs`

## Step 8 — bundle-review: skill, references, harness wiring, baseline run [agent]
Why: the procedure, the judging rules per finding kind, the fix-or-spec rule, and a recorded baseline so the next run only shows what changed.
Verify: `harness sync && harness doctor`; the baseline report and ledger exist with a verdict for every finding
- [x] `.agent/skills/bundle-review/SKILL.md`
- [x] `.agent/skills/bundle-review/references/analyses.md`
- [x] `.agent/skills/bundle-review/references/fix-or-spec.md`
- [x] `.agent/docs/harness-guide.md`: "Where knowledge goes" row
- [x] `harness sync`, `harness doctor`
- [x] Baseline run recorded (`keep` with reasons, `fix`/`spec` noted, not fixed here)

## Step 9 — Live in-browser verification [agent]
Why: the only runtime-adjacent changes are the AccessDenied props and the dnd files. Confirm drag reorder and the hidden-item lock still render in `apps/test`.
Verify: browser against the developer's running `apps/test`
- [ ] Reorder an array/blocks item by its drag handle; the order persists after save
- [ ] A relationship/upload pointing at a document the viewer can't read shows the "Hidden {label}" row in the edit view and the lock chip in the list view

## Step 10 — Manual checklist [agent]
Why: developer acceptance pass.
Verify: `manual-checklist.md` exists in this spec directory
- [ ] Drag-handle reorder in an array field and a blocks field
- [ ] Hidden-item row (edit view) and chip (list view) for a denied relationship
- [ ] `@vexcms/core`, `@vexcms/react`, `@vexcms/next` packed tarballs no longer contain the deleted files
- [ ] Issues #55 and #56 closed with the drafted comments
- [ ] `/bundle-review` runs end to end; a second run right after the baseline reports "nothing new"
- [ ] The baseline report's `keep` reasons read correctly to the developer
