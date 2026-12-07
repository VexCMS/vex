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
