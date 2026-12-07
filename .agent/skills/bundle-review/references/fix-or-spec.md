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
