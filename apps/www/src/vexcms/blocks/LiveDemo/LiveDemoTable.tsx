"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { useEffect, useMemo, useRef, useState } from "react"

import { Badge, Button } from "@vexcms/react"
import { ListViewContextProvider, ListViewLayout, type ListViewContextState } from "@vexcms/react/admin"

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
          doc._flashing && "text-live opacity-80",
        )}
      >
        {formatSampleTimestamp(doc.updatedAt)}
      </span>
    )
  },
}))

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
      <Button aria-label="More views" className="ml-auto" disabled size="sm" variant="ghost">
        All views
      </Button>
    </div>
  )
}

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
export function LiveDemoTable() {
  const [rows, setRows] = useState<DemoRow[]>(() => LIVE_DEMO_SAMPLE_ROWS.map((row) => ({ ...row, _flashing: false })))
  const [manuallyPaused, setManuallyPaused] = useState(false)
  const [visible, setVisible] = useState(false)
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden)
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false), {
      threshold: 0.4,
    })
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
    if (!running) return
    const interval = setInterval(() => {
      setRows((previous) => {
        const index = Math.floor(Math.random() * previous.length)
        return previous.map((row, rowIndex) =>
          rowIndex === index ? { ...row, updatedAt: Date.now(), _flashing: true } : { ...row, _flashing: false },
        )
      })
    }, TICK_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [running])

  useEffect(() => {
    if (!rows.some((row) => row._flashing)) return
    const timeout = setTimeout(() => {
      setRows((previous) => previous.map((row) => ({ ...row, _flashing: false })))
    }, FLASH_DURATION_MS)
    return () => clearTimeout(timeout)
  }, [rows])

  const columns = useMemo(() => COLUMNS, [])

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
    columns: LIVE_DEMO_COLUMN_SLUGS.map((field) => ({ field })),
    onColumnsChange: () => undefined,
    onColumnsStateChange: () => undefined,
    peekWidth: 320,
    peekWidthTouched: false,
    onPeekWidthChange: () => undefined,
    columnMenuEntries: LIVE_DEMO_COLUMN_SLUGS.map((field) => ({
      field,
      label: LIVE_DEMO_COLUMN_LABELS[field],
      hideable: false,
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
    <div className={cn(LIVE_DEMO_TABLE_HEIGHT, "overflow-hidden")} ref={containerRef}>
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
          initialPreferences={{ chipsVisible: false, density: "compact", peekTab: "fields", peekWidth: 320 }}
          isDone
          rows={rows}
          tabsSlot={<InertTabsRow />}
          totalCount={rows.length}
        />
      </ListViewContextProvider>
    </div>
  )
}
