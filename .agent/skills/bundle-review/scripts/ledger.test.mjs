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
