---
applies_to: ["packages/*/src/**/*.test.ts", "packages/*/src/**/*.test.tsx", "packages/*/vitest.config.ts", "packages/*/src/testing/**", "apps/*/src/**/*.test.ts", "apps/*/src/**/*.test.tsx", "apps/*/convex/**/*.test.ts", "apps/*/vitest.config.ts"]
---
# Test Structure

- Tests colocate with source as `*.test.ts` / `*.test.tsx` — no `__tests__` dirs, no
  `.spec` suffix. Vitest `globals: true` everywhere (file-storage-convex is the minimal
  exception).
- Environment split by domain: `edge-runtime` for Convex-touching packages
  (`packages/core/vitest.config.ts:11-13`, better-auth) — required for crypto/timer
  semantics with convex-test; `jsdom` for React component tests
  (`packages/react/vitest.config.ts:8-10`).
- Every `vitest.config.ts` sets `pool: "threads"` — never the default `forks`. Fork
  workers outlive a crashed/interrupted vitest main process and spin forever on
  convex-test's real-`setTimeout` scheduler (~100% CPU, GBs of RAM each); threads die
  with the main process. New packages/apps copy this.
- Every workspace package has a `test` script (`vitest run`; react's sets `TZ=UTC`, so run it
  through `pnpm --filter @vexcms/react test`, not a bare `vitest run`). Apps `test` and `www` too.
- Run per-package (`pnpm --filter <pkg> test`) after non-trivial changes; root `pnpm test`
  is for the commit gate, not the inner loop. `coverage` exists for core/react/better-auth.
- `packages/cli/vitest.config.ts:4-7` excludes generateCollectionFiles/generateSchema
  tests — check the exclude list before assuming a CLI test runs.
- No Playwright/E2E setup currently exists despite the root `test:e2e` script — the turbo
  task is wired but no specs/config are present. Don't claim E2E coverage.
- **Console guard (every workspace).** `@vexcms/test-utils/setupConsoleGuard` (private,
  repo-only) fails any test that writes a `console.error`/`console.warn` it didn't declare.
  Declare intended output with `expectConsole(level, pattern, { times? })` from
  `@vexcms/test-utils/consoleGuard`; the declaration also asserts the output happened.
  Never `vi.spyOn(console, "error" | "warn")`, and never `vi.restoreAllMocks()`: both replace
  or restore the guard's capture and the guard fails the test. Restore your own spies with
  `spy.mockRestore()`. "Logs nothing" needs no assertion. `console.log`/`info` are not
  guarded. New workspaces add the devDependency and the `setupFiles` entry.
- **Await what settles after render.** A test rendering something that updates state after
  a microtask (Base UI ScrollArea/Accordion/menus/portals, Suspense via `useSuspenseQuery`, a
  mocked promise's `.then`/`.finally`, a debounce) awaits it: an awaited `findBy*`/`waitFor`
  on the settled state, or `await act(async () => {})` right after the render or interaction.
  To assert a pre-settle state (a Suspense fallback, a skeleton), assert it synchronously
  right after the render with no `await` in between, then flush. Never patch
  `queueMicrotask`/timers globally: it breaks Base UI focus handling.
- **jsdom output the guard can't see.** jsdom's "Not implemented: …" errors bypass `console`.
  A test that lets an anchor click through records `event.defaultPrevented` in a `window`
  click listener and then calls `preventDefault()`. `@vexcms/react/testing`'s setup stubs
  `HTMLCanvasElement.prototype.getContext` (axe-core's ligature probe) when `canvas` isn't
  installed.
