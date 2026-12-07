# Console noise guard — manual checklist

Checks that the workspace's test output is quiet, that the console guard fails tests on stray output and passes declared output, and that the product fixes behave in the apps (`apps/test` on :3020, `apps/www` on :3030, shared test Convex deployment).

## Setup
- Workspace installed (`pnpm install`).
- For rows 6–8: `pnpm test:dev` (apps/test, :3020) and `pnpm --filter www dev` (:3030) running, signed in to the apps/test admin.

## Checks

| #  | Area | Steps | Expected | Agent |
| -- | ---- | ----- | -------- | ----- |
| 1  | Quiet output | `pnpm turbo run test --force 2>&1 \| grep -c "stderr \|"` | `0`, and every task passes | ✅ (0 blocks, 0 "Not implemented:", all tasks green) |
| 2  | Guard: stray output | Add `console.warn("stray")` to any test body, run that file | The test fails with `Console guard:` / `- unexpected console.warn: stray`; the next test in the file still runs with a clean DOM | ✅ (throwaway test in `packages/test-utils`) |
| 3  | Guard: declared output | Add `expectConsole("warn", "stray")` (from `@vexcms/test-utils/consoleGuard`) before that `console.warn` | The test passes and prints nothing | ✅ |
| 4  | Guard: unmet declaration | Keep the `expectConsole` and delete the `console.warn` | Fails with `expected console.warn matching stray (at least 1×), saw 0` | ✅ |
| 5  | Guard: direct spy | Add `vi.spyOn(console, "warn").mockImplementation(() => {})` to a test | Fails with `console.warn was replaced, re-mocked or restored inside this test…` | ✅ |
| 6  | Read-only relationship | apps/test admin → Fields → any document → **Related Users (read-only)** (`relatedUsersReadOnly`, `admin.readOnly: true`, filled by `npx convex run seed:init` from `apps/test`) | Rows render with no drag handle, no remove button; the browser console has no `@hello-pangea/dnd` message | ✅ (2 users render on a published and on a draft-backed document; 0 drag items, 0 handles, 0 remove buttons, 0 console errors/warnings) |
| 7  | www pages by slug | Open `http://localhost:3030/`, `/features`, `/roadmap`, `/privacy` (www has no published posts, so no post page exists) | Each page renders its content (published reads through the new `by_slug` status index) | ✅ (all four rendered with their titles; none hit not-found) |
| 8  | Radio select | apps/test admin → Fields → any document → **Status (radio)** (`statusRadio`, `admin.display: "radio"`) | Starts unselected; clicking an option selects it; no Base UI "uncontrolled → controlled" warning in the console | ✅ (both radios start unchecked; clicking Draft checks it; 0 console errors/warnings) |
| 9  | Read | Skim `.agent/docs/standards/testing/test-structure.md`'s three new bullets | The rules match how you want tests written | ☐ (developer judgment) |
| 10 | `_creationTime` field map | Sign in as a `user`-role account (apps/test `src/auth/access.ts` → `user.siteSettings.read` names `_creationTime`) and open `http://localhost:3020/admin/globals/siteSettings` | "Created at" shows; no "not declared" field-map warning in the browser console or `npx convex logs` | ✅ (signed up `creationtime-check@example.test`, default role `user`; Created at rendered, 0 console warnings/errors, no match in the last 300 Convex log lines) |
| 11 | Canvas stub (polish) | In a project with `canvas` installed at its root, check that the setup's lookup finds it (`createRequire(<root>/package.json).resolve("canvas")`) | Found from the project root, so jsdom's real `getContext` is kept | ✅ (throwaway project dir with a stub `canvas`: resolves from the project root; the old lookup from `@vexcms/react`'s own location did not). Not run: a real a11y test against an installed `canvas` |
| 12 | Select arrow-key test (polish) | `TZ=UTC npx vitest run src/ui/select.test.tsx` in `packages/react`, 25 times | 25/25 pass | ✅ (0/25 failed; it failed 2/6 runs before) |

## Not covered
- Production behavior of the `by_slug` index change beyond page loads (row 7). The schema diff only adds `by_slug__draftStatus` twins; Convex builds them on the next `vex dev` push.
- jsdom output from libraries not exercised by today's tests: the guard can't see jsdom's virtual console (standards note).

## Results
- Date:
- Ran by:
- ❌ rows:
