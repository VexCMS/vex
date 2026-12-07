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
