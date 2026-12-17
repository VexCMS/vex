"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { type ColumnEntry, columnEntryField } from "@vexcms/core"

import { Badge, Button } from "@vexcms/react"
import {
  ListViewContextProvider,
  type ListViewContextState,
  ListViewLayout,
} from "@vexcms/react/admin"
import { useEffect, useMemo, useRef, useState } from "react"

import { Led } from "~/components/console/Led"
import { WindowChrome } from "~/components/console/WindowChrome"
import { cn } from "~/lib/utils"

import {
  formatSampleTimestamp,
  LIVE_DEMO_COLUMN_LABELS,
  LIVE_DEMO_COLUMN_SLUGS,
  LIVE_DEMO_SAMPLE_ROWS,
  liveDemoSampleCollection,
  type SampleLiveDemoRow,
} from "./sampleRows"
import { LIVE_DEMO_TABLE_HEIGHT } from "./StaticLiveDemoTable"

/** One row's Updated At changes on this cadence while the demo is running — matches the design's own `Table()` engine. */
const TICK_INTERVAL_MS = 2600

/** How long a just-updated row's flash animation runs (`--duration-signal`). */
const FLASH_DURATION_MS = 600

type DemoRow = SampleLiveDemoRow & { _flashing: boolean }

/** The demo's column defs, fixed in the design's own order — reads each row's own `_flashing` flag for the Updated At cell's animation. */
const COLUMNS: ColumnDef<DemoRow>[] = LIVE_DEMO_COLUMN_SLUGS.map((column) => ({
  id: column,
  accessorKey: column,
  header: LIVE_DEMO_COLUMN_LABELS[column],
  enableSorting: column === "updatedAt",
  enableHiding: true,
  cell: ({ row }) => {
    const doc = row.original
    if (column === "status") {
      return <Badge>Published</Badge>
    }
    if (column === "title") {
      return <span className="font-semibold text-foreground">{doc.title}</span>
    }
    if (column === "slug") {
      return <span className="font-mono text-muted-foreground">{doc.slug}</span>
    }
    return (
      <span
        className={cn(
          "text-muted-foreground transition-[color,opacity] duration-[var(--duration-signal)]",
          doc._flashing && "text-live opacity-80"
        )}
      >
        {formatSampleTimestamp(doc.updatedAt)}
      </span>
    )
  },
}))

/**
 * The demo's own column-controls state — real `ListViewLayout` menu/drag
 * wiring (Decision: these edits DO change the rendered table, a contained
 * change — only this state + the two context fields below, no new
 * components), not a greyed-out dead end. `title` stays non-hideable
 * (the row's identifying field, same convention the real Pages admin
 * uses for its primary column); the other three can be hidden or
 * reordered, same as a real list view. Resizing/pinning aren't wired —
 * the columns menu (drag-reorder + hide checkboxes) never exposes those,
 * only a header drag handle does, which this fixed `ColumnDef[]` doesn't
 * carry a `size` for.
 */
const INITIAL_COLUMN_ENTRIES: ColumnEntry<string>[] = LIVE_DEMO_COLUMN_SLUGS.map((field) => ({
  field,
}))

/**
 * The real `ListViewLayout` fed this block's bundled sample rows — "the real admin list
 * components from `@vexcms/react`", per the design. No Convex query backs it: `rows` is
 * the static {@link LIVE_DEMO_SAMPLE_ROWS} array, and every URL/selection/column setter on
 * its `ListViewContextProvider` is a no-op, so nothing here can write anywhere.
 *
 * One row's `updatedAt` changes every {@link TICK_INTERVAL_MS} with a flash, like a live
 * subscription with nobody else editing — paused while off-screen (`IntersectionObserver`),
 * while the tab is hidden, or under `prefers-reduced-motion`, and always pausable by hand
 * with the visible Pause/Resume button.
 */
export function LiveDemoTable(props: { channel?: string }) {
  const [rows, setRows] = useState<DemoRow[]>(() =>
    LIVE_DEMO_SAMPLE_ROWS.map((row) => ({ ...row, _flashing: false }))
  )
  const [manuallyPaused, setManuallyPaused] = useState(false)
  const [visible, setVisible] = useState(false)
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden)
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = containerRef.current
    if (!node) {
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry?.isIntersecting ?? false),
      {
        threshold: 0.4,
      }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    function onVisibilityChange() {
      setHidden(document.hidden)
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => document.removeEventListener("visibilitychange", onVisibilityChange)
  }, [])

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    function onChange() {
      setReducedMotion(query.matches)
    }
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  const running = visible && !hidden && !reducedMotion && !manuallyPaused

  useEffect(() => {
    if (!running) {
      return
    }
    const interval = setInterval(() => {
      setRows((previous) => {
        const index = Math.floor(Math.random() * previous.length)
        return previous.map((row, rowIndex) =>
          rowIndex === index
            ? { ...row, updatedAt: Date.now(), _flashing: true }
            : { ...row, _flashing: false }
        )
      })
    }, TICK_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [running])

  useEffect(() => {
    if (!rows.some((row) => row._flashing)) {
      return
    }
    const timeout = setTimeout(() => {
      setRows((previous) => previous.map((row) => ({ ...row, _flashing: false })))
    }, FLASH_DURATION_MS)
    return () => clearTimeout(timeout)
  }, [rows])

  const [columnEntries, setColumnEntries] = useState<ColumnEntry<string>[]>(INITIAL_COLUMN_ENTRIES)
  const columnsByField = useMemo(() => new Map(COLUMNS.map((column) => [column.id!, column])), [])
  const columns = useMemo(
    () =>
      columnEntries
        .filter((entry) => !(typeof entry !== "string" && entry.hidden))
        .map((entry) => columnsByField.get(columnEntryField(entry)))
        .filter((column): column is (typeof COLUMNS)[number] => column !== undefined),
    [columnEntries, columnsByField]
  )

  const contextValue: ListViewContextState = {
    collection: liveDemoSampleCollection,
    urlState: {
      q: undefined,
      qf: undefined,
      sort: undefined,
      filter: undefined,
      size: undefined,
      view: undefined,
      peek: undefined,
      cols: undefined,
      isPending: false,
      isQueryPending: false,
      setQ: () => undefined,
      setQf: () => undefined,
      setSort: () => undefined,
      setFilter: () => undefined,
      setSize: () => undefined,
      setView: () => undefined,
      setPeek: () => undefined,
      setCols: () => undefined,
      applyView: () => undefined,
    },
    selection: {
      selectedIds: [],
      selectedDocs: [],
      setSelectedIds: () => undefined,
      canDelete: false,
    },
    density: "compact",
    onDensityChange: () => undefined,
    columns: columnEntries,
    onColumnsChange: setColumnEntries,
    onColumnsStateChange: setColumnEntries,
    peekWidth: 320,
    peekWidthTouched: false,
    onPeekWidthChange: () => undefined,
    columnMenuEntries: LIVE_DEMO_COLUMN_SLUGS.map((field) => ({
      field,
      label: LIVE_DEMO_COLUMN_LABELS[field],
      hideable: field !== "title",
    })),
    hasActiveView: false,
    isSearchFetching: false,
    filterValueTitles: {},
    setFilterValueTitle: () => undefined,
    viewPrefetch: {
      onTabPointerEnter: () => undefined,
      onTabPointerLeave: () => undefined,
      onTabFocus: () => undefined,
      pendingViewId: undefined,
    },
  }

  return (
    <div className={cn(LIVE_DEMO_TABLE_HEIGHT, "flex flex-col overflow-hidden")} ref={containerRef}>
      <WindowChrome
        channel={props.channel}
        end={
          <span className="inline-flex items-center gap-1.5">
            <Led on />
            live
          </span>
        }
        file="Pages"
        label="Admin"
        labelTone="authored"
      />
      <div className="min-h-0 flex-1">
        <ListViewContextProvider value={contextValue}>
          <ListViewLayout
            canCreate={false}
            canDelete={false}
            collection={liveDemoSampleCollection}
            columns={columns}
            headerExtra={
              <>
                <Button disabled size="sm" variant="outline">
                  Revalidate all
                </Button>
                <Button
                  aria-pressed={manuallyPaused}
                  onClick={() => setManuallyPaused((value) => !value)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {manuallyPaused ? "Resume" : "Pause"}
                </Button>
              </>
            }
            initialPreferences={{
              chipsVisible: false,
              density: "compact",
              peekTab: "fields",
              peekWidth: 320,
            }}
            isDone
            rows={rows}
            tabsSlot={<InertTabsRow />}
            totalCount={rows.length}
          />
        </ListViewContextProvider>
      </div>
    </div>
  )
}

/** Inert "All" view tab row — stands in for `SavedListViewTabs`, which needs a live Convex query this bundled sample data never runs. */
function InertTabsRow() {
  return (
    <div className="flex items-center gap-4 border-b border-border px-1 py-1.5 text-sm text-muted-foreground @container/list">
      <span aria-current="true" className="font-medium text-foreground">
        All
      </span>
      <Button disabled size="sm" variant="ghost">
        + Save view
      </Button>
      <Button className="ml-auto" disabled size="sm" variant="ghost">
        All views
      </Button>
    </div>
  )
}
