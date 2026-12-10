import { test } from "node:test";
import assert from "node:assert/strict";

import { OVERDUE_DAYS, findPendingAlerts, findPendingPullRequests, findUnresolved } from "./alerts.mjs";

const DAY_MS = 24 * 60 * 60 * 1000;
const REVIEWED_AT = "2026-12-02T10:00:00Z";

const alert = (overrides) => ({
  number: 310,
  package: "astro",
  advisoryUpdatedAt: "2026-11-14T03:04:26Z",
  ...overrides,
});

const ledgerWith = (items) => ({ version: 1, items });

test("an alert never reviewed is pending as new", () => {
  assert.deepEqual(
    findPendingAlerts({ alerts: [alert()], ledger: ledgerWith({}) }).map((row) => row.reason),
    ["new"],
  );
});

test("a reviewed alert stays quiet until its advisory changes after the review", () => {
  const ledger = ledgerWith({ "alert#310": { verdict: "dismiss", reviewedAt: REVIEWED_AT, report: "r.md" } });
  assert.deepEqual(findPendingAlerts({ alerts: [alert()], ledger }), []);

  const updated = alert({ advisoryUpdatedAt: "2026-12-05T00:00:00Z" });
  const [row] = findPendingAlerts({ alerts: [updated], ledger });
  assert.equal(row.reason, "advisory updated");
  assert.equal(row.lastVerdict, "dismiss");
});

test("every reviewed open alert stays unresolved; only old fix verdicts are overdue", () => {
  const now = Date.parse(REVIEWED_AT) + (OVERDUE_DAYS + 1) * DAY_MS;
  const ledger = ledgerWith({
    "alert#310": { verdict: "fix", reviewedAt: REVIEWED_AT, report: "r.md" },
    "alert#311": { verdict: "blocked", reviewedAt: REVIEWED_AT, report: "r.md" },
    "alert#312": { verdict: "fix", reviewedAt: new Date(now - DAY_MS).toISOString(), report: "r.md" },
  });
  const alerts = [alert(), alert({ number: 311 }), alert({ number: 312 }), alert({ number: 313 })];
  assert.deepEqual(
    findUnresolved({ alerts, ledger, now }).map((row) => [row.number, row.verdict, row.overdue]),
    [
      [310, "fix", true],
      [311, "blocked", false],
      [312, "fix", false],
    ],
  );
});

test("an alert pending for an advisory update is not also listed as unresolved", () => {
  const ledger = ledgerWith({ "alert#310": { verdict: "dismiss", reviewedAt: REVIEWED_AT, report: "r.md" } });
  const updated = alert({ advisoryUpdatedAt: "2026-12-05T00:00:00Z" });
  assert.deepEqual(findUnresolved({ alerts: [updated], ledger, now: Date.parse(REVIEWED_AT) }), []);
});

test("a reviewed Dependabot pull request is pending again once its head moves", () => {
  const ledger = ledgerWith({ "pr#94": { verdict: "merge", reviewedAt: REVIEWED_AT, headSha: "aaa" } });
  assert.deepEqual(findPendingPullRequests({ pullRequests: [{ number: 94, headSha: "aaa" }], ledger }), []);
  const [row] = findPendingPullRequests({ pullRequests: [{ number: 94, headSha: "bbb" }], ledger });
  assert.equal(row.reason, "new commits");
});
