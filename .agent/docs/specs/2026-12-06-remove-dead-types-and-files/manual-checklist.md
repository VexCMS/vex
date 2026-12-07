# Remove dead types and files + bundle-review skill — manual checklist

Checks the #55 cleanup in the `apps/test` admin (`http://localhost:3020/admin`, the shared test Convex deployment), the published tarballs, and the new `/bundle-review` skill.

## Setup
- `apps/test` running: `pnpm test:dev` (port 3020). Sign in as an admin, plus a role that cannot read some relationship/upload target (any role whose access denies `read` on the target collection).
- A document with an array field and a blocks field holding at least two items each.
- Built packages for the tarball rows: `pnpm --filter "@vexcms/*" --filter create-vexcms build`.

## Checks

| #  | Area | Steps | Expected | Agent |
| -- | ---- | ----- | -------- | ----- |
| 1  | Drag and drop | Open a document with an array field, drag the second item above the first by its drag handle, click Save, reload | The new order is still there after the reload | ✅ (Fields `…8j3e5m`, `tagList` 1,2,3 → 2,1,3 persisted after Save Draft + reload; restored to 1,2,3) |
| 2  | Drag and drop | Same as row 1 on a blocks field | Same as row 1 | ✅ (Fields `…h1e9c`, `content` container,callout → callout,container persisted; restored) |
| 3  | Hidden item | As the restricted role, open a document whose relationship points at a document the role cannot read | The field shows a muted lock row "Hidden {label}"; hovering the info icon shows "Requires {resource}/read" | ☐ (needs a restricted-role session; the agent only had an admin session. Covered by the relationship/upload `Cell`/`Display` tests, which pass) |
| 4  | Hidden item | As the same role, open the collection's list view | The relationship cell shows the lock row; a read-only display shows the lock chip | ☐ (same as row 3) |
| 5  | Tarballs | `cd packages/react && npm pack --dry-run --ignore-scripts` (also `packages/next`, `packages/core`) | No `dist/ui/dnd/context.js`, `dist/ui/pagination.js`, `dist/collections/listView/index.js`, `dist/revalidate/index.js`, `dist/utils/index.js` (react), `dist/navigation/index.js` (next), `dist/db/index.js` (core) | ✅ |
| 6  | Tarballs | Compare file counts with the bundle report's Metrics table | core 1335, react 1887, next 93 (were 1339, 1907, 95) | ✅ |
| 7  | Issues | Post the drafted comments and close #55 and #56 | Both closed with the comment | ☐ (developer posts) |
| 8  | /bundle-review | Run `/bundle-review` | It builds, scans, measures, and reports no new findings; only the 20 `fix`/`spec` findings from the baseline are listed as still open | ✅ (scan + measure + `ledger.mjs pending` re-run: 0 new, 20 still open, 0 metrics moved) |
| 9  | /bundle-review | Read `.agent/docs/bundle/reviews/2026-12-06.md` § Summary `keep` table | Each `keep` reason is accurate; anything wrong becomes a `fix` or `spec` with `ledger.mjs record` | ☐ (developer judgment) |
| 10 | /bundle-review | Read the Plan of action in the same report | Approve or reject the minor-fix change set; the dev-spec seed matches what you want to decide | ☐ (developer decision) |

## Not covered
- The minor fixes and the dev-spec seed the baseline run proposes. They're recorded in the ledger and wait for your approval (spec Out of Scope).
- Site metrics on a production build: `--site` measures `next analyze`, not a Vercel deployment.

## Results
- Date:
- Ran by:
- ❌ rows:
