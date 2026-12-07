---
status: in-progress
spec_id: 2026-12-06-console-noise-guard
touches:
  - packages/test-utils/**
  - packages/*/vitest.config.ts
  - packages/*/package.json
  - apps/test/vitest.config.ts
  - apps/test/package.json
  - apps/www/vitest.config.ts
  - apps/www/package.json
  - pnpm-lock.yaml
  - packages/*/src/**/*.test.ts
  - packages/*/src/**/*.test.tsx
  - packages/react/src/testing/**
  - packages/react/src/forms/SelectField.tsx
  - packages/react/src/fields/relationship/FilledInput.tsx
  - packages/core/src/access/resolveFieldPermissions.ts
  - apps/www/src/vexcms/collections/**
  - apps/www/convex/**
  - apps/www/src/**/*.test.tsx
  - apps/test/src/vexcms/collections/**
  - apps/test/convex/vex.schema.ts
  - packages/create-vexcms/templates/*/src/vexcms/collections/**
  - packages/create-vexcms/templates/*/convex/**
  - .changeset/*.md
  - .agent/docs/standards/testing/test-structure.md
prompt_version: 1
---

# 2026-12-06-console-noise-guard — Tasks

## Step 1 — `@vexcms/test-utils`: the console guard [agent]
Why: one repo-only, private package that every workspace's vitest loads. It fails a test on an unexpected `console.error`/`console.warn`, and `expectConsole()` declares and asserts output a test triggers on purpose.
Verify: `pnpm install && pnpm --filter @vexcms/test-utils typecheck && pnpm --filter @vexcms/test-utils test`
- [x] `packages/test-utils/package.json`, `tsconfig.json`, `vitest.config.ts`
- [x] `packages/test-utils/src/consoleGuard.ts` (+ `consoleGuard.test.ts`)
- [x] `packages/test-utils/src/setupConsoleGuard.ts`

## Step 2 — product bugs the noise exposed [agent]
Why: four of the warnings are real defects: Base UI's uncontrolled→controlled warning in `SelectField`, an enabled drag item without a drag handle on read-only relationships, `_creationTime` wrongly flagged as an undeclared field-map key, and published-only `by_slug` reads that fall back to `.filter()`.
Verify: `pnpm --filter @vexcms/core --filter @vexcms/react typecheck && pnpm --filter @vexcms/core exec vitest run src/access && pnpm --filter @vexcms/react exec vitest run src/forms/SelectField.test.tsx src/fields/relationship && pnpm --filter www exec vitest run --project convex`
- [x] `packages/react/src/forms/SelectField.tsx`: `value={arrayValue[0] ?? null}`
- [x] `packages/react/src/fields/relationship/FilledInput.tsx`: `isDragDisabled={readOnly}`
- [x] `packages/core/src/access/resolveFieldPermissions.ts`: `_creationTime` carve-out (+ test)
- [x] `by_slug` → `{ name: "by_slug", draftStatus: "both" }` on every versioned collection read published-only by slug: apps/www pages/posts/policies, apps/test and template collections after checking each; regenerate the schemas
- [x] `.changeset/console-noise-product-fixes.md`

## Step 3 — guard on the small packages [agent]
Why: wire the guard into core, cli, paddle, next, create-vexcms, better-auth, file-storage-convex, richtext-plate, telemetry; convert their console spies; fix next's jsdom navigation test.
Verify: `pnpm turbo run test --force --filter=@vexcms/core --filter=@vexcms/cli --filter=@vexcms/paddle --filter=@vexcms/next --filter=create-vexcms --filter=@vexcms/better-auth --filter=@vexcms/file-storage-convex --filter=@vexcms/richtext-plate --filter=@vexcms/telemetry` passes; no `stderr |` block in its output
- [x] Each package: devDependency + `setupFiles` entry
- [x] Convert the console spies in core (36 spies, 9 files), cli, next to `expectConsole`; add declarations for the remaining intentional warnings
- [x] `packages/next/src/navigation/useNextNavigationBlocker.test.ts`: cancel jsdom's default navigation without changing assertions

## Step 4 — guard on `@vexcms/react` [agent]
Why: ~90% of the noise. Shared factories (`nestedFieldContainer`, `dataTableSuite`, `viewSuite`) and the Suspense and ScrollArea files need awaited flushes; four test bugs need fixing; spies get converted.
Verify: `pnpm --filter @vexcms/react typecheck && pnpm --filter @vexcms/react test` passes; no `stderr |` block in its output
- [x] Wire the guard (devDependency + `setupFiles`)
- [x] Test-bug fixes: `useNullToggle.test.tsx`, `columnsSync.test.tsx`, `useVexListQuery.serverParity.test.tsx`, upload `Cell`/`FilledInput` and `SavedListViewTabs.ssrHydration` QueryClients, `viewSuite.ts` AdminLayout tests
- [x] Flush rule applied: `nestedFieldContainer.ts`, `dataTableSuite.tsx`, the Suspense files, the ScrollArea files, and every remaining file the guard flags
- [x] Convert the 16 react spy files to `expectConsole`
- [x] `.changeset/react-testing-kit-flushes.md` (published `./testing` suites)

## Step 5 — guard on `apps/test` and `apps/www` [agent]
Why: the apps load the published kit plus the guard. www's webhook and telemetry tests declare their intentional logs; `RichTextContent.test.tsx` stops triggering jsdom navigation.
Verify: `pnpm --filter test test && pnpm --filter www test` pass; no `stderr |` block in either output
- [x] Wire the guard into both apps (both www projects)
- [x] www: `expectConsole` in `convex/founding/webhook.test.ts`, `convex/telemetry/deriveTelemetryProject.test.ts`, `src/app/@policy/error.test.tsx`; navigation fix in `RichTextContent.test.tsx`

## Step 6 — standards, docs, full gate [agent]
Why: record the rule for future tests; prove the whole workspace is quiet and green.
Verify: commit-checklist "Must pass" items; `pnpm turbo run test --force` output has no `stderr |` blocks
- [x] `.agent/docs/standards/testing/test-structure.md`: console-guard and flush rules
- [x] `harness struct`, `harness sync`
- [x] Full gate

## Step 7 — Live in-browser verification [agent]
Why: three product changes have a UI or read path.
Verify: browser against the developer's running `apps/test` and `apps/www`
- [x] A `display: "radio"` select starts unselected, accepts a click, and logs no Base UI warning
- [x] A read-only hasMany relationship renders its rows without drag affordance and logs no `@hello-pangea/dnd` warning
- [x] www `/`, a post, and `/privacy` load by slug

## Step 8 — Manual checklist [agent]
Why: developer acceptance pass.
Verify: `manual-checklist.md` exists in this spec directory
- [ ] Workspace test output is free of console noise
- [ ] A deliberately added `console.warn` in a test fails it with the guard's message; `expectConsole` makes it pass
- [ ] Radio select, read-only relationship, www slug pages
