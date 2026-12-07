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

# 2026-12-06-remove-dead-types-and-files — Spec

## Overview

Resolves GitHub issue #55 and closes #56 without code. #55's two "duplicate" type pairs are each one live type next to a dead one: the dead ones get deleted, nothing gets renamed. A structural scan of every package found the same class elsewhere. The confirmed dead files and one accidental props duplicate are in scope; the deliberate duplicates are left alone. Nothing here is public API. Runtime bundles don't change either: none of the deleted files is imported from any package entry, so they were already tree-shaken out. The only shipped effect is fewer unused files in the `dist/` of `@vexcms/core`, `@vexcms/react` and `@vexcms/next`.

The one-off scan that found all this becomes a repeatable `bundle-review` skill (Steps 5–8). It audits everything that decides what a consumer installs and bundles, tracks the measurements between runs, and ends each run by applying minor fixes or proposing a dev-spec.

## Design Decisions

1. **Delete instead of rename.** Each pair in #55 is one live type plus one dead one: `DraggableContextValue` lives in `ui/dnd/context.ts`, which nothing imports, and `CreateMediaDocumentClientArgs` is never referenced. Renaming a dead type would keep dead code under a new name.
2. **Keep `VexMediaCreateMediaDocumentArgs` and `DragHandleContextValue`.** They are the live names. The media one belongs to the `VexMedia<Fn>Args`/`Return` family that `vexConvexApi` uses, and the dnd one is already exported from `@vexcms/react/admin`.
3. **Drop the whole media client-args family, not just the one #55 names.** The 6 `*ClientArgs` interfaces (`GenerateUploadUrl`, `CreateMediaDocument`, `DeleteMedia`, `GetUrl`, `ListMedia`, `SearchMedia`) and the 2 bases `GenericMediaMutationClientParams` and `GenericMediaQueryClientParams` have no importers. They copy the collections API's client-args pattern, but the media API never got client wrappers. The collections `Generic*ClientParams` they extend stay, because `collections/api/networkQuery.ts` uses them.
4. **Merge `AccessDeniedChipProps` into one `AccessDeniedProps`.** Both live in the same file, have identical members, and describe the same denial for two layouts. The name follows the "code area, then thing" rule (`naming-conventions.md`). Neither name is exported from a package entry (`access/index.ts` exports only the components), so nothing outside the file changes.
5. **Leave the deliberate duplicates alone.** Each has a documented reason or follows a per-component pattern: `GenericBlockItem` (redeclared so `forms/` never imports core block types), `VexDocumentShape` (`VexDocument` without the index signature, kept `Omit`-safe), `TextFieldProps`/`EmailFieldProps` (one props type per app-form field), and the three `*ActionProps`.
6. **Delete barrels that no file imports.** `core/src/db/index.ts`, `next/src/navigation/index.ts`, `react/src/collections/listView/index.ts`, `react/src/revalidate/index.ts`, `react/src/utils/index.ts`. `core` and `react` build every source file as its own module (`listModuleEntries`), so each one ships a dead `dist/**/index.js`. Every consumer imports the leaf modules directly.
7. **Delete `ui/pagination.tsx` and its test.** It's the shadcn pagination primitive. `ui/index.ts` never re-exports it and no component uses it; the admin list view paginates through its own controls.
8. **Patch changeset for `@vexcms/core`, `@vexcms/react` and `@vexcms/next`.** The commit checklist requires one for any change to a published package. The tarballs change even though the API doesn't.
9. **#56 closes with no code.** Starlight already fails the build when a sidebar `slug` has no page (`@astrojs/starlight/dist/utils/navigation.js:84`), and `starlight-llms-txt` reads every non-draft page from the docs collection, not from the sidebar (`starlight-llms-txt/generator.ts:30`). So a sidebar page can't be missing from `llms-full.txt`, and `llms.txt` itself lists only the documentation sets, never individual pages.
10. **No CI check.** This is a one-time cleanup, per the developer. Regressions are caught by running the `bundle-review` skill on demand.
11. **`bundle-review` mirrors `security-review`.** Same layout: `SKILL.md`, `references/`, `scripts/*.mjs` with `node:test` tests, dated reports plus a ledger under `.agent/docs/bundle/`, and a `pending`/`record` ledger CLI. A finding reviewed once stays quiet until it changes, and metrics are compared against the last recorded run.
12. **Two scripts, split by whether a build is needed.** `scan.mjs` is static: one TypeScript program over `packages/*/src`, run in seconds, no build. `measure.mjs` reads the built packages: `npm pack --dry-run` tarballs, the import-cost fixtures, the `next analyze` routes (opt-in with `--site`, because it needs the apps' env), and installed dependency closures. Both print JSON that `ledger.mjs` consumes.
13. **Seven analyses.** Dead code (unreachable files, unused exports), duplicate shapes, tarball contents, the client boundary (the per-module `"use client"` rule and what the package root reaches), `sideEffects` accuracy, consumer bundle bytes, and dependency weight. The install-footprint scaffold measurement is excluded: it needs the network and takes minutes.
14. **Entry points come from `package.json`, not tsup.** Reachability roots are each `exports` target (its `source` condition, else each `.js` condition mapped from `dist/` back to `src/`) plus each `bin`. This also covers `cli`, `create-vexcms` and `richtext-plate`, which declare no `source` condition; their absence is what produced false positives in the one-off scan. A file reached only from tests is reported with `testOnly: true`, because `listModuleEntries` packages still build and ship it.
15. **Verdicts `fix` / `spec` / `keep`.** `keep` requires a written reason, which is how the deliberate duplicates from Decision 5 stay quiet. `fix` means minor enough to apply in the run itself. `spec` means the run seeds a dev-spec.
16. **"Minor enough to apply" is a fixed rule, not a judgment call.** It applies when every condition holds: no public export removed or renamed, no runtime behavior change, ≤10 files, and the CI gate covers it. Anything else becomes `spec`. Even minor fixes are shown as a change set and applied only after the developer approves (AGENTS.md: surface cascade impacts before writing).
17. **`check-import-cost.mjs` exports `buildFixture`.** `measure.mjs` reuses the gate's own esbuild setup instead of copying it, so the skill and CI always measure the same thing.

## Out of Scope

- The deliberate duplicates in Decision 5.
- Extracting the duplicated `Requires resource/action` tooltip-text logic that `AccessDeniedItemRow` and `AccessDeniedChip` share. Only the props type is in scope.
- The media server-args family (`*ServerArgs`), which is in use.
- A CI check for unreachable files or duplicate types; the skill is run on demand.
- The install-footprint measurement (scaffolding a project and measuring `node_modules`).
- Fixing anything the skill's first run finds beyond recording its baseline (Step 8). New fixes go through the skill's own fix-or-spec flow.
- An orphan-page check for `apps/docs` (a page missing from the sidebar).
- Code changes to `packages/cli`, `create-vexcms` and `richtext-plate`. The one-off scan flagged them only because their entry points aren't declared through `exports.source`; Decision 14 fixes that in the skill.

## Implementation

### Step 1 — core: drop the unused media client-args family and the `db` barrel [agent]

- [ ] `packages/core/src/media/api/types.ts`
- [ ] Delete `packages/core/src/db/index.ts`

#### packages/core/src/media/api/types.ts

5 edits; everything not shown is unchanged.

**1 — imports.** Remove `GenericMutationClientParams` and `GenericQueryClientParams` from the `../../collections/api/types` import. Only the two server params stay:

```ts
import type {
  GenericMutationServerParams,
  GenericQueryServerParams,
} from "../../collections/api/types";
```

**2 — section comment.** Replace the paragraph under `// ── Generic media args base types`:

```ts
// ── Generic media args base types ──────────────────────────────────────────
//
// Every server-side media API function's args interface extends one of these
// two types. They factor out `ctx`, `auth` and `config` so per-function args
// interfaces only carry their unique fields.
```

**3 — delete `GenericMediaMutationClientParams`** and its JSDoc block, including the `CreateMediaDocumentClientArgs` `@example`.

**4 — delete `GenericMediaQueryClientParams`** and its JSDoc block, including the `GetUrlClientArgs` `@example`.

**5 — delete the `// ── Per-function client args` section**: its heading comment and all 6 interfaces under it (`GenerateUploadUrlClientArgs`, `CreateMediaDocumentClientArgs`, `DeleteMediaClientArgs`, `GetUrlClientArgs`, `ListMediaClientArgs`, `SearchMediaClientArgs`). The `VexMedia*Args`/`Return` block after it stays.

Verify: `pnpm --filter @vexcms/core typecheck && pnpm --filter @vexcms/core build`

### Step 2 — next: drop the `navigation` barrel [agent]

- [ ] Delete `packages/next/src/navigation/index.ts`

Verify: `pnpm --filter @vexcms/next typecheck && pnpm --filter @vexcms/next build`

### Step 3 — react: delete dead files, merge the AccessDenied props [agent]

- [ ] Delete `packages/react/src/ui/dnd/context.ts`
- [ ] Delete `packages/react/src/ui/pagination.tsx` and `packages/react/src/ui/pagination.test.tsx`
- [ ] Delete `packages/react/src/collections/listView/index.ts`, `packages/react/src/revalidate/index.ts`, `packages/react/src/utils/index.ts`
- [ ] `packages/react/src/access/AccessDeniedItemRow.tsx`

#### packages/react/src/access/AccessDeniedItemRow.tsx

3 edits; everything not shown is unchanged.

**1 — rename `AccessDeniedItemRowProps` to `AccessDeniedProps`** and widen its JSDoc and member docs to cover both components:

```tsx
/** Props for {@link AccessDeniedItemRow} and {@link AccessDeniedChip}. */
export interface AccessDeniedProps {
  /** The denied permission's subject, from `VexAccessError.resource` / `HiddenDocument.resource`. */
  resource: string;
  /** The denied permission's action, from `VexAccessError.action` / `HiddenDocument.action`. */
  action: string;
  /** The denied field, when the denial is field-scoped (`VexAccessError.field`). */
  field?: string;
  /** Label for the hidden item — the target collection's singular label. */
  label: string;
}
```

**2 — `AccessDeniedItemRow`**: change `@param props - See {@link AccessDeniedItemRowProps}.` to `{@link AccessDeniedProps}`, and change the parameter annotation to `: AccessDeniedProps`.

**3 — delete `AccessDeniedChipProps`** and its JSDoc. In `AccessDeniedChip`, change the `@param` link and the parameter annotation to `AccessDeniedProps`.

Verify: `pnpm --filter @vexcms/react typecheck && pnpm --filter @vexcms/react exec vitest run src/access src/fields/relationship src/fields/upload src/ui/dnd && node scripts/check-import-cost.mjs`

### Step 4 — changeset, backlog, full gate [agent]

- [ ] `.changeset/remove-dead-internal-modules.md`
- [ ] `.agent/docs/product/backlog.md`
- [ ] Full CI gate green

#### .changeset/remove-dead-internal-modules.md

```md
---
"@vexcms/core": patch
"@vexcms/react": patch
"@vexcms/next": patch
---

Remove internal modules nothing imported: unused media client-args types in `@vexcms/core`, an
orphaned drag-and-drop context and pagination primitive in `@vexcms/react`, and leftover barrel
files in all three packages. No public export changes; the published packages ship fewer files.
```

#### .agent/docs/product/backlog.md

Delete the `## Collapse pre-existing duplicate types` section, through and including the `---` after it. Its third pair, `FrameworkProps`/`FrameworkComponents`, no longer exists.

Verify: every `run:` step of `.github/workflows/ci.yml` in file order (install, Build Packages, Check Import Cost, Site Bundle Budget, Generate www Route Types, Typecheck Packages, Test Packages, Lint, Check Packed Manifests, and Check Packed Manifests with `--packed`).

### Step 5 — bundle-review: static scan script [agent]

- [ ] `.agent/skills/bundle-review/scripts/scan.mjs`
- [ ] `.agent/skills/bundle-review/scripts/scan.test.mjs`

#### .agent/skills/bundle-review/scripts/scan.mjs

```js
#!/usr/bin/env node
/**
 * Static half of the `bundle-review` skill. Builds one TypeScript program
 * over every `packages/*` source file and reports what decides what a
 * consumer installs and bundles, without building anything:
 *
 * - `unreachable-file`: a source file no package entry (`exports`, `bin`)
 *   reaches through relative imports; `testOnly` when only tests reach it.
 * - `unused-export`: an exported declaration in a reachable file that no
 *   public entry exposes and no non-test file references.
 * - `duplicate-shape`: two or more exported, non-generic object types with
 *   the same flattened members (`auth?`/`ctx?: never` discriminators ignored).
 * - `client-directive-missing` / `client-directive-extra`: in a per-module
 *   package (tsup `listModuleEntries` and at least one `"use client"`
 *   module), a module the client rule of `standards/tooling/tsup-and-exports.md`
 *   covers without the directive, or a server module or entry barrel with it.
 * - `root-client-reach`: a `"use client"` module the package root (`.`)
 *   reaches through value imports, i.e. a client reference every Server
 *   Component importing the root registers.
 * - `side-effect-dropped`: a bare `import "x"` of a module its package
 *   declares side-effect-free, so a bundler drops the import.
 * - `side-effect-undeclared`: a module with a top-level effect statement its
 *   package declares side-effect-free.
 * - `side-effects-unset`: a published package without a `sideEffects` field.
 * - `dep-undeclared` / `dep-unused` / `dep-test-only` / `dep-type-only`: a
 *   published package's `dependencies` against the bare imports of its source.
 *
 * Usage: `node scan.mjs [--root <repo>]` prints `{ packages, findings }` as
 * JSON; every finding carries a stable `id` the ledger keys on. Exit codes:
 * `0` ok, `1` bad arguments.
 */

import fs from "node:fs";
import path from "node:path";
import { builtinModules } from "node:module";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import ts from "typescript";

const TEST_FILE = /\.(test|spec|typecheck)\.tsx?$/;
const SERVER_DIR = /(^|\/)server\//;
const BUILTINS = new Set(builtinModules);
const COMPILER_OPTIONS = {
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2022,
  customConditions: ["source"],
  strict: true,
  skipLibCheck: true,
  noEmit: true,
};

const toPosix = (file) => file.split(path.sep).join("/");
const escapeRegex = (text) => text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
const packageNameOf = (specifier) =>
  specifier.startsWith("@") ? specifier.split("/").slice(0, 2).join("/") : specifier.split("/")[0];

/**
 * Lists every workspace package under `packages/` that has a `src/` directory.
 *
 * @param {{ root: string }} props
 * @returns {Array<{ dir: string, manifest: Record<string, any>, tsupConfig: string }>}
 *   one entry per package, sorted by directory name; `tsupConfig` is the
 *   text of `tsup.config.ts`, or `""` when there is none.
 */
export function listPackages(props) {
  const packagesDir = path.join(props.root, "packages");
  return fs
    .readdirSync(packagesDir)
    .sort()
    .map((name) => path.join(packagesDir, name))
    .filter((dir) => fs.existsSync(path.join(dir, "package.json")) && fs.existsSync(path.join(dir, "src")))
    .map((dir) => {
      const tsupPath = path.join(dir, "tsup.config.ts");
      return {
        dir,
        manifest: JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")),
        tsupConfig: fs.existsSync(tsupPath) ? fs.readFileSync(tsupPath, "utf8") : "",
      };
    });
}

/**
 * Maps a `./dist/<path>.js` target back to the `src/<path>.ts(x)` it is built from.
 *
 * @param {{ dir: string, target: string }} props - `dir` is the package directory.
 * @returns {string | null} The absolute source path, or `null` when no source file exists.
 */
export function distToSource(props) {
  const match = /^(?:\.\/)?dist\/(.+)\.js$/.exec(props.target);
  if (!match) return null;
  for (const extension of [".ts", ".tsx"]) {
    const file = path.join(props.dir, "src", match[1] + extension);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

/**
 * Resolves a package's entry files from its manifest.
 *
 * @param {{ dir: string, manifest: Record<string, any> }} props
 * @returns {{ public: Map<string, string[]>, bin: string[] }} `public` maps
 *   each `exports` subpath to its source files (the `source` condition, else
 *   every `.js` condition mapped back to `src/`); `bin` holds each `bin`
 *   target mapped the same way.
 */
export function packageEntries(props) {
  const { dir, manifest } = props;
  const toSource = (target) => (target.startsWith("./src/") ? path.join(dir, target) : distToSource({ dir, target }));
  const publicEntries = new Map();
  for (const [subpath, value] of Object.entries(manifest.exports ?? {})) {
    if (typeof value !== "object" || value === null) continue;
    const targets = value.source
      ? [value.source]
      : Object.values(value).filter((target) => typeof target === "string" && target.endsWith(".js"));
    const files = [...new Set(targets.map(toSource).filter(Boolean))];
    if (files.length > 0) publicEntries.set(subpath, files);
  }
  const binTargets = typeof manifest.bin === "string" ? [manifest.bin] : Object.values(manifest.bin ?? {});
  return { public: publicEntries, bin: binTargets.map(toSource).filter(Boolean) };
}

/**
 * Whether a package's `sideEffects` field marks a file as effectful, with
 * webpack's semantics: absent or `true` marks everything, `false` nothing,
 * and a pattern without `/` matches the basename. Patterns are tested against
 * both the `./src/` path and its built `./dist/` path.
 *
 * @param {{ sideEffects: boolean | string[] | undefined, dir: string, file: string }} props
 * @returns {boolean}
 */
export function declaresSideEffects(props) {
  const { sideEffects, dir, file } = props;
  if (sideEffects === undefined || sideEffects === true) return true;
  if (sideEffects === false) return false;
  const sourcePath = `./${toPosix(path.relative(dir, file))}`;
  const distPath = sourcePath.replace(/^\.\/src\//, "./dist/").replace(/\.tsx?$/, ".js");
  return sideEffects.some((pattern) => {
    const regex = new RegExp(
      `^${pattern.split("**").map((part) => part.split("*").map(escapeRegex).join("[^/]*")).join(".*")}$`,
    );
    const candidates = pattern.includes("/") ? [sourcePath, distPath] : [path.basename(sourcePath), path.basename(distPath)];
    return candidates.some((candidate) => regex.test(candidate));
  });
}

/**
 * The client rule of `standards/tooling/tsup-and-exports.md`: a `.tsx`
 * module outside `server/`, a `use*.ts` hook, or a module calling
 * `createContext` needs its own `"use client"` directive.
 *
 * @param {{ srcRelative: string, text: string }} props - `srcRelative` is the path under `src/`.
 * @returns {boolean}
 */
export function needsClientDirective(props) {
  const { srcRelative, text } = props;
  if (SERVER_DIR.test(srcRelative)) return false;
  return srcRelative.endsWith(".tsx") || /(^|\/)use[A-Z][^/]*\.ts$/.test(srcRelative) || /\bcreateContext\s*[<(]/.test(text);
}

function listSourceFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== "dist") files.push(...listSourceFiles(full));
    } else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts")) {
      files.push(full);
    }
  }
  return files;
}

function hasClientDirective(sourceFile) {
  const first = sourceFile.statements[0];
  return Boolean(
    first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === "use client",
  );
}

function isTypeOnlyReference(statement) {
  if (ts.isExportDeclaration(statement)) return statement.isTypeOnly;
  const clause = statement.importClause;
  if (!clause) return false;
  if (clause.isTypeOnly) return true;
  const named = clause.namedBindings;
  return Boolean(
    !clause.name && named && ts.isNamedImports(named) && named.elements.length > 0 && named.elements.every((element) => element.isTypeOnly),
  );
}

function isTopLevelEffect(statement) {
  if (ts.isExpressionStatement(statement)) return !ts.isStringLiteral(statement.expression);
  return ts.isIfStatement(statement) || ts.isForStatement(statement) || ts.isForOfStatement(statement) || ts.isTryStatement(statement);
}

/**
 * A file's module references: relative ones resolved to files (`edges`) and
 * bare package ones (`externals`). `bare` marks an `import "x"` with no bindings.
 */
function moduleReferences(sourceFile) {
  const edges = [];
  const externals = [];
  const add = (specifier, typeOnly, bare) => {
    if (specifier.startsWith(".")) {
      const target = specifier.endsWith(".css")
        ? path.resolve(path.dirname(sourceFile.fileName), specifier)
        : ts.resolveModuleName(specifier, sourceFile.fileName, COMPILER_OPTIONS, ts.sys).resolvedModule?.resolvedFileName;
      if (target) edges.push({ target: path.resolve(target), typeOnly, bare });
    } else if (!specifier.startsWith("node:") && !BUILTINS.has(specifier)) {
      externals.push({ name: packageNameOf(specifier), typeOnly, bare });
    }
  };
  for (const statement of sourceFile.statements) {
    const isReference = ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement);
    if (isReference && statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) {
      add(statement.moduleSpecifier.text, isTypeOnlyReference(statement), ts.isImportDeclaration(statement) && !statement.importClause);
    }
  }
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      add(node.arguments[0].text, false, false);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return { edges, externals };
}

function reach(props) {
  const { roots, references, valueOnly = false } = props;
  const seen = new Set();
  const queue = [...roots];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const edge of references.get(file)?.edges ?? []) {
      if (!(valueOnly && edge.typeOnly)) queue.push(edge.target);
    }
  }
  return seen;
}

/**
 * Runs every static analysis over the workspace.
 *
 * @param {{ root: string }} props - The repository root.
 * @returns {{ packages: object[], findings: object[] }} findings sorted by `id`.
 */
export function scanWorkspace(props) {
  const root = fs.realpathSync(props.root);
  const packages = listPackages({ root }).map((pkg) => ({
    ...pkg,
    entries: packageEntries(pkg),
    files: listSourceFiles(path.join(pkg.dir, "src")),
  }));
  const allFiles = packages.flatMap((pkg) => pkg.files);
  const program = ts.createProgram(allFiles, COMPILER_OPTIONS);
  const checker = program.getTypeChecker();
  const rel = (file) => toPosix(path.relative(root, file));
  const ownerOf = (file) => packages.find((pkg) => file.startsWith(pkg.dir + path.sep));
  const isTest = (file) => TEST_FILE.test(file);
  const references = new Map(allFiles.map((file) => [file, moduleReferences(program.getSourceFile(file))]));
  const findings = new Map();
  const report = (finding) => findings.set(finding.id, finding);

  // ── Reachability ──────────────────────────────────────────────────────────
  const publicRoots = packages.flatMap((pkg) => [...pkg.entries.public.values()].flat());
  const prodReach = reach({ roots: [...publicRoots, ...packages.flatMap((pkg) => pkg.entries.bin)], references });
  const testReach = reach({ roots: allFiles.filter(isTest), references });
  const prodFiles = allFiles.filter((file) => prodReach.has(file) && !isTest(file));
  for (const file of allFiles) {
    if (isTest(file) || prodReach.has(file)) continue;
    report({
      kind: "unreachable-file",
      id: `unreachable-file:${rel(file)}`,
      package: ownerOf(file).manifest.name,
      file: rel(file),
      testOnly: testReach.has(file),
    });
  }

  // ── Unused exports ────────────────────────────────────────────────────────
  const normalize = (symbol) =>
    checker.getExportSymbolOfSymbol(symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol);
  const publicSymbols = new Set();
  for (const file of publicRoots) {
    const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(file));
    for (const symbol of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) publicSymbols.add(normalize(symbol));
  }
  const collectReferences = (files) => {
    const used = new Set();
    for (const file of files) {
      const visit = (node) => {
        if (ts.isIdentifier(node) && !ts.isExportSpecifier(node.parent)) {
          const symbol = checker.getSymbolAtLocation(node);
          const isOwnName = symbol?.declarations?.some((declaration) => ts.getNameOfDeclaration(declaration) === node);
          if (symbol && !isOwnName) used.add(normalize(symbol));
        }
        ts.forEachChild(node, visit);
      };
      visit(program.getSourceFile(file));
    }
    return used;
  };
  const used = collectReferences(prodFiles);
  const usedByTests = collectReferences(allFiles.filter(isTest));
  for (const file of prodFiles) {
    const sourceFile = program.getSourceFile(file);
    const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
    for (const exported of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) {
      const symbol = normalize(exported);
      if (symbol.declarations?.[0]?.getSourceFile() !== sourceFile || publicSymbols.has(symbol) || used.has(symbol)) continue;
      report({
        kind: "unused-export",
        id: `unused-export:${rel(file)}#${exported.getName()}`,
        package: ownerOf(file).manifest.name,
        file: rel(file),
        symbol: exported.getName(),
        testOnly: usedByTests.has(symbol),
      });
    }
  }

  // ── Duplicate shapes ──────────────────────────────────────────────────────
  const shapes = new Map();
  for (const file of prodFiles) {
    const sourceFile = program.getSourceFile(file);
    for (const node of sourceFile.statements) {
      const isShape = ts.isInterfaceDeclaration(node) || (ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type));
      if (!isShape || node.typeParameters?.length || !(ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export)) continue;
      const members = checker
        .getPropertiesOfType(checker.getTypeAtLocation(node.name))
        .map((property) => {
          const optional = property.flags & ts.SymbolFlags.Optional ? "?" : "";
          const type = checker.typeToString(checker.getTypeOfSymbolAtLocation(property, node), undefined, ts.TypeFormatFlags.NoTruncation);
          return `${property.getName()}${optional}:${type}`;
        })
        .filter((member) => !/^(auth|ctx)\?:(never|undefined)$/.test(member))
        .sort();
      if (members.length < 2) continue;
      const key = members.join("; ");
      const symbol = checker.getSymbolAtLocation(node.name);
      shapes.set(key, [
        ...(shapes.get(key) ?? []),
        {
          name: node.name.text,
          at: `${rel(file)}:${sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1}`,
          public: symbol ? publicSymbols.has(normalize(symbol)) : false,
        },
      ]);
    }
  }
  for (const [shape, members] of shapes) {
    const names = [...new Set(members.map((member) => member.name))].sort();
    if (names.length < 2) continue;
    report({ kind: "duplicate-shape", id: `duplicate-shape:${names.join("+")}`, shape, members });
  }

  // ── Client boundary ───────────────────────────────────────────────────────
  for (const pkg of packages) {
    const sourceFiles = pkg.files.filter((file) => !isTest(file)).map((file) => program.getSourceFile(file));
    if (!pkg.tsupConfig.includes("listModuleEntries") || !sourceFiles.some(hasClientDirective)) continue;
    const entryFiles = new Set([...pkg.entries.public.values()].flat());
    for (const sourceFile of sourceFiles) {
      const file = path.resolve(sourceFile.fileName);
      if (!prodReach.has(file)) continue;
      const srcRelative = toPosix(path.relative(path.join(pkg.dir, "src"), file));
      const isBarrel =
        entryFiles.has(file) &&
        sourceFile.statements.every(
          (statement) =>
            ts.isExportDeclaration(statement) ||
            ts.isImportDeclaration(statement) ||
            (ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression)),
        );
      const has = hasClientDirective(sourceFile);
      if (!has && !isBarrel && needsClientDirective({ srcRelative, text: sourceFile.text })) {
        report({ kind: "client-directive-missing", id: `client-directive-missing:${rel(file)}`, package: pkg.manifest.name, file: rel(file) });
      }
      if (has && (isBarrel || SERVER_DIR.test(srcRelative))) {
        report({ kind: "client-directive-extra", id: `client-directive-extra:${rel(file)}`, package: pkg.manifest.name, file: rel(file) });
      }
    }
    for (const rootFile of pkg.entries.public.get(".") ?? []) {
      for (const file of reach({ roots: [rootFile], references, valueOnly: true })) {
        const sourceFile = program.getSourceFile(file);
        if (isTest(file) || !sourceFile || !hasClientDirective(sourceFile)) continue;
        report({ kind: "root-client-reach", id: `root-client-reach:${rel(file)}`, package: pkg.manifest.name, file: rel(file) });
      }
    }
  }

  // ── Side effects ──────────────────────────────────────────────────────────
  for (const file of prodFiles) {
    for (const edge of references.get(file).edges) {
      const target = ownerOf(edge.target);
      if (!edge.bare || !target) continue;
      if (declaresSideEffects({ sideEffects: target.manifest.sideEffects, dir: target.dir, file: edge.target })) continue;
      report({
        kind: "side-effect-dropped",
        id: `side-effect-dropped:${rel(file)}->${rel(edge.target)}`,
        package: target.manifest.name,
        file: rel(file),
        target: rel(edge.target),
      });
    }
    const owner = ownerOf(file);
    if (declaresSideEffects({ sideEffects: owner.manifest.sideEffects, dir: owner.dir, file })) continue;
    const sourceFile = program.getSourceFile(file);
    const effect = sourceFile.statements.find(isTopLevelEffect);
    if (!effect) continue;
    report({
      kind: "side-effect-undeclared",
      id: `side-effect-undeclared:${rel(file)}`,
      package: owner.manifest.name,
      file: rel(file),
      line: sourceFile.getLineAndCharacterOfPosition(effect.getStart()).line + 1,
    });
  }
  for (const pkg of packages) {
    if (pkg.manifest.private || pkg.manifest.sideEffects !== undefined) continue;
    report({ kind: "side-effects-unset", id: `side-effects-unset:${pkg.manifest.name}`, package: pkg.manifest.name });
  }

  // ── Dependencies ──────────────────────────────────────────────────────────
  for (const pkg of packages) {
    if (pkg.manifest.private) continue;
    const name = pkg.manifest.name;
    const declared = new Set([...Object.keys(pkg.manifest.dependencies ?? {}), ...Object.keys(pkg.manifest.peerDependencies ?? {})]);
    const prodImports = new Map();
    const testImports = new Set();
    for (const file of pkg.files) {
      const inProd = prodReach.has(file) && !isTest(file);
      const inTests = isTest(file) || testReach.has(file);
      for (const external of references.get(file).externals) {
        if (inProd) prodImports.set(external.name, (prodImports.get(external.name) ?? false) || !external.typeOnly);
        else if (inTests) testImports.add(external.name);
      }
    }
    for (const [dependency, hasValueImport] of prodImports) {
      if (declared.has(dependency) || dependency === name) continue;
      report({ kind: "dep-undeclared", id: `dep-undeclared:${name}:${dependency}`, package: name, dependency, typeOnly: !hasValueImport });
    }
    for (const dependency of Object.keys(pkg.manifest.dependencies ?? {})) {
      const hasValueImport = prodImports.get(dependency);
      if (hasValueImport === undefined) {
        const kind = testImports.has(dependency) ? "dep-test-only" : "dep-unused";
        report({ kind, id: `${kind}:${name}:${dependency}`, package: name, dependency });
      } else if (!hasValueImport) {
        report({ kind: "dep-type-only", id: `dep-type-only:${name}:${dependency}`, package: name, dependency });
      }
    }
  }

  return {
    packages: packages.map((pkg) => ({
      name: pkg.manifest.name,
      private: Boolean(pkg.manifest.private),
      dir: rel(pkg.dir),
      entries: {
        public: Object.fromEntries([...pkg.entries.public].map(([subpath, files]) => [subpath, files.map(rel)])),
        bin: pkg.entries.bin.map(rel),
      },
    })),
    findings: [...findings.values()].sort((a, b) => a.id.localeCompare(b.id)),
  };
}

function main() {
  const { values } = parseArgs({ options: { root: { type: "string", default: process.cwd() } } });
  process.stdout.write(`${JSON.stringify(scanWorkspace({ root: path.resolve(values.root) }), null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
```

#### .agent/skills/bundle-review/scripts/scan.test.mjs

A fixture workspace with one package that triggers every static finding kind at least once, plus one file per kind that must stay quiet.

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { declaresSideEffects, scanWorkspace } from "./scan.mjs";

function writeWorkspace(files) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "bundle-scan-")));
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), typeof content === "string" ? content : JSON.stringify(content));
  }
  return root;
}

const FIXTURE = {
  "packages/lib/package.json": {
    name: "@x/lib",
    sideEffects: false,
    exports: { ".": { source: "./src/index.ts", import: "./dist/index.js" } },
    dependencies: { "left-pad": "1.0.0", "unused-dep": "1.0.0", "test-dep": "1.0.0" },
  },
  "packages/lib/tsup.config.ts": "export default { entry: listModuleEntries({ srcDir: 'src' }) };\n",
  "packages/lib/src/index.ts": [
    'import "./register";',
    'export { used } from "./used";',
    'export type { Shape } from "./shapes";',
    'export { Button } from "./Button";',
    'export { Widget } from "./Widget";',
  ].join("\n"),
  "packages/lib/src/used.ts": [
    'import leftPad from "left-pad";',
    'export const used = () => leftPad("a", 2) + helper();',
    "export const helper = () => 1;",
    "export const internalOnly = 1;",
  ].join("\n"),
  "packages/lib/src/shapes.ts": [
    "export interface Shape { a: string; b: number }",
    "export interface ShapeCopy { a: string; b: number }",
  ].join("\n"),
  "packages/lib/src/Button.tsx": '"use client";\nexport function Button() { return null; }\n',
  "packages/lib/src/Widget.tsx": "export function Widget() { return null; }\n",
  "packages/lib/src/register.ts": "globalThis.registered = true;\nexport {};\n",
  "packages/lib/src/dead.ts": "export const dead = 1;\n",
  "packages/lib/src/fixture.ts": "export const fixture = 1;\n",
  "packages/lib/src/used.test.ts": 'import testDep from "test-dep";\nimport { fixture } from "./fixture";\nvoid testDep; void fixture;\n',
};

test("every static finding kind fires on the fixture, and nothing else does", () => {
  const { findings } = scanWorkspace({ root: writeWorkspace(FIXTURE) });
  assert.deepEqual(
    findings.map((finding) => finding.id),
    [
      "client-directive-missing:packages/lib/src/Widget.tsx",
      "dep-test-only:@x/lib:test-dep",
      "dep-unused:@x/lib:unused-dep",
      "duplicate-shape:Shape+ShapeCopy",
      "root-client-reach:packages/lib/src/Button.tsx",
      "side-effect-dropped:packages/lib/src/index.ts->packages/lib/src/register.ts",
      "side-effect-undeclared:packages/lib/src/register.ts",
      "unreachable-file:packages/lib/src/dead.ts",
      "unreachable-file:packages/lib/src/fixture.ts",
      "unused-export:packages/lib/src/shapes.ts#ShapeCopy",
      "unused-export:packages/lib/src/used.ts#internalOnly",
    ],
  );
});

test("a file only tests reach is marked testOnly; a file nothing reaches is not", () => {
  const { findings } = scanWorkspace({ root: writeWorkspace(FIXTURE) });
  const testOnly = Object.fromEntries(findings.filter((f) => f.kind === "unreachable-file").map((f) => [f.file, f.testOnly]));
  assert.deepEqual(testOnly, { "packages/lib/src/dead.ts": false, "packages/lib/src/fixture.ts": true });
});

test("an entry without a source condition is mapped from dist back to src", () => {
  const root = writeWorkspace({
    ...FIXTURE,
    "packages/lib/package.json": { ...FIXTURE["packages/lib/package.json"], exports: { ".": { import: "./dist/index.js" } } },
  });
  const { packages } = scanWorkspace({ root });
  assert.deepEqual(packages[0].entries.public, { ".": ["packages/lib/src/index.ts"] });
});

test("sideEffects patterns match the src path, the dist path, and basenames", () => {
  const dir = "/repo/packages/react";
  const file = "/repo/packages/react/src/adapter.ts";
  assert.equal(declaresSideEffects({ sideEffects: ["./dist/adapter.js"], dir, file }), true);
  assert.equal(declaresSideEffects({ sideEffects: ["./src/adapter.ts"], dir, file }), true);
  assert.equal(declaresSideEffects({ sideEffects: ["*.css"], dir, file }), false);
  assert.equal(declaresSideEffects({ sideEffects: ["*.css"], dir, file: "/repo/packages/react/src/styles.css" }), true);
  assert.equal(declaresSideEffects({ sideEffects: undefined, dir, file }), true);
});
```

Verify: `node --test .agent/skills/bundle-review/scripts/scan.test.mjs && node .agent/skills/bundle-review/scripts/scan.mjs > /tmp/bundle-scan.json`. On the cleaned-up tree, `/tmp/bundle-scan.json` must contain no `unreachable-file` finding for any file Steps 1–3 deleted, and no `cli`/`create-vexcms`/`richtext-plate` file reported unreachable.

### Step 6 — bundle-review: measurement script [agent]

- [ ] `scripts/check-import-cost.mjs`: export `buildFixture`
- [ ] `.agent/skills/bundle-review/scripts/measure.mjs`
- [ ] `.agent/skills/bundle-review/scripts/measure.test.mjs`

#### scripts/check-import-cost.mjs

1 edit; everything not shown is unchanged. Add `export` to `async function buildFixture(props)`:

```js
export async function buildFixture(props) {
```

#### .agent/skills/bundle-review/scripts/measure.mjs

```js
#!/usr/bin/env node
/**
 * Measured half of the `bundle-review` skill: what the BUILT packages cost.
 * Run after `pnpm --filter "@vexcms/*" --filter create-vexcms build`.
 *
 * Metrics:
 * - `tarballs`: per published package, `npm pack --dry-run` size, unpacked
 *   size and file count.
 * - `importCost`: minified bytes of every `scripts/check-import-cost.mjs`
 *   fixture, built by that script's own `buildFixture`.
 * - `site` (only with `--site`): per-route initial client KB from
 *   `scripts/check-site-bundle.mjs --report` for `apps/test` and `apps/www`.
 * - `deps`: per published package, each runtime dependency's installed
 *   closure (bytes and package count). Peers are skipped because the
 *   consumer brings them, and `workspace:` dependencies because their own
 *   tarballs are measured.
 *
 * Findings: `tarball-test-file` (a shipped file built from test code),
 * `tarball-stray-file` (build logs, `.tsbuildinfo`, `.turbo/`),
 * `tarball-sourcemaps` (the package ships `.map` files) and
 * `dep-duplicate-version` (a package's dependency closure holds two versions
 * of one package).
 *
 * Usage: `node measure.mjs [--root <repo>] [--site]` prints
 * `{ metrics, findings }` as JSON. Exit codes: `0` ok, `1` a measurement
 * command failed.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import { listPackages } from "./scan.mjs";

const TEST_PATH = /(^|\/)(__tests__|test)\/|\.(test|spec)\.|testFixture/;
const STRAY_PATH = /(^|\/)\.turbo\/|\.log$|\.tsbuildinfo$/;
const byId = (a, b) => a.id.localeCompare(b.id);

/**
 * Findings for one package's packed file list. Test and stray files are
 * grouped per built module: `x.js`, `x.js.map`, `x.d.ts` and `x.d.ts.map`
 * become one finding keyed by the stem `x`, with their bytes summed.
 *
 * @param {{ name: string, files: Array<{ path: string, size: number }> }} props
 * @returns {object[]} sorted by `id`.
 */
export function tarballFindings(props) {
  const { name, files } = props;
  const grouped = new Map();
  for (const file of files) {
    const kind = TEST_PATH.test(file.path) ? "tarball-test-file" : STRAY_PATH.test(file.path) ? "tarball-stray-file" : null;
    if (!kind) continue;
    const stem = file.path.replace(/(\.d)?\.(js|ts)(\.map)?$/, "");
    const id = `${kind}:${name}:${stem}`;
    const finding = grouped.get(id) ?? { kind, id, package: name, module: stem, files: 0, bytes: 0 };
    finding.files += 1;
    finding.bytes += file.size;
    grouped.set(id, finding);
  }
  const findings = [...grouped.values()];
  const mapBytes = files.filter((file) => file.path.endsWith(".map")).reduce((sum, file) => sum + file.size, 0);
  if (mapBytes > 0) findings.push({ kind: "tarball-sourcemaps", id: `tarball-sourcemaps:${name}`, package: name, bytes: mapBytes });
  return findings.sort(byId);
}

/**
 * Parses `check-site-bundle.mjs --report` output lines
 * (`apps/test / (/(frontend)/(site)): 1234.5KB`).
 *
 * @param {string} text
 * @returns {Record<string, number>} KB keyed by `"<app> <route>"`.
 */
export function parseSiteReport(text) {
  const routes = {};
  for (const match of text.matchAll(/^(\S+) (\S+) \(.*\): ([\d.]+)KB$/gm)) routes[`${match[1]} ${match[2]}`] = Number(match[3]);
  return routes;
}

/**
 * Package names that appear with more than one version.
 *
 * @param {{ entries: Array<{ name: string, version: string }> }} props
 * @returns {Array<{ name: string, versions: string[] }>} sorted by name.
 */
export function duplicateVersions(props) {
  const versions = new Map();
  for (const entry of props.entries) versions.set(entry.name, new Set([...(versions.get(entry.name) ?? []), entry.version]));
  return [...versions]
    .filter(([, set]) => set.size > 1)
    .map(([name, set]) => ({ name, versions: [...set].sort() }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function findInstalled(props) {
  for (let dir = props.fromDir; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, "node_modules", props.name);
    if (fs.existsSync(path.join(candidate, "package.json"))) return fs.realpathSync(candidate);
    if (path.dirname(dir) === dir) return null;
  }
}

function directoryBytes(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.isSymbolicLink()) continue;
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? directoryBytes(full) : fs.statSync(full).size;
  }
  return total;
}

/**
 * Walks a dependency's installed `dependencies` closure the way Node resolves
 * it (nearest `node_modules` upward, symlinks followed, so pnpm's layout
 * works).
 *
 * @param {{ fromDir: string, name: string }} props - `fromDir` is the depending package's directory.
 * @returns {Array<{ name: string, version: string, bytes: number }>} one entry
 *   per installed package directory, the dependency itself first; empty when
 *   it is not installed.
 */
export function dependencyClosure(props) {
  const seen = new Map();
  const queue = [props];
  while (queue.length > 0) {
    const { fromDir, name } = queue.shift();
    const dir = findInstalled({ fromDir, name });
    if (!dir || seen.has(dir)) continue;
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    seen.set(dir, { name: manifest.name, version: manifest.version, bytes: directoryBytes(dir) });
    for (const child of Object.keys(manifest.dependencies ?? {})) queue.push({ fromDir: dir, name: child });
  }
  return [...seen.values()];
}

function packTarball(dir) {
  const output = execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    cwd: dir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return JSON.parse(output)[0];
}

/**
 * Measures every published package, the import-cost fixtures, and
 * optionally the site routes.
 *
 * @param {{ root: string, site: boolean }} props
 * @returns {Promise<{ metrics: object, findings: object[] }>}
 */
export async function measureWorkspace(props) {
  const { root, site } = props;
  const metrics = { tarballs: {}, importCost: {}, site: {}, deps: {} };
  const findings = [];
  for (const pkg of listPackages({ root })) {
    if (pkg.manifest.private) continue;
    const name = pkg.manifest.name;
    const pack = packTarball(pkg.dir);
    metrics.tarballs[name] = { size: pack.size, unpackedSize: pack.unpackedSize, files: pack.entryCount };
    findings.push(...tarballFindings({ name, files: pack.files }));
    metrics.deps[name] = {};
    const closureEntries = [];
    for (const [dependency, range] of Object.entries(pkg.manifest.dependencies ?? {})) {
      if (range.startsWith("workspace:")) continue;
      const closure = dependencyClosure({ fromDir: pkg.dir, name: dependency });
      closureEntries.push(...closure);
      metrics.deps[name][dependency] = { bytes: closure.reduce((sum, entry) => sum + entry.bytes, 0), packages: closure.length };
    }
    for (const duplicate of duplicateVersions({ entries: closureEntries })) {
      findings.push({
        kind: "dep-duplicate-version",
        id: `dep-duplicate-version:${name}:${duplicate.name}`,
        package: name,
        dependency: duplicate.name,
        versions: duplicate.versions,
      });
    }
  }
  const { IMPORT_COST_FIXTURES, buildFixture } = await import(pathToFileURL(path.join(root, "scripts/check-import-cost.mjs")).href);
  for (const fixture of IMPORT_COST_FIXTURES) metrics.importCost[fixture.name] = (await buildFixture({ fixture })).bytes;
  if (site) {
    for (const app of ["apps/test", "apps/www"]) {
      const output = execFileSync("node", ["scripts/check-site-bundle.mjs", "--app", app, "--report"], { cwd: root, encoding: "utf8" });
      Object.assign(metrics.site, parseSiteReport(output));
    }
  }
  return { metrics, findings: findings.sort(byId) };
}

async function main() {
  const { values } = parseArgs({
    options: { root: { type: "string", default: process.cwd() }, site: { type: "boolean", default: false } },
  });
  try {
    const result = await measureWorkspace({ root: path.resolve(values.root), site: values.site });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    console.error(`measure: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
```

#### .agent/skills/bundle-review/scripts/measure.test.mjs

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { dependencyClosure, duplicateVersions, parseSiteReport, tarballFindings } from "./measure.mjs";

test("packed test files and stray build files group per module; sourcemaps sum per package", () => {
  const files = [
    { path: "dist/index.js", size: 100 },
    { path: "dist/index.js.map", size: 40 },
    { path: "dist/fields/text/testFixture.js", size: 10 },
    { path: "dist/fields/text/testFixture.js.map", size: 3 },
    { path: "dist/fields/text/testFixture.d.ts", size: 4 },
    { path: "dist/db/test/schema.js", size: 5 },
    { path: ".turbo/turbo-build.log", size: 7 },
  ];
  assert.deepEqual(
    tarballFindings({ name: "@x/lib", files }).map((finding) => [finding.id, finding.bytes]),
    [
      ["tarball-sourcemaps:@x/lib", 43],
      ["tarball-stray-file:@x/lib:.turbo/turbo-build.log", 7],
      ["tarball-test-file:@x/lib:dist/db/test/schema", 5],
      ["tarball-test-file:@x/lib:dist/fields/text/testFixture", 17],
    ],
  );
});

test("site report lines parse to KB per app and route", () => {
  const text = "apps/test / (/(frontend)/(site)): 1234.5KB\napps/test /auth/sign-in (/auth/[path]): 2000.0KB (budget 2291KB)\nnoise\n";
  assert.deepEqual(parseSiteReport(text), { "apps/test /": 1234.5 });
});

test("only names with two versions are duplicates", () => {
  const entries = [
    { name: "b", version: "2.0.0" },
    { name: "a", version: "1.0.0" },
    { name: "b", version: "1.0.0" },
    { name: "a", version: "1.0.0" },
  ];
  assert.deepEqual(duplicateVersions({ entries }), [{ name: "b", versions: ["1.0.0", "2.0.0"] }]);
});

test("a dependency closure follows nested and hoisted installs and sums bytes", () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "bundle-measure-")));
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
  };
  write("pkg/node_modules/a/package.json", JSON.stringify({ name: "a", version: "1.0.0", dependencies: { b: "^1" } }));
  write("pkg/node_modules/a/index.js", "x".repeat(10));
  write("node_modules/b/package.json", JSON.stringify({ name: "b", version: "1.2.0" }));
  const closure = dependencyClosure({ fromDir: path.join(root, "pkg"), name: "a" });
  assert.deepEqual(
    closure.map((entry) => [entry.name, entry.version]),
    [["a", "1.0.0"], ["b", "1.2.0"]],
  );
  assert.equal(closure[0].bytes, 10 + fs.statSync(path.join(root, "pkg/node_modules/a/package.json")).size);
});
```

The site-report test also pins that the strict `KB$` anchor ignores the enforcing mode's `(budget …)` lines: `measure.mjs` always calls `--report`, which prints none.

Verify: `node --test .agent/skills/bundle-review/scripts/measure.test.mjs && node scripts/check-import-cost.mjs`. After `pnpm --filter "@vexcms/*" --filter create-vexcms build`, run `node .agent/skills/bundle-review/scripts/measure.mjs > /tmp/bundle-measure.json`; it should list a tarball entry for each published package.

### Step 7 — bundle-review: ledger script [agent]

- [ ] `.agent/skills/bundle-review/scripts/ledger.mjs`
- [ ] `.agent/skills/bundle-review/scripts/ledger.test.mjs`

#### .agent/skills/bundle-review/scripts/ledger.mjs

```js
#!/usr/bin/env node
/**
 * Ledger for the `bundle-review` skill: which findings were reviewed and
 * with what verdict, and the metrics of every recorded run.
 *
 * `pending --scan <file> --measure <file>` prints `{ findings, resolved, metrics }`:
 * - `findings`: current findings never reviewed (`reason: "new"`), or
 *   recorded `fix`/`spec` and still present (`reason: "still open"`).
 *   Findings recorded `keep` stay quiet.
 * - `resolved`: ledger entries whose finding no longer appears.
 * - `metrics`: each metric's value at the last recorded run, now, and the
 *   delta (`null` when the metric is new or gone).
 *
 * `record --finding <id> --verdict <fix|spec|keep> --report <path> [--reason <text>]`
 * stores a review, stamped now; `keep` requires `--reason`.
 * `record-run --measure <file> --report <path>` appends the run's metrics
 * with the current `HEAD` sha. `prune --scan <file> --measure <file>`
 * removes the resolved entries, so a finding that comes back is new again.
 *
 * The ledger is `docs/bundle/ledger.json` in the harness directory that
 * holds this skill. Exit codes: `0` ok, `1` bad arguments.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const agentDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ledgerPath = path.join(agentDir, "docs/bundle/ledger.json");

export const VERDICTS = ["fix", "spec", "keep"];

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

function readLedger() {
  return fs.existsSync(ledgerPath) ? readJson(ledgerPath) : { version: 1, findings: {}, runs: [] };
}

function writeLedger(ledger) {
  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
  fs.writeFileSync(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
}

/**
 * @param {{ findings: Array<{ id: string }>, ledger: { findings: Record<string, { verdict: string, reviewedAt: string }> } }} props
 * @returns {object[]} the findings that need a review, each with a `reason`.
 */
export function findPending(props) {
  return props.findings.flatMap((finding) => {
    const entry = props.ledger.findings[finding.id];
    if (!entry) return [{ ...finding, reason: "new" }];
    if (entry.verdict === "keep") return [];
    return [{ ...finding, reason: "still open", verdict: entry.verdict, reviewedAt: entry.reviewedAt }];
  });
}

/**
 * @param {{ findings: Array<{ id: string }>, ledger: { findings: Record<string, object> } }} props
 * @returns {object[]} ledger entries (with their `id`) whose finding is gone.
 */
export function findResolved(props) {
  const current = new Set(props.findings.map((finding) => finding.id));
  return Object.entries(props.ledger.findings)
    .filter(([id]) => !current.has(id))
    .map(([id, entry]) => ({ id, ...entry }));
}

/**
 * Flattens nested metrics to dotted keys (`tarballs.@vexcms/react.size`).
 *
 * @param {{ metrics: object }} props
 * @returns {Record<string, number>}
 */
export function flattenMetrics(props) {
  const flat = {};
  const visit = (value, prefix) => {
    if (typeof value === "number") flat[prefix] = value;
    else if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) visit(child, prefix ? `${prefix}.${key}` : key);
    }
  };
  visit(props.metrics, "");
  return flat;
}

/**
 * @param {{ before: object | undefined, after: object }} props
 * @returns {Array<{ metric: string, before: number | null, after: number | null, delta: number | null }>} sorted by metric.
 */
export function diffMetrics(props) {
  const before = flattenMetrics({ metrics: props.before ?? {} });
  const after = flattenMetrics({ metrics: props.after });
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].sort().map((metric) => ({
    metric,
    before: before[metric] ?? null,
    after: after[metric] ?? null,
    delta: metric in before && metric in after ? after[metric] - before[metric] : null,
  }));
}

function usage() {
  console.error(
    "Usage: ledger.mjs pending|prune --scan <file> --measure <file>\n" +
      "       ledger.mjs record --finding <id> --verdict <fix|spec|keep> --report <path> [--reason <text>]\n" +
      "       ledger.mjs record-run --measure <file> --report <path>",
  );
  process.exitCode = 1;
}

function main() {
  const [command, ...args] = process.argv.slice(2);
  const { values } = parseArgs({
    args,
    options: {
      scan: { type: "string" },
      measure: { type: "string" },
      finding: { type: "string" },
      verdict: { type: "string" },
      report: { type: "string" },
      reason: { type: "string" },
    },
  });
  const ledger = readLedger();
  const reportPath = values.report && path.relative(agentDir, path.resolve(values.report));
  if (command === "pending" || command === "prune") {
    if (!values.scan || !values.measure) return usage();
    const measured = readJson(values.measure);
    const findings = [...readJson(values.scan).findings, ...measured.findings];
    const resolved = findResolved({ findings, ledger });
    if (command === "prune") {
      for (const entry of resolved) delete ledger.findings[entry.id];
      writeLedger(ledger);
      console.log(`bundle-review: pruned ${resolved.length} resolved entries`);
      return;
    }
    const metrics = diffMetrics({ before: ledger.runs.at(-1)?.metrics, after: measured.metrics });
    console.log(JSON.stringify({ findings: findPending({ findings, ledger }), resolved, metrics }, null, 2));
    return;
  }
  if (command === "record") {
    const { finding, verdict, reason } = values;
    if (!finding || !VERDICTS.includes(verdict) || !reportPath || (verdict === "keep" && !reason)) return usage();
    ledger.findings[finding] = { verdict, ...(reason ? { reason } : {}), reviewedAt: new Date().toISOString(), report: reportPath };
    writeLedger(ledger);
    console.log(`bundle-review: recorded ${finding} as ${verdict}`);
    return;
  }
  if (command === "record-run") {
    if (!values.measure || !reportPath) return usage();
    const sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    ledger.runs.push({ at: new Date().toISOString(), sha, report: reportPath, metrics: readJson(values.measure).metrics });
    writeLedger(ledger);
    console.log(`bundle-review: recorded run at ${sha.slice(0, 8)}`);
    return;
  }
  usage();
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
```

#### .agent/skills/bundle-review/scripts/ledger.test.mjs

```js
import { test } from "node:test";
import assert from "node:assert/strict";

import { diffMetrics, findPending, findResolved } from "./ledger.mjs";

const ledgerWith = (findings) => ({ version: 1, findings, runs: [] });
const AT = "2026-12-06T10:00:00Z";

test("new findings are pending, kept ones are quiet, fix/spec ones stay open until gone", () => {
  const ledger = ledgerWith({
    "dep-unused:@x/lib:a": { verdict: "keep", reason: "loaded by CSS", reviewedAt: AT, report: "r.md" },
    "unreachable-file:packages/lib/src/b.ts": { verdict: "fix", reviewedAt: AT, report: "r.md" },
  });
  const findings = [
    { id: "dep-unused:@x/lib:a" },
    { id: "unreachable-file:packages/lib/src/b.ts" },
    { id: "duplicate-shape:A+B" },
  ];
  assert.deepEqual(
    findPending({ findings, ledger }).map((finding) => [finding.id, finding.reason]),
    [
      ["unreachable-file:packages/lib/src/b.ts", "still open"],
      ["duplicate-shape:A+B", "new"],
    ],
  );
});

test("a ledger entry whose finding disappeared is resolved", () => {
  const ledger = ledgerWith({ "unreachable-file:packages/lib/src/b.ts": { verdict: "fix", reviewedAt: AT, report: "r.md" } });
  assert.deepEqual(findResolved({ findings: [], ledger }).map((entry) => entry.id), ["unreachable-file:packages/lib/src/b.ts"]);
  assert.deepEqual(findResolved({ findings: [{ id: "unreachable-file:packages/lib/src/b.ts" }], ledger }), []);
});

test("metric deltas compare against the previous run; new and gone metrics have no delta", () => {
  const before = { tarballs: { "@vexcms/react": { size: 1000 } }, importCost: { root: 500 } };
  const after = { tarballs: { "@vexcms/react": { size: 900 } }, site: { "apps/test /": 12.5 } };
  assert.deepEqual(diffMetrics({ before, after }), [
    { metric: "importCost.root", before: 500, after: null, delta: null },
    { metric: "site.apps/test /", before: null, after: 12.5, delta: null },
    { metric: "tarballs.@vexcms/react.size", before: 1000, after: 900, delta: -100 },
  ]);
  assert.deepEqual(diffMetrics({ before: undefined, after: { importCost: { root: 1 } } }), [
    { metric: "importCost.root", before: null, after: 1, delta: null },
  ]);
});
```

Verify: `node --test .agent/skills/bundle-review/scripts/*.test.mjs`

### Step 8 — bundle-review: skill, references, harness wiring, baseline run [agent]

- [ ] `.agent/skills/bundle-review/SKILL.md`
- [ ] `.agent/skills/bundle-review/references/analyses.md`
- [ ] `.agent/skills/bundle-review/references/fix-or-spec.md`
- [ ] `.agent/docs/harness-guide.md`: "Where knowledge goes" row
- [ ] `harness sync` (generates the `/bundle-review` bridges), then `harness doctor`
- [ ] Baseline run: run the skill once on the cleaned-up tree. Record every finding (`keep` with a reason for the Decision 5 duplicates; `fix`/`spec` for anything real, without fixing it in this spec), then `record-run`.

#### .agent/skills/bundle-review/SKILL.md

````markdown
---
name: bundle-review
description: Audit everything that decides what a vexcms consumer installs and bundles — dead
  files and exports, duplicate types, published tarball contents, the "use client" boundary,
  sideEffects accuracy, consumer bundle bytes, and dependency weight — against the last run.
  Triggers on "/bundle-review", "review the bundle", "bundle audit", "is anything bloating the
  packages", "check tree-shaking". Ends with a plan: minor fixes applied after approval,
  anything larger handed to dev-spec. A ledger keeps reviewed findings quiet.
harness_model_role: default
---

# Bundle Review

The packages are built to tree-shake: one dist module per source module (ADR-017), a
`"use client"` directive per client module, root entries that export only what a consumer's
own code touches, and `sideEffects` fields that let bundlers drop unused modules. This skill
checks that this still holds, and measures what it costs.

## Preflight
1. `.agent/manifest.json` missing → stop; tell the user to run `harness init`.
2. The working directory is the `dev` worktree, and `pnpm install --frozen-lockfile` passes.
3. `--site` needs `apps/test/.env.local` and `apps/www/.env.local` (the site build reads
   Convex). Without them, skip the site metrics and say so in the report.

## Steps
1. **Build** the publishable packages; measurement reads `dist/` and the packed file lists:
   `pnpm --filter "@vexcms/*" --filter create-vexcms build`.
2. **Scan and measure.**
   ```bash
   S=.agent/skills/bundle-review/scripts
   node $S/scan.mjs > /tmp/bundle-scan.json
   node $S/measure.mjs --site > /tmp/bundle-measure.json   # drop --site per Preflight 3
   node $S/ledger.mjs pending --scan /tmp/bundle-scan.json --measure /tmp/bundle-measure.json
   ```
   No pending findings, nothing resolved, and no metric moved past the thresholds in
   `references/analyses.md` § Metrics → report "nothing new", run `record-run`, and stop.
3. **Judge every pending finding** with `references/analyses.md`: confirm it in the code,
   (`path:line`, importer search, `lsp` references), find its cause, and give it a verdict:
   `fix`, `spec` or `keep` (keep needs a one-line reason). Group findings that share one cause.
4. **Explain every metric that moved past a threshold**: which commit (`git log <last run sha>..HEAD
   -- <paths>`) and which module caused it (`measure.mjs` deltas, esbuild metafile from
   `check-import-cost.mjs`, `next analyze` output).
5. **Decide fix or spec** for each `fix`/`spec` group with `references/fix-or-spec.md`.
6. **Write the report** `.agent/docs/bundle/reviews/<YYYY-MM-DD>.md` (format below); a second
   run the same day appends `-2`.
7. **Record**, after the report exists: every reviewed finding with
   `node $S/ledger.mjs record --finding <id> --verdict <v> --report <path> [--reason <text>]`,
   then `node $S/ledger.mjs prune …` (same flags as `pending`), then
   `node $S/ledger.mjs record-run --measure /tmp/bundle-measure.json --report <path>`.
8. **Report to the developer**: summary table, metric table, the plan. Minor fixes: show the
   change set and apply it only after the developer approves (`references/fix-or-spec.md`).
   Spec-sized groups: give the dev-spec seed from the report and stop. The report and ledger
   are untracked until committed, so tell the developer to commit them.

## Report format

```markdown
# Bundle review — <YYYY-MM-DD>

Commit: <sha> · previous run: <sha, date | none> · site metrics: <on|off: reason>

## Summary
| Finding | Kind | Package | Verdict | Fix |
|---|---|---|---|---|

## Metrics
| Metric | Previous | Now | Δ | Cause |
|---|---|---|---|---|
(only metrics past a threshold, plus every tarball and importCost total)

## Findings
### <id> — <verdict>
- What: <the finding, in the code> — evidence: <path:line, command + output>
- Cause: <commit/module>
- Fix: <the change> | Keep: <reason>

## Plan of action
1. Minor fixes — change set (files, one line each), then the gate commands.
2. Dev-spec seeds — per group: title, findings, files, open decisions.
```

## Verdicts
| Verdict | Meaning |
|---|---|
| `fix` | Minor by `references/fix-or-spec.md`; applied in this run after approval |
| `spec` | Real, but too large or changes public/runtime behavior; goes to dev-spec |
| `keep` | Deliberate; the reason is recorded and the finding stays quiet until it changes |
````

#### .agent/skills/bundle-review/references/analyses.md

````markdown
# Analyses: what each finding means and how to judge it

Every finding comes from `scripts/scan.mjs` (static, source) or `scripts/measure.mjs` (built
packages). Confirm each one in the code before giving it a verdict; the scripts are
heuristics. The rules being checked: `docs/standards/tooling/tsup-and-exports.md`,
`docs/standards/tooling/workspace-packaging.md`, ADR-017.

## Dead code

| Kind | Means | Judge |
|---|---|---|
| `unreachable-file` | No `exports`/`bin` entry reaches the file through relative imports | Search importers outside `packages/*/src` (apps, templates, scripts) and dynamic string imports. `core` and `react` build every file (`listModuleEntries`), so it ships in `dist/` even though no bundle includes it. `testOnly: true` → a test helper living in `src/` gets published; move it next to the tests or exclude it from the build (`core` excludes `db/test/`). |
| `unused-export` | Exported, in a reachable file, not public, referenced by no non-test file | Dead unless a template, app or script imports it by a deep path (they shouldn't; there are no deep imports). `testOnly: true` → exported for a test; fine to `keep` if the test needs it. |

## Duplicate shapes

`duplicate-shape` lists exported, non-generic object types with the same members. A duplicate
is accidental when one name is dead or both describe one concept. It is deliberate when the
code documents why: `GenericBlockItem` is redeclared so `forms/` never imports core block
types; `VexDocumentShape` is `VexDocument` without the index signature, so it stays
`Omit`-safe. Each app-form field also keeps its own props type, like
`TextFieldProps`/`EmailFieldProps`. Deliberate → `keep` with that reason.

## Tarball contents

| Kind | Judge |
|---|---|
| `tarball-test-file` | A test file or test helper built into `dist/` → exclude it from the build. |
| `tarball-stray-file` | A build log, `.tsbuildinfo` or `.turbo/` file → fix the package's `files` field. |
| `tarball-sourcemaps` | Source maps add install bytes; they're `keep` while `sourcemap: true` is deliberate in tsup. Recheck when a package's map bytes grow faster than its code. |

## Client boundary

| Kind | Judge |
|---|---|
| `client-directive-missing` | The module matches the client rule (`.tsx` outside `server/`, `use*.ts`, `createContext`) without a directive. Next fails or mis-renders when a Server Component imports it. Add the directive unless the module is server-safe on purpose; then `keep` with the reason. |
| `client-directive-extra` | A directive on a `server/` module or an entry barrel. A barrel directive turns the whole barrel into one client reference; remove it. |
| `root-client-reach` | A client module the package root reaches through value imports: every Server Component importing the root registers it. Expected for components a consumer renders (`keep` on first sight). A new one is a review item: does a site consumer need it from the root, or does it belong on `./admin`? |

## Side effects

| Kind | Judge |
|---|---|
| `side-effect-dropped` | `import "./x"` with no bindings, into a module its package declares side-effect-free: bundlers drop the import. Add the target to `sideEffects`, or import a binding. |
| `side-effect-undeclared` | A top-level statement with an effect (registration, global write) in a module declared side-effect-free. Harmless if nothing needs the effect without also importing a binding; otherwise declare it. |
| `side-effects-unset` | A published package without `sideEffects`: bundlers keep every module it reaches. Set it. |

## Dependencies

| Kind | Judge |
|---|---|
| `dep-undeclared` | Source imports a package it does not declare: a consumer's install breaks or resolves by accident. Declare it (peer or dependency, per `workspace-packaging.md`). `typeOnly` → the peer-mirror rule still applies when the types reach the published `.d.ts`. |
| `dep-unused` | Declared, never imported. Check CSS `@import`, tsup `noExternal`, and the CLI's spawned binaries before removing. |
| `dep-test-only` | Only tests import it → move it to `devDependencies`. |
| `dep-type-only` | Only `import type` uses it → a peer or dev dependency, unless its types appear in the published declarations. |
| `dep-duplicate-version` | One package's closure holds two versions of a dependency, so consumers install both. Check whether a range bump dedupes it. |

## Metrics

`ledger.mjs pending` prints every metric's delta against the last recorded run. Explain in the
report each one past its threshold:

| Metric | Threshold |
|---|---|
| `tarballs.<pkg>.size` / `unpackedSize` | ±5% |
| `tarballs.<pkg>.files` | any change |
| `importCost.<fixture>` | +1 KB, or past the fixture's budget in `check-import-cost.mjs` |
| `site.<app> <route>` | +5 KB |
| `deps.<pkg>.<dep>.bytes` | +10%, or any new dependency |
````

#### .agent/skills/bundle-review/references/fix-or-spec.md

````markdown
# Fix in the run, or hand to dev-spec

A `fix`/`spec` group is **minor**, and gets fixed in this run, only when every one of these holds:

1. No public export is removed or renamed: nothing reachable from a package's `exports` changes
   its name or disappears (check `scan.mjs` → `packages[].entries` and `lsp` references).
2. No runtime behavior changes. Allowed: deleting unreachable files and unused exports,
   merging same-file duplicate types, adding or removing a `"use client"` directive on a module
   whose import sites are already all client, moving a `dep-test-only` dependency to
   `devDependencies`, fixing a `files` field, adding a pattern to `sideEffects` for a module
   whose effect is needed.
3. At most 10 files change.
4. The CI gate (`.github/workflows/ci.yml` steps) exercises it.

Anything else is **spec**: write a dev-spec seed in the report (title, findings, files, open
decisions) and tell the developer to run `/dev-spec` with it.

## Applying a minor fix

1. Show the full change set first (AGENTS.md: surface cascade impacts before writing; deletions
   follow `skills/shared-references/cascade-checks.md`). Apply only after the developer
   approves.
2. Edit on `dev` in the working tree. Add a patch changeset for every published package whose
   source or manifest changed (`skills/commit/references/commit-checklist.md`).
3. Run every `run:` step of `.github/workflows/ci.yml` in file order, then rerun `scan.mjs`
   and `measure.mjs` and confirm the findings are gone and no metric got worse.
4. Record the findings as `fix`. Leave the commit to the developer, through the `commit` skill.
````

#### .agent/docs/harness-guide.md

1 edit; everything not shown is unchanged. Under the Dependabot row of "Where knowledge goes", add:

```markdown
| A bundle / package-weight review | `docs/bundle/` — `ledger.json` + `reviews/<date>.md`, written by the `bundle-review` skill |
```

Verify: `node --test .agent/skills/bundle-review/scripts/*.test.mjs && harness sync && harness doctor` (no 🔴), then the baseline run writes `.agent/docs/bundle/reviews/2026-12-06.md` and `.agent/docs/bundle/ledger.json` with one run and a verdict for every finding.

### Step 9 — Live in-browser verification [agent]

Against the developer's running `apps/test` admin:

- [ ] Drag an array item and a blocks item by the handle; save; reload. The new order persists.
- [ ] Open a document whose relationship or upload points at a document the signed-in role can't read. The edit view shows the "Hidden {label}" row with the info tooltip, and the list view shows the lock chip.

Verify: browser tool screenshots of both.

### Step 10 — Manual checklist [agent]

Write `manual-checklist.md` in this spec directory from the code as built (`references/manual-checklist.md`), covering:

- Drag-handle reorder in an array field and a blocks field
- Hidden-item row (edit view) and chip (list view) for a denied relationship
- `npm pack --dry-run` for `@vexcms/core`, `@vexcms/react` and `@vexcms/next` no longer lists the deleted files
- Issues #55 and #56 closed with the drafted comments
- `/bundle-review` runs end to end: a second run right after the baseline reports "nothing new"
- The baseline report's `keep` reasons read correctly to the developer

## Verification

Run the full CI gate from Step 4, plus `node --test .agent/skills/bundle-review/scripts/*.test.mjs`. Then the developer runs `manual-checklist.md`.
