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

# 2026-12-06-console-noise-guard — Spec

## Overview

Every workspace test run prints about 500 blocks of console noise (81 test files), so a new warning that signals a real bug is easy to miss. This spec adds a repo-only console guard: a test fails on any `console.error`/`console.warn` it didn't declare with `expectConsole(level, pattern)`, and a declaration also asserts the output happened. Then it removes today's noise at the source. Probes classified every source (see Probe Findings): four are real product bugs, which get fixed; the rest are test bugs (un-awaited async renders, missing mocks) or intentional warnings, which tests now assert instead of print.

## Probe Findings

Eight read-only probes on 2026-12-06. Verdicts below are proven and binding.

| Source | Verdict | Root cause | Fix |
|---|---|---|---|
| `react/src/forms/SelectField.tsx:148` Base UI "uncontrolled → controlled RadioGroup" | real-bug | `value={arrayValue[0]}` is `undefined` while nothing is selected; Base UI's `useControlled` locks mode on mount | `value={arrayValue[0] ?? null}` |
| `react/src/fields/relationship/FilledInput.tsx:100` `@hello-pangea/dnd` "Unable to find drag handle" | real-bug | read-only rows stay enabled `Draggable`s while `DragHandle` (disabled) never spreads `dragHandleProps` | `isDragDisabled={readOnly}` |
| `[vexcms] Field map … not declared … "_creationTime"` (core `get`/`search`/`find`/`getVersionSnapshot`, react `useCanReadField`/`ListViewPeek`) | real-bug | `warnOnUndeclaredFields` (`core/src/access/resolveFieldPermissions.ts`) carves out `_id`/`_slug` and versioned `vex_status`, but not `_creationTime`, which is a documented gateable key on every resource | unconditional `_creationTime` carve-out |
| `[vexcms] "<c>" read through index "by_slug" for a published-only query, but that index declares no draftStatus` (www `pages`/`posts`/`policies`) | real-bug (config) | versioned collections read `by_slug` both published-only (`getBySlug`) and with `drafts: true` (`getBySlugPreview`), but the index declares no `draftStatus`, so published reads fall back to `.filter()` | `index: { name: "by_slug", draftStatus: "both" }` (docs: `guides/versioning-and-drafts.mdx:63-73`) |
| same warning in core `find/server.test.ts` (versioned status-filtering fixture) | correct-warning | deliberate unit test of the warning | `expectConsole` |
| `[vexcms] … not declared … "vex_status"` / `"wordCount"` on non-versioned fixtures | correct-warning | fixtures have no `versions`; tests exercise the generic undeclared path on purpose | `expectConsole` |
| `useNullToggle.test.tsx` "Do not call Hooks inside useEffect/useMemo" ×36 | test-bug | harnesses call `useNullToggle` inside `<form.Field>`'s render prop, which TanStack runs inside `useMemo` | extract each render-prop body into a component |
| `CollectionListView.columnsSync.test.tsx` `TypeError … 'charAt'` | test-bug | fixture config skips `defineConfig`, so `basePath` is `undefined`; the sibling `serverParity` fixture already sets it | add `basePath: "/admin"` |
| `useVexListQuery.serverParity.test.tsx` "Query data cannot be undefined" | test-bug | mocked `queryFn` resolves `undefined` | resolve `null` |
| "No queryFn was passed" (upload `Cell.test.tsx` ×2 clients, upload `FilledInput.test.tsx`, `SavedListViewTabs.ssrHydration.test.tsx`) | test-bug | ad-hoc `QueryClient`s lack the default `queryFn` that `convexQuery` relies on; TanStack warns regardless of `enabled` | add `queryFn: () => new Promise<never>(() => {})` to their `defaultOptions.queries` (the files' own sibling pattern) |
| `AdminLayout` "suspended inside an `act` scope, not awaited" | test-bug | `testing/viewSuite.ts` auth tests (~`:2076`, ~`:2104`) render synchronously while `use(authPromise)` suspends | wrap `renderView` in `await act(async () => { … })`, like the third test (~`:2130`) |
| act() "An update to ScrollAreaRoot …" (13 react files + apps/test via `dataTableSuite.tsx`) | test-bug | Base UI `ScrollAreaViewport` mounts with `queueMicrotask(computeThumbPosition)` → `setState` after a sync test returns | `await act(async () => {})` after the render (a global `queueMicrotask` patch was tried and **breaks** `ui/select.test.tsx` focus navigation, so it's rejected) |
| act() "ForwardRef" + "A suspended resource finished loading" (`CollectionListView.serverParity`, `.peekWidthSync`, `ui/JsonEditor`) | test-bug | real `useSuspenseQuery` with a mocked Promise resolves after sync tests return | make the tests async; `await act(async () => {})` after render |
| act() "ForwardRef"/"Root"/Tabs/etc. elsewhere (~21 files; dominant source `testing/nestedFieldContainer.ts:389,438`) | test-bug | sync `it()` + Base UI accordion/portal state settling one tick later; the fix already exists at `nestedFieldContainer.ts:314-318` | same flush |
| www `deriveTelemetryProject.test.ts` "Cannot read properties of null (reading 'map')" | correct-warning | `safeDeriveTelemetryProject` logs and swallows malformed config by design | `expectConsole` |
| jsdom "Not implemented: navigation" (`next/…/useNextNavigationBlocker.test.ts` ×5, www `RichTextContent.test.tsx` ×3) | test-bug | anchor clicks the code under test lets through trigger jsdom's default navigation | cancel the default action after recording the outcome (Step 3/5). **Not interceptable by the guard**: under vitest's jsdom environment these errors bypass `console` (verified in 6 configurations) |

Guard mechanics, verified on vitest 4.1.12:
- A throw in a `setupFiles` `afterEach` fails the test. Setup-file `afterEach` hooks run **last** (LIFO), after file-local cleanup.
- `vi.spyOn(console, "warn")` on an already-mocked `console.warn` returns the **same** mock: a test-local `mockImplementation` replaces the guard's capture, and `mockRestore()`/`vi.restoreAllMocks()` restores the native method. The guard detects both and fails with a clear message, so the 64 existing spies must be converted.
- React logs act() warnings through `console.error`, sometimes twice for one update, so expectations default to `min: 1, max: Infinity`.
- Async work that logs after a test returns lands in the next test. Tests must await their own console-producing work.
- No package sets `restoreMocks`/`clearMocks`.
- `core` runs in the `edge-runtime` environment (no `node:util`), so the guard formats messages itself.
- The default reporter hides passing tests' stderr. Verify with `--reporter=verbose` or `turbo … --force` output.

## Design Decisions

1. **Repo-only guard in a private workspace package `@vexcms/test-utils`.** This mirrors `@vexcms/telemetry`: a private package consumed as `devDependency: "workspace:*"`. Each workspace loads it through `setupFiles: ["@vexcms/test-utils/setupConsoleGuard"]`, the same mechanism `apps/www` uses for `@vexcms/react/testing`. Tests import `expectConsole` from `@vexcms/test-utils/consoleGuard`. A private package keeps it out of every published `exports`, and unlike a `package.json#imports` alias it adds nothing to published manifests. `@vexcms/react/testing` (published) is unchanged, so user projects aren't affected (developer decision).
2. **Guarded levels: `console.error` and `console.warn`.** `console.log`/`info` stay free: CLI progress lines and webhook JSON logs are output, not warnings (developer decision).
3. **`expectConsole(level, pattern, { times? })`** declares output for the current test and asserts it happened. A string matches by substring, a RegExp by `test`. `times` defaults to `{ min: 1, max: Infinity }`; a number means exactly that many.
4. **Fail, don't print.** The guard captures every guarded call (expected output no longer reaches stderr) and throws one aggregated error in `afterEach` listing unexpected calls, unmet expectations, and tampering. This is the "without hiding bugs" property: noise either becomes an assertion or a failure.
5. **Convert all 64 existing console spies.** `vi.spyOn(console, …)` defeats the guard (Probe Findings). An assertion of a specific warning becomes `expectConsole`; an assertion that nothing was logged becomes nothing, because the guard already fails on any output (developer decision). The guard rejects new direct spies.
6. **Async noise is fixed by awaiting, never by patching timers.** The flush rule: a test that renders something that settles after a microtask (Base UI ScrollArea/Accordion/portal, Suspense) awaits it, either with an awaited `findBy*`/`waitFor` on the settled state or with `await act(async () => {})` right after the render. Applied centrally in the shared factories first.
7. **Fix the real bugs here, not in a follow-up** (developer decision). `by_slug` gets `draftStatus: "both"`, not `true`, because each collection also reads `by_slug` with `drafts: true`; `true` would remove the unprefixed form that read needs.
8. **The `draftStatus` fix follows the app-to-template rules.** `apps/www` is the source for `templates/marketing-site` and `apps/test` for `templates/base-nextjs`. Each copy gets the fix only after confirming the collection is versioned and read published-only by slug.
9. **jsdom navigation is fixed per call site.** The guard can't see it, so the two files record the outcome (`defaultPrevented`) in a window bubble-phase listener and then cancel the default action, leaving every assertion unchanged.
10. **Changesets:** `@vexcms/core` + `@vexcms/react` patch for the product fixes; `@vexcms/react` patch for the published `./testing` suites, which now await their renders. `create-vexcms` patch if a template changes. `@vexcms/test-utils` is private.

## Out of Scope

- Publishing the guard or `expectConsole` from `@vexcms/react/testing`.
- Guarding `console.log`/`console.info`.
- Patching `queueMicrotask` or Base UI internals.
- Catching jsdom virtual-console errors centrally.
- Lint rules that ban sync `it()` + `render`; the guard enforces the outcome instead.
- Any warning not listed in Probe Findings that turns out to be a new product bug: stop and report it (P-023) rather than declaring it expected.

## Implementation

### Step 1 — `@vexcms/test-utils`: the console guard [agent]

- [ ] `packages/test-utils/package.json`
- [ ] `packages/test-utils/tsconfig.json`
- [ ] `packages/test-utils/vitest.config.ts`
- [ ] `packages/test-utils/src/consoleGuard.ts`
- [ ] `packages/test-utils/src/setupConsoleGuard.ts`
- [ ] `packages/test-utils/src/consoleGuard.test.ts`
- [ ] `pnpm install` (lockfile)

#### packages/test-utils/package.json

```json
{
  "name": "@vexcms/test-utils",
  "private": true,
  "type": "module",
  "description": "Repo-only test infrastructure: the console guard every workspace's vitest loads.",
  "exports": {
    "./consoleGuard": {
      "source": "./src/consoleGuard.ts",
      "types": "./src/consoleGuard.ts",
      "import": "./src/consoleGuard.ts"
    },
    "./setupConsoleGuard": {
      "source": "./src/setupConsoleGuard.ts",
      "types": "./src/setupConsoleGuard.ts",
      "import": "./src/setupConsoleGuard.ts"
    }
  },
  "scripts": {
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  },
  "devDependencies": {
    "@vexcms/tsconfig": "workspace:*",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

#### packages/test-utils/tsconfig.json

```json
{
  "extends": "@vexcms/tsconfig/base.json",
  "compilerOptions": {
    "noEmit": true,
    "rootDir": "src"
  },
  "include": ["src"]
}
```

#### packages/test-utils/vitest.config.ts

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Threads, not `forks`: fork workers outlive a crashed/interrupted run.
    // See packages/core/vitest.config.ts.
    pool: "threads",
    globals: true,
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/setupConsoleGuard.ts"],
  },
});
```

#### packages/test-utils/src/consoleGuard.ts

```ts
/** Console methods the guard watches. `log`/`info` stay unguarded on purpose. */
export type GuardedConsoleLevel = "error" | "warn";

/** How many matching calls an expectation accepts; a number means exactly that many. */
export type ConsoleExpectationTimes = number | { min?: number; max?: number };

/** One `expectConsole` declaration, normalized to a count range. */
export interface ConsoleExpectation {
  /** The console method the expected output goes through. */
  level: GuardedConsoleLevel;
  /** Substring (string) or pattern (RegExp) the formatted message must match. */
  pattern: RegExp | string;
  /** Fewest matching calls that satisfy the expectation. */
  min: number;
  /** Most matching calls the expectation absorbs; extra matches are reported. */
  max: number;
}

/** One console call the guard captured during a test. */
export interface CapturedConsoleCall {
  /** The console method that was called. */
  level: GuardedConsoleLevel;
  /** The call's arguments, formatted the way the console would print them. */
  message: string;
}

const pendingExpectations: ConsoleExpectation[] = [];

/**
 * Declares console output the current test triggers on purpose. The guard
 * stops it from failing the test AND asserts it happened: an unmet
 * declaration fails the test just like unexpected output does.
 *
 * @param level - `"error"` or `"warn"`.
 * @param pattern - Substring or RegExp matched against the formatted message.
 * @param options - `times`: exact count, or `{ min, max }` (default `{ min: 1, max: Infinity }`).
 * @example
 * ```ts
 * expectConsole("warn", /returns a field not declared on "posts": "vex_status"/);
 * ```
 */
export function expectConsole(
  level: GuardedConsoleLevel,
  pattern: RegExp | string,
  options?: { times?: ConsoleExpectationTimes },
): void {
  const times = options?.times;
  const [min, max] =
    times === undefined ? [1, Infinity] : typeof times === "number" ? [times, times] : [times.min ?? 1, times.max ?? Infinity];
  pendingExpectations.push({ level, pattern, min, max });
}

/**
 * Removes and returns every declaration made since the last call. Used by the
 * guard's lifecycle hooks; tests call {@link expectConsole} instead.
 *
 * @returns The declarations, in declaration order.
 */
export function takeConsoleExpectations(): ConsoleExpectation[] {
  return pendingExpectations.splice(0);
}

function stringifyArg(arg: unknown): string {
  if (typeof arg === "string") return arg;
  if (arg instanceof Error) return arg.stack ?? `${arg.name}: ${arg.message}`;
  if (typeof arg === "object" && arg !== null) {
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  }
  return String(arg);
}

/**
 * Formats console arguments roughly like the console does: `%s`/`%d`/`%i`/`%f`/
 * `%o`/`%O`/`%j` substitutions in a leading string, `%c` dropped, remaining
 * arguments joined with spaces. Dependency-free so it runs in every vitest
 * environment, `edge-runtime` included.
 *
 * @param args - The arguments passed to `console.error`/`console.warn`.
 * @returns The single-line message expectations match against.
 */
export function formatConsoleArgs(args: unknown[]): string {
  const [first, ...rest] = args;
  if (typeof first !== "string") return args.map(stringifyArg).join(" ");
  const remaining = [...rest];
  const head = first.replace(/%([sdifoOjc%])/g, (token, spec: string) => {
    if (spec === "%") return "%";
    if (spec === "c") {
      remaining.shift();
      return "";
    }
    if (remaining.length === 0) return token;
    return stringifyArg(remaining.shift());
  });
  return [head, ...remaining.map(stringifyArg)].join(" ");
}

function matches(call: CapturedConsoleCall, expectation: ConsoleExpectation): boolean {
  if (call.level !== expectation.level) return false;
  if (typeof expectation.pattern === "string") return call.message.includes(expectation.pattern);
  expectation.pattern.lastIndex = 0;
  return expectation.pattern.test(call.message);
}

function describeExpectation(expectation: ConsoleExpectation): string {
  const range =
    expectation.min === expectation.max
      ? `exactly ${expectation.min}×`
      : expectation.max === Infinity
        ? `at least ${expectation.min}×`
        : `${expectation.min}–${expectation.max}×`;
  return `console.${expectation.level} matching ${String(expectation.pattern)} (${range})`;
}

/**
 * Compares a test's captured console calls with its declarations. Each call
 * is absorbed by the first declaration that matches it and still has room
 * (`count < max`).
 *
 * @param props.calls - Calls captured during the test, in order.
 * @param props.expectations - The test's {@link expectConsole} declarations.
 * @returns One human-readable problem per unexpected call or unmet declaration; empty when clean.
 */
export function evaluateConsoleCalls(props: {
  calls: CapturedConsoleCall[];
  expectations: ConsoleExpectation[];
}): string[] {
  const counts = props.expectations.map(() => 0);
  const problems: string[] = [];
  for (const call of props.calls) {
    const index = props.expectations.findIndex(
      (expectation, i) => matches(call, expectation) && counts[i]! < expectation.max,
    );
    if (index === -1) {
      problems.push(`unexpected console.${call.level}: ${call.message.slice(0, 500)}`);
    } else {
      counts[index]! += 1;
    }
  }
  props.expectations.forEach((expectation, i) => {
    if (counts[i]! < expectation.min) {
      problems.push(`expected ${describeExpectation(expectation)}, saw ${counts[i]}`);
    }
  });
  return problems;
}
```

#### packages/test-utils/src/setupConsoleGuard.ts

```ts
/**
 * Vitest `setupFiles` entry: fails any test that writes an undeclared
 * `console.error`/`console.warn`. Declare intended output with
 * `expectConsole` from `@vexcms/test-utils/consoleGuard`.
 *
 * The check runs in `onTestFinished`, which fires after EVERY `afterEach`.
 * An `afterEach` that throws stops the hooks queued after it (vitest runs
 * them LIFO), which skipped Testing Library's auto-`cleanup` and leaked the
 * DOM into the next test. Checking last also catches output logged during
 * unmount.
 */
import { beforeEach, onTestFinished, vi, type MockInstance } from "vitest";

import {
  evaluateConsoleCalls,
  formatConsoleArgs,
  takeConsoleExpectations,
  type CapturedConsoleCall,
  type GuardedConsoleLevel,
} from "./consoleGuard";

const LEVELS: readonly GuardedConsoleLevel[] = ["error", "warn"];

beforeEach(() => {
  const calls: CapturedConsoleCall[] = [];
  takeConsoleExpectations();
  const installed = LEVELS.map((level) => {
    const capture = (...args: unknown[]): void => {
      calls.push({ level, message: formatConsoleArgs(args) });
    };
    const spy: MockInstance = vi.spyOn(console, level).mockImplementation(capture);
    return { level, capture, spy };
  });

  onTestFinished(() => {
    const tampered = installed
      .filter(
        ({ level, spy, capture }) =>
          (console[level] as unknown) !== spy || spy.getMockImplementation() !== capture,
      )
      .map(
        ({ level }) =>
          `console.${level} was replaced, re-mocked or restored inside this test. Declare expected output with expectConsole() from @vexcms/test-utils/consoleGuard instead of spying on console.`,
      );
    for (const { spy } of installed) spy.mockRestore();
    const problems = [...tampered, ...evaluateConsoleCalls({ calls, expectations: takeConsoleExpectations() })];
    if (problems.length > 0) {
      throw new Error(`Console guard:\n- ${problems.join("\n- ")}`);
    }
  });
});
```

#### packages/test-utils/src/consoleGuard.test.ts

```ts
import { describe, expect, it } from "vitest";

import { evaluateConsoleCalls, expectConsole, formatConsoleArgs, type ConsoleExpectation } from "./consoleGuard";

const warnExpectation = (pattern: RegExp | string, min = 1, max = Infinity): ConsoleExpectation => ({
  level: "warn",
  pattern,
  min,
  max,
});

describe("formatConsoleArgs", () => {
  it("substitutes format tokens and appends the remaining arguments", () => {
    expect(formatConsoleArgs(["An update to %s inside a test", "ScrollAreaRoot", { a: 1 }])).toBe(
      'An update to ScrollAreaRoot inside a test {"a":1}',
    );
  });

  it("drops %c styling arguments and keeps literal %%", () => {
    expect(formatConsoleArgs(["%cstyled 100%%", "color:red"])).toBe("styled 100%");
  });

  it("joins non-string leading arguments", () => {
    expect(formatConsoleArgs([42, null])).toBe("42 null");
  });
});

describe("evaluateConsoleCalls", () => {
  it("reports an undeclared call", () => {
    expect(evaluateConsoleCalls({ calls: [{ level: "error", message: "boom" }], expectations: [] })).toEqual([
      "unexpected console.error: boom",
    ]);
  });

  it("absorbs matching calls and reports an unmet declaration", () => {
    expect(
      evaluateConsoleCalls({
        calls: [{ level: "warn", message: "[vexcms] deprecated" }],
        expectations: [warnExpectation("deprecated"), warnExpectation(/never logged/)],
      }),
    ).toEqual(["expected console.warn matching /never logged/ (at least 1×), saw 0"]);
  });

  it("does not let a warn declaration absorb an error call", () => {
    expect(
      evaluateConsoleCalls({ calls: [{ level: "error", message: "x" }], expectations: [warnExpectation("x")] }),
    ).toEqual(["unexpected console.error: x", "expected console.warn matching x (at least 1×), saw 0"]);
  });

  it("reports calls beyond a declaration's max as unexpected", () => {
    expect(
      evaluateConsoleCalls({
        calls: [
          { level: "warn", message: "w" },
          { level: "warn", message: "w" },
        ],
        expectations: [warnExpectation("w", 1, 1)],
      }),
    ).toEqual(["unexpected console.warn: w"]);
  });

  it("is stable for global RegExp patterns", () => {
    const calls = [
      { level: "warn" as const, message: "a" },
      { level: "warn" as const, message: "a" },
    ];
    expect(evaluateConsoleCalls({ calls, expectations: [warnExpectation(/a/g, 2, 2)] })).toEqual([]);
  });
});

describe("guard wiring", () => {
  it("lets a declared warning through without printing it", () => {
    expectConsole("warn", "declared on purpose");
    console.warn("declared on purpose");
  });

  it("accepts React's doubled act() warning under the default range", () => {
    expectConsole("error", /not wrapped in act/);
    console.error("An update to %s inside a test was not wrapped in act(...).", "X");
    console.error("An update to %s inside a test was not wrapped in act(...).", "X");
  });
});
```

Verify: `pnpm install && pnpm --filter @vexcms/test-utils typecheck && pnpm --filter @vexcms/test-utils test`. Then a temporary failure check, deleted after: add `it("x", () => console.warn("stray"))` to `consoleGuard.test.ts`, run, and confirm it fails with `Console guard:\n- unexpected console.warn: stray`; revert.

### Step 2 — product bugs the noise exposed [agent]

- [ ] `packages/react/src/forms/SelectField.tsx`
- [ ] `packages/react/src/fields/relationship/FilledInput.tsx`
- [ ] `packages/core/src/access/resolveFieldPermissions.ts`
- [ ] `packages/core/src/access/resolveFieldPermissions.test.ts`
- [ ] `apps/www/src/vexcms/collections/{pages,posts,policies}.ts`, then regenerate `apps/www/convex/vex.schema.ts`
- [ ] `apps/test` and template collections: check, fix, regenerate
- [ ] `.changeset/console-noise-product-fixes.md`

#### packages/react/src/forms/SelectField.tsx

1 edit. In the `RadioGroup` props, `null` keeps an unselected radio group controlled from its first render:

```tsx
        value={arrayValue[0] ?? null}
```

#### packages/react/src/fields/relationship/FilledInput.tsx

1 edit, in `RelationshipFilledState`'s `Draggable`, so a read-only row is not an active drag item without a handle:

```tsx
            <Draggable key={id} id={id} index={index} isDragDisabled={readOnly}>
```

#### packages/core/src/access/resolveFieldPermissions.ts

1 edit in `warnOnUndeclaredFields`, between the `ALWAYS_READABLE_FIELD_KEYS` block and the `vex_status` comment:

```ts
    // `_creationTime` is a real, gateable field-permission key on EVERY
    // resource (Convex's own creation timestamp, unlike `vex_status` never
    // tied to `versions.drafts`). It is never a `declaredFields` entry, so
    // without this it misfires the "not declared" warning below on every
    // map that legitimately gates it.
    if (key === "_creationTime") continue;
```

#### packages/core/src/access/resolveFieldPermissions.test.ts

Add next to "does not warn on the wildcard key or a declared field". It uses the file's current spy style; Step 3 converts every spy in this file:

```ts
  it("does not warn on a _creationTime key, which is gateable on every resource", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const access = buildAccessWithPosts({
      editor: { posts: { update: () => ({ "*": true, _creationTime: false }) } },
    });
    resolveFieldPermissions({ access, user: { roles: ["editor"] }, data: {}, ...CALL });
    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });
```

#### apps/www/src/vexcms/collections/pages.ts

On the `slug` field (same edit in `posts.ts` and `policies.ts`):

```ts
      index: { name: "by_slug", draftStatus: "both" },
```

Leave the `withIndex: { name: "by_slug", … }` references in the slug validators alone: the logical index name doesn't change. Then regenerate the schema offline with `pnpm --filter www exec vex generate`. If that writes types only and not `convex/vex.schema.ts`, use the repo's schema regenerator instead: `node scripts/regen-template-schema.mjs apps/www`, after checking that its usage accepts an app directory.

#### apps/test and templates

For each of `apps/test/src/vexcms/collections/{posts,pages,editorialFields}.ts`, `packages/create-vexcms/templates/base-nextjs/src/vexcms/collections/posts.ts`, `packages/create-vexcms/templates/marketing-site/src/vexcms/collections/pages.ts` and the `slug` field in `templates/marketing-site/convex/seed.ts` (~`:787`):
1. Is the collection `versions: { drafts: true }`?
2. Is `by_slug` read in a published-only query? Grep the app's `convex/` and `src/` for `getBySlug`/`withIndex: { name: "by_slug"` with no `drafts: true`.
3. Is it also read with `drafts: true`? Then use `"both"`; if only published-only, `true`.

Apply the edit only where 1 and 2 hold. Record each decision as a comment in the step's log line, then regenerate: `node scripts/regen-template-schema.mjs packages/create-vexcms/templates/base-nextjs packages/create-vexcms/templates/marketing-site`, and `apps/test` with the same command used for www.

#### .changeset/console-noise-product-fixes.md

```md
---
"@vexcms/core": patch
"@vexcms/react": patch
---

Fix three warnings that pointed at real defects. A `SelectField` rendered as radios no longer
switches Base UI's radio group from uncontrolled to controlled on the first selection. A
read-only hasMany relationship no longer registers its rows as drag items without a drag handle.
A field-permission map that gates `_creationTime` no longer warns that the field is undeclared.
```

If a template changed, add `"create-vexcms": patch` and the sentence: "Scaffolded versioned collections declare `draftStatus` on their `by_slug` index, so published-only reads by slug no longer fall back to `.filter()`."

Verify: as in spec-tasks Step 2, plus `node scripts/template-diff.mjs --app apps/www` and `node scripts/template-diff.mjs --app apps/test` show no new collection drift.

### Step 3 — guard on the small packages [agent]

- [ ] Wire the guard into `core`, `cli`, `paddle`, `next`, `create-vexcms`, `better-auth`, `file-storage-convex`, `richtext-plate`, `telemetry`
- [ ] Convert console spies; declare intentional warnings
- [ ] `packages/next/src/navigation/useNextNavigationBlocker.test.ts`

**Wiring (each package).** `package.json` `devDependencies`: `"@vexcms/test-utils": "workspace:*"`. `vitest.config.ts`, inside `test`, append the guard after any existing setup file:

```ts
    setupFiles: ["@vexcms/test-utils/setupConsoleGuard"],
```

Then run `pnpm install`.

**Spy conversion.** Files: `core/src/access/{config,hasPermission,pickConvexQueryIndex,resolveAccessCall,resolveFieldPermissions}.test.ts`, `core/src/collections/api/find/server.test.ts`, `core/src/config/loadVexConfigModule.test.ts`, `core/src/server.test.ts`, `core/src/versions/statusQueryConstraint.test.ts`, `cli/src/commands/doctor.test.ts`, `next/src/NextAdminPage.test.ts`. Rules:
- `spy = vi.spyOn(console, L).mockImplementation(…)` + `expect(spy).toHaveBeenCalledWith(expect.stringContaining(S))` + `spy.mockRestore()` becomes `expectConsole(L, S)`, placed before the code that logs, with the spy and restore lines deleted.
- `toHaveBeenCalledTimes(n)` becomes `expectConsole(L, S, { times: n })`.
- `expect(spy).not.toHaveBeenCalled()` → delete the spy, the assertion and the restore. The guard enforces it.
- An assertion on call arguments other than the message (e.g. `mock.calls[0][1]`): keep the check by matching the formatted message (`formatConsoleArgs` joins the arguments with spaces).
- A spy on `console.log`/`console.info`: unguarded, leave as-is.

**Intentional warnings to declare** (beyond the converted spies). Run each package's tests with the guard on; every failure must be either one of these or a Probe Findings item:
- core `get`/`search`/`find` server tests, "system field stripping": `expectConsole("warn", /returns a field not declared on "posts": "vex_status"/)`. After Step 2, `_creationTime` no longer warns.
- core `find/server.test.ts` versioned status-filtering fixture: `expectConsole("warn", /read through index "by_slug" for a published-only query/)`.
- core `access.bypass … no access config` (`publish/server.test.ts`, `callbackApi.test.ts`, `assertUniqueAmongPublished.test.ts`, `find/server.test.ts`, `db/prepareEdit.test.ts`): `expectConsole("warn", /access\.bypass was set for/)` in each test that passes `bypass` without an access config.
- core malformed `vex_views` row (`matchDeclaredSavedListViewFilter.test.ts`, `api/listViews/server.test.ts`), core `permission role "ghost" not in roles array` (`fieldPermissions.types.test.ts`), paddle webhook signature, missing-header and db-down tests (`handlePaddleWebhook.test.ts`), create-vexcms `❌ Invalid environment variables` (`__tests__/envMjs.test.ts`): `expectConsole` with the logged message in the test that triggers it. Read the full message from the failure output.
- If a failure isn't covered here or in Probe Findings: stop, investigate, and report it (Out of Scope, last bullet).

#### packages/next/src/navigation/useNextNavigationBlocker.test.ts

In `clickAnchor`, record the outcome after the hook's listeners ran, then cancel jsdom's default navigation. Callers keep reading `event.defaultPrevented` through the returned object:

```ts
function clickAnchor(props: {
  // … existing props unchanged
}): { defaultPrevented: boolean } {
  // … existing anchor creation unchanged
  let defaultPrevented = false;
  const recordAndCancel = (event: Event) => {
    defaultPrevented = event.defaultPrevented;
    // jsdom cannot navigate; letting the default action run logs
    // "Not implemented: navigation" outside any console the tests see.
    event.preventDefault();
  };
  window.addEventListener("click", recordAndCancel);
  try {
    anchor.dispatchEvent(event);
  } finally {
    window.removeEventListener("click", recordAndCancel);
    anchor.remove();
  }
  return { defaultPrevented };
}
```

Adapt to the function's real body: keep its event construction; only the dispatch, record and return change. Every `expect(event.defaultPrevented)` keeps working because callers read the same property name.

Verify: as in spec-tasks Step 3. `--force` output contains no `stderr |` header and no `Not implemented: navigation`.

### Step 4 — guard on `@vexcms/react` [agent]

- [ ] Wiring: `devDependencies` + `setupFiles: ["./src/testing/setup.ts", "@vexcms/test-utils/setupConsoleGuard"]`
- [ ] Test-bug fixes (table)
- [ ] Shared-factory flushes
- [ ] Remaining flagged files
- [ ] Spy conversion
- [ ] `.changeset/react-testing-kit-flushes.md`

**Test-bug fixes:**

| File | Change |
|---|---|
| `src/fields/useNullToggle.test.tsx` | Move each harness's `<form.Field>` render-prop body into a sibling component taking `field` (and whatever it closes over) as props; the render prop returns `<NoteField field={field} … />`. Harnesses: `Harness`, `LoadedNullHarness`, `SwitchableHarness`, `NotNullableHarness`, `OnRestoreHarness`. |
| `src/collections/listView/CollectionListView/CollectionListView.columnsSync.test.tsx` | `testConfig`: add `basePath: "/admin"` (as in the sibling `serverParity` fixture) |
| `src/hooks/useVexListQuery.serverParity.test.tsx` | mocked `queryFn: () => Promise.resolve(null)` |
| `src/fields/upload/Cell.test.tsx` (both bare clients), `src/fields/upload/FilledInput.test.tsx`, `src/collections/listView/savedListViews/SavedListViewTabs/SavedListViewTabs.ssrHydration.test.tsx` | add `queryFn: () => new Promise<never>(() => {})` to `defaultOptions.queries` |
| `src/testing/viewSuite.ts` (the two AdminLayout auth tests rendering with a pending `authPromise`) | make them `async`, render inside `let utils!: RenderResult; await act(async () => { utils = renderView(…) })`, and read assertions from `utils`, mirroring the third auth test |

**Shared factories first** (they cover most files):
- `src/testing/nestedFieldContainer.ts`: the sync tests "starts empty and shows the empty-state message" and "round-trips a seeded value into the container's form state" → `async`, with `await act(async () => {});` right after `renderContainer(...)`, mirroring the existing comment and flush at `:314-318`.
- `src/testing/dataTableSuite.tsx`: every test rendering `DataTable` → `async`, with `await act(async () => {});` after each `render`/`rerender`. This also clears `apps/test`'s 54 ScrollArea warnings.

**Then the remaining files.** Run `pnpm --filter @vexcms/react test`. For each file the guard fails, apply Decision 6's flush rule at the failing render. Prefer an awaited `findBy*`/`waitFor` when the test already asserts the settled state; otherwise use `await act(async () => {})`. Known set: `DataTable.test.tsx`, `MediaLibraryGrid.test.tsx`, `MediaLibraryGrid.errorState.test.tsx`, `CollectionListView.serverParity.test.tsx`, `CollectionListView.peekWidthSync.test.tsx`, `RelationshipDocumentList.test.tsx`, `MediaCollectionListView.test.tsx`, `scroll-area.test.tsx`, `ScrollSection.test.tsx`, `DataTableColumnsMenu.test.tsx`, `MediaPicker.test.tsx`, `upload/Field.test.tsx`, `ListViewPeek.test.tsx`, `ui/JsonEditor.test.tsx`, `CollectionEditView.test.tsx`, `ListViewModifiedControls.test.tsx`, `SavedListViewTabs.test.tsx`, `RelationshipPicker.test.tsx`, `ListViewFilterBuilder.test.tsx`, `ui/tabs.test.tsx`, `fields/bytes/Field.test.tsx`, `useLivePreviewServerUrl.test.tsx`, `useSavedListViewPrefetch.test.ts`, `keyValue/Field.test.tsx`, `ListViewFilterChips.test.tsx`, `relationship/Cell.test.tsx`, `SavedListViewTabs.ssrHydration.test.tsx`, plus any the guard reports.

**Intentional warnings:** `useCanReadField.test.tsx` → `expectConsole("warn", /not declared on "posts": "vex_status"/)` and `/not declared on "posts": "wordCount"/` in the tests that gate them; `ListViewFilterChips.test.tsx` "hides a chip for the synthetic vex_status field when unreadable" → `/not declared on ".*": "vex_status"/`.

**Spy conversion** (same rules as Step 3): `CollectionEditView`, `VexConfigContext`, `DocumentEditActionsMenu`, `DocumentEditSlotOutlet`, `upload/Field`, `MediaCollectionEditView`, `ComponentErrorBoundary`, `SlotOutlet`, `SlotOverrideOutlet`, `resolveFieldCellComponent`, `resolveFieldComponent`, `ui/Icon`, `ui/sidebar` tests. Leave **`src/testing/fieldInputContract.ts` and `src/testing/ssrHydration.ts`** alone. They're the published kit and must work without the guard in user projects. Confirm their spies don't trip the tampering check: if they spy and restore inside a test, change them to capture through a wrapper that saves and reinstates the previous `console.error` rather than calling `mockRestore()`, so they work with or without the guard.

#### .changeset/react-testing-kit-flushes.md

```md
---
"@vexcms/react": patch
---

`@vexcms/react/testing`: the nested-container, data-table and admin-layout suites now await
their renders, so suites run in your project no longer print React `act()` warnings from Base
UI's deferred measurements or a suspended layout.
```

Verify: as in spec-tasks Step 4. `pnpm --filter @vexcms/react exec vitest run --reporter=verbose 2>&1 | grep -c "stderr |"` prints `0`.

### Step 5 — guard on `apps/test` and `apps/www` [agent]

- [ ] `apps/test`: devDependency; `setupFiles: ["./src/testing/setup.ts", "@vexcms/test-utils/setupConsoleGuard"]`
- [ ] `apps/www`: devDependency; guard in **both** projects: `app` → `["@vexcms/react/testing", "@vexcms/test-utils/setupConsoleGuard"]`, `convex` → `setupFiles: ["@vexcms/test-utils/setupConsoleGuard"]`
- [ ] www intentional logs
- [ ] `apps/www/src/components/RichTextContent.test.tsx`

**www intentional logs:**
- `convex/founding/webhook.test.ts`: convert its 4 spies; declare `paddle webhook: signature verification failed`, `Founding checkout is not configured`, `founding email fetch failed for` (attempt retries and final failure, with `times` from the test's retry count) in the tests that trigger them.
- `convex/telemetry/deriveTelemetryProject.test.ts` "returns undefined instead of throwing on malformed config": `expectConsole("error", /Cannot read properties of null \(reading 'map'\)/)`.
- `src/app/@policy/error.test.tsx`: convert its spy.
- The `by_slug` draftStatus warnings must be gone after Step 2; do not declare them.

#### apps/www/src/components/RichTextContent.test.tsx

`fireEvent.click` returns `!defaultPrevented` after dispatch. Record the outcome in a window listener and cancel the navigation so jsdom stays quiet. Add at file top:

```ts
/**
 * Clicks `anchor` and reports whether the component prevented the default
 * action, then cancels it, since jsdom cannot navigate and logs "Not
 * implemented: navigation" outside the console.
 */
function clickAndReport(anchor: Element, init: MouseEventInit): { defaultPrevented: boolean } {
  let defaultPrevented = false
  const recordAndCancel = (event: Event) => {
    defaultPrevented = event.defaultPrevented
    event.preventDefault()
  }
  window.addEventListener("click", recordAndCancel)
  try {
    fireEvent.click(anchor, init)
  } finally {
    window.removeEventListener("click", recordAndCancel)
  }
  return { defaultPrevented }
}
```

Replace each `const event = fireEvent.click(anchor, …)` with `const { defaultPrevented } = clickAndReport(anchor, …)`, and each assertion on the returned boolean with the equivalent on `defaultPrevented` (`fireEvent.click` returned `!defaultPrevented`, so invert carefully). Bare `fireEvent.click(…)` calls whose result is unused become `clickAndReport(…)`. (www's style: no semicolons.)

Verify: as in spec-tasks Step 5, with `--reporter=verbose` showing no `stderr |` blocks.

### Step 6 — standards, docs, full gate [agent]

- [ ] `.agent/docs/standards/testing/test-structure.md`
- [ ] `harness struct`, `harness sync`
- [ ] Full gate

#### .agent/docs/standards/testing/test-structure.md

Widen `applies_to` with `"packages/*/src/testing/**"`, `"apps/*/src/**/*.test.ts"`, `"apps/*/src/**/*.test.tsx"`, `"apps/*/convex/**/*.test.ts"`, `"packages/*/vitest.config.ts"` (keep existing), `"apps/*/vitest.config.ts"`. Append:

```markdown
- **Console guard (every workspace).** `@vexcms/test-utils/setupConsoleGuard` fails any test that
  writes a `console.error`/`console.warn` it didn't declare. Declare intended output with
  `expectConsole(level, pattern, { times? })` from `@vexcms/test-utils/consoleGuard`; the
  declaration also asserts the output happened. Never `vi.spyOn(console, "error" | "warn")`: it
  replaces the guard's capture, and the guard fails the test. "Logs nothing" needs no assertion.
  New workspaces add the devDependency and the `setupFiles` entry.
- **Await what settles after render.** A test rendering something that updates state after a
  microtask (Base UI ScrollArea/Accordion/portals, Suspense via `useSuspenseQuery`) awaits it:
  an awaited `findBy*`/`waitFor` on the settled state, or `await act(async () => {})` right after
  the render. Never patch `queueMicrotask`/timers globally; it breaks Base UI focus handling.
- **jsdom can't navigate.** A test that lets an anchor click through records
  `event.defaultPrevented` in a `window` click listener and then calls `preventDefault()`; jsdom's
  "Not implemented: navigation" bypasses the console guard.
```

Verify: commit-checklist "Must pass" items, and `pnpm turbo run test --force 2>&1 | grep -c "stderr |"` prints `0`.

### Step 7 — Live in-browser verification [agent]

Against the developer's running `apps/test` (`:3020`) and `apps/www`. Never start servers.

- [ ] A `display: "radio"` select field: none is configured today, so check it through the `SelectField` test harness in the browser-backed run, or the docs example if one exists. Record ☐ with that reason if there's no live surface.
- [ ] A read-only hasMany relationship (open a document as a role without update on it, or a field with `admin.readOnly`): rows render, there's no drag affordance, and the console has no `@hello-pangea/dnd` message.
- [ ] www `/`, one post, and `/privacy` render (published reads through `by_slug`).

Verify: browser tool screenshots plus console messages.

### Step 8 — Manual checklist [agent]

Write `manual-checklist.md` from the code as built, covering:
- `pnpm turbo run test --force` output contains no `stderr |` block and no `Not implemented: navigation`
- Add `console.warn("stray")` to any test: it fails with `Console guard: … unexpected console.warn: stray`; adding `expectConsole("warn", "stray")` makes it pass; deleting the `console.warn` while keeping the declaration fails with `expected console.warn matching stray`
- A test that keeps a `vi.spyOn(console, "warn")` fails with the "replaced, re-mocked or restored" message
- Radio select, read-only relationship, and www slug pages (Step 7 rows)

## As built (sync-spec, 2026-12-07)

Deviations from the plan above, all verified by the full gate:

1. **The guard checks in `onTestFinished`, not `afterEach`** (code block above is current). A throwing `afterEach` stops the hooks queued after it (vitest runs them LIFO), which skipped Testing Library's auto-`cleanup` and leaked the DOM into the next test (seen as "expected 2 inputs, got 10").
2. **`@vexcms/test-utils` has `version: "0.0.0"`, `types: ["node"]` + `@types/node`, and is listed in `.changeset/config.json` `ignore`**, mirroring `@vexcms/tsconfig`. Without a version, `pnpm pack` can't rewrite the `workspace:*` devDependency and the packed-manifest and scaffold checks fail.
3. **`@vexcms/react/testing` setup stubs `HTMLCanvasElement.prototype.getContext` → `null`** when the `canvas` package can't be resolved: axe-core's ligature probe made jsdom print "Not implemented" on every a11y test, outside the guard. Same axe outcome; real canvas kept when installed.
4. **Base-nextjs `posts.by_slug` uses `"both"`** to mirror `apps/test` (its source); marketing-site `vex.schema.ts` twins were added by hand (the regen script must not run on the overlay).
5. **Blanket `vi.restoreAllMocks()` was replaced with targeted `mockRestore()`** in every file that used it (it restores the guard's spies too); warn-once tests keep `{ times: 1 }` where they asserted it and use `{ min: 0, max: 1 }` where the old spy asserted nothing.
6. **Extra react fixes beyond the table:** `ssrHydration.ts` unmount wrapped in `act`; `multi-select.test.tsx` imports `act` from Testing Library; `viewSuite.ts` hidden-section assertion is now `not.toBeVisible()` (React `Activity` keeps it mounted once flushed); `mediaSuite.tsx` splits `seedGrid`/`mountGrid` so pending-state tests assert with no `await` after mount; a third `nestedFieldContainer.ts` test needed the flush.
7. **Playground (`apps/test`):** `fields.statusRadio` (`admin.display: "radio"`) and `fields.relatedUsersReadOnly` (hasMany, `admin.readOnly`), the latter filled by a fill-if-missing fixture in `convex/seed.ts` (drafts via `saveDraft`). Step 7 rows 6 and 8 were verified there.
8. **`src/ui/select.test.tsx` flake (polish):** it failed at random, alone or not, because Base UI moves focus into the popup a tick after the listbox mounts and an arrow key pressed before that is lost. The test now waits for the popup to take focus (0/25 isolated failures after, 2/6 before).
9. **Polish fixes:** the canvas check resolves `canvas` from the consumer's project root first and loads `node:module` through `process.getBuiltinModule`; `statusQueryConstraint.ts` exports `_resetStatusQueryWarningsForTests` so its dedup tests assert exact counts; the webhook over-cap test routes its fetch mock so it no longer depends on the email retry count; `@vexcms/test-utils/jsdomNavigation` (`reportClickDefault`) replaces the two copied navigation helpers; the `_creationTime` playground surface is the existing `user` role's `siteSettings` map.

## Verification

Run Step 6's full gate and the quiet-output check. Then the developer runs `manual-checklist.md`.
