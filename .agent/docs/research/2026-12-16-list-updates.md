# List-view updates: do rows animate, and how do rapid updates arrive?

Spec: `2026-12-16-control-room`, design/PROMPT.md Part F. Written before the
opt-in per-cell change pulse (Part F3) is designed, because the pulse's
scope — coalescing, per-cell throttling, skipping the current user's own
edits — depends on what the client actually receives today.

## F1. Do list views animate changed values today?

**No.** Confirmed on current main (2026-12-16), matching the 2026-12-10
snapshot cited in the prompt.

- `DataTableBody` (`packages/react/src/ui/data-table/DataTable/DataTableBody.tsx:230-335`)
  renders `table.getRowModel().rows` straight into `<TableRow key={row.id}>` /
  `<TableCell>`. There is no changed-value detection, no diffing against the
  previous render's cell values, and no CSS class or animation hook tied to
  "this cell's value just changed." The only per-row styling branch is
  `data-state={row.getIsSelected() ? "selected" : row.original._id ===
  highlightedRowId ? "highlighted" : undefined}` (line 241), and
  `highlightedRowId` is wired from `urlState.peek` (`ListViewLayout.tsx:247`,
  `CollectionListView/index.tsx:920`) — the row opened in the Inspect/peek
  panel, unrelated to value changes.
- Rows are keyed by document id, not array index: `getRowId: (row) =>
  row._id` (`DataTable/index.tsx:425`), with the deliberate doc comment at
  line 283-285 explaining why (a deleted row loses its key outright rather
  than a stale index pointing at a different row). React therefore reuses
  the same DOM node for a row whose `_id` is unchanged across renders — a
  value update is an ordinary React re-render of that `<TableCell>`'s
  children, painted instantly with whatever style the cell already has.
  Nothing fades, flashes, or highlights.
- **Re-sort.** Sorting is server-side, not TanStack's: `useReactTable` is
  called with `enableSorting: false` and the comment "VexCMS sorts by
  exactly one `{ field, order }` … `sort`/`onSortChange` are read directly by
  `DataTableHeader`, never fed into this table's own sorting state"
  (`DataTable/index.tsx:417-421`). The `data` array handed to `useReactTable`
  is already in the order the server returned it (see F2 below — each
  subscription push is a freshly-sorted page). So when a document's field
  changes in a way that moves it in the active sort, the very next render
  already has it at its new array index; `table.getRowModel().rows.map(...)`
  (`DataTableBody.tsx:232`) emits the `<TableRow>` elements in that new
  order on that same render. There is no FLIP/reorder transition — the row
  simply appears at its new position the next time the DOM is reconciled,
  with its previous position's row slot now occupied by whatever row is now
  there. On a *busy* table, this reads visually as values "jumping" between
  rows with no animation cue that a move happened at all — a motivating
  detail for the per-cell pulse's "pulses only the changed cell, never a
  row" scope, since a reordering row has no single cell whose content is
  stable enough to pulse at its new position.

## F2. How do rapid updates reach the client?

`CollectionListView` does not call `convex/react`'s `useQuery` directly. It
goes through `usePaginatedQuery` (`packages/react/src/hooks/usePaginatedQuery.ts`),
which wraps `@tanstack/react-query`'s `useQuery` + `convexQuery` from
`@convex-dev/react-query` (`usePaginatedQuery.ts:353-365`). That adapter is a
thin bridge: Convex's own sync engine still owns the subscription and the
push protocol: TanStack Query is just the cache `usePaginatedQuery` reads
from, confirmed by this hook's own doc comment at `usePaginatedQuery.ts:288-296` — "Convex's own React Query integration pushes a LIVE update straight
into the cache via `queryClient.setQueryData` (…`ConvexQueryClient.onUpdateQueryKeyHash`)
rather than through a tracked `queryFn` refetch."

**What a subscriber receives, per Convex's own docs:**

- Each `useQuery` subscription is a subscription to a query *function's
  result*, not a change stream. Per [Convex React → Reactivity](https://docs.convex.dev/client/react/overview#reactivity):
  "when the underlying data changes in your database, your component
  rerenders with the new query result" — a full, freshly-computed result,
  not a diff the app has to apply.
- Convex's sync engine tracks each query's **read set** (the index ranges it
  read) and watches the transaction log for entries that overlap it. Per
  ["How Convex Works"](https://stack.convex.dev/how-convex-works) (Convex's
  own engineering writeup): "the subscription manager … walks over the
  transaction log once and efficiently determines whether the entry
  overlaps with any active subscription's read set… Once the subscription
  manager finds an intersection, it pushes a message to the appropriate sync
  worker session, which then reruns the query" (§"Starting it up: The sync
  engine"). The rerun always reads the *current* snapshot, not a replay of
  each log entry — so:
  - **Every committed mutation is not necessarily its own delivered
    result.** If several mutations commit before the subscription
    manager's log walk catches up (or before the rerun + push for the
    previous intersection finishes), one walk/rerun covers all of them and
    the client gets a single push reflecting the latest state, not N pushes.
  - **Several commits can land in one update**, by the same mechanism — a
    rerun just answers "what does this query return right now," so any
    number of writes that happened since the last push collapse into one
    result.
  - **Consistency, not literal coalescing, is the documented guarantee.**
    [Convex React → Consistency](https://docs.convex.dev/client/react/overview#consistency):
    "Convex React ensures that your application always renders a consistent
    view of the query results based on a single state of the underlying
    database." Convex does not document a guaranteed debounce/batch window
    for how many rapid commits get folded into a single push versus
    delivered as separate pushes — that depends on server-side scheduling
    and round-trip timing the docs don't expose as a tunable. What is
    guaranteed is that the client never sees a torn/inconsistent
    intermediate state, and never needs to apply deltas itself.
  - In `usePaginatedQuery`, the effect that syncs a fresh push into
    `allResults` (`usePaginatedQuery.ts:443-508`) replaces the whole
    first page wholesale — `setAllResults(result.page)` — on every settled
    push for `cursor === null`. There is no per-push diffing in this
    codebase either; each push is treated as a complete new snapshot.

**Options for keeping a busy table calm**, with trade-offs:

| Option | How it would work here | Trade-off |
|---|---|---|
| Client-side coalescing — one paint per animation frame | Debounce the `setAllResults`/`setAllResults((prev) => …)` sync effect (`usePaginatedQuery.ts:484,494`) with `requestAnimationFrame`, so multiple pushes inside one frame commit once. | Cheap, no server change. Only smooths pushes that land within the same frame; a steady trickle of one push per 50ms still re-renders 20×/s. Doesn't reduce bandwidth. |
| Client-side coalescing — throttled per cell | Diff the incoming page against the previous one per cell, and at most flash/pulse a given cell once per second (exactly Part F3's own scoped behavior: "at most once per cell per second," "coalesced per animation frame"). | Targets the *visual* noise specifically (Part F3's actual problem), not the data itself — the full page is still re-fetched and re-rendered on every push; this only throttles the pulse animation, not table re-renders. |
| Batching writes into fewer mutations | Have the write side (e.g. a bulk-edit action, an import, a webhook handler) group multiple document changes into one mutation call instead of N separate ones. | Removes the problem at the source — one mutation is one transaction, one log timestamp, one rerun. Only works where the *caller* controls batching; doesn't help many independent users/processes editing concurrently. |
| An aggregate or "last changed" table | Convex's own [`@convex-dev/aggregate`](https://www.convex.dev/components/aggregate) component (denormalized counts/sums with `O(log n)` reads) or a hand-rolled "last changed" row per document, updated via [database triggers](https://stack.convex.dev/triggers), so the list view's own `find` query stays untouched while a separate lightweight query answers "what changed recently" for UI purposes. | Adds a second subscribed query and a sync mechanism to keep the aggregate consistent with writes (triggers run inside the same mutation, so consistency is free; the component itself is Convex-maintained). Overkill if the only goal is an animation cue. |
| Pagination limits | `usePaginatedQuery`'s own `clientPageSize` already caps the visible page; Convex's best-practices docs recommend this generally — ["Only use `.collect` with a small number of results"](https://docs.convex.dev/understanding/best-practices/#only-use-collect-with-a-small-number-of-results): "If there's a chance the number of results is large (say 1000+ documents), you should use an index to filter the results further before calling `.collect`, or find some other way to avoid loading all the documents such as using pagination." | Bounds the *size* of each push (fewer rows to re-render per update), but does nothing about *frequency* — a busy table of 20 visible rows can still repaint every few hundred ms regardless of total collection size. |

**Net read for Part F3's design:** the busy-table problem is purely a
client-side rendering-noise problem, not a protocol one — Convex already
delivers one consistent snapshot per effective push, never partial diffs the
client must reconcile. The per-cell pulse therefore only needs to diff
consecutive `allResults` arrays (by `_id` → by field) and throttle/coalesce
the *animation*, not the data fetch itself.

## F3. Backlog item: opt-in per-cell change pulse

Added to `.agent/docs/product/backlog.md` (see that file for the full entry,
API shape, and test plan). Summary:

- **Scope** (from the prompt, unchanged): off by default; toggled per
  collection (`admin.list.changePulse`, alongside the existing `admin.view`
  shape in `packages/core/src/collections/types.ts:338-344`) and per user
  (same consolidated `vex-admin` cookie `writeAdminCookie`/
  `writeListViewDensityCookie` already use —
  `packages/react/src/collections/listView/writeListViewConfigCookies.ts:16-18`
  — not a new per-user DB row); pulses only the changed cell via the
  existing `[data-cell-pulse]` keyframe already vendored in
  `design/brand/globals.css:577-592` (900ms, reduced-motion override at
  `:615-617`); at most once per cell per second; coalesced per animation
  frame; skipped for the current user's own edits; skipped under reduced
  motion; skipped when more than N cells changed in one update (then just
  update values, per F1/F2 above — this is the existing, undecorated
  behavior).
- **Grounding**: F1 (no change animation exists anywhere in
  `DataTableBody`/`CollectionListView` today — this is wholly new) and F2
  (the client only ever sees full-snapshot pushes, so the diff that drives
  the pulse has to be computed client-side against the previous snapshot;
  no server protocol change needed).
