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
