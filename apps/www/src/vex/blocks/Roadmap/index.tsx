import type { BlockComponentProps } from "@vexcms/react"

import { useState } from "react"

import type { RoadmapBlock } from "~/vex.types"

import { StatusBoard } from "~/components/console/StatusBoard"
import { Container } from "~/components/Container"
import { PhoneDetails } from "~/components/PhoneDetails"
import { SectionHeader } from "~/components/SectionHeader"
import { SectionShell } from "~/components/SectionShell"
import { readSelect } from "~/lib/readSelect"
import { cn } from "~/lib/utils"

import { ROADMAP_PHASES, ROADMAP_STATUSES } from "./config"

export { roadmapBlock } from "./config"

type RoadmapFilter = "all" | "planned" | "shipped"
type RoadmapItem = RoadmapBlock["items"][number]
type RoadmapStatus = (typeof ROADMAP_STATUSES)[number]

const PHASE_ORDINAL: Record<string, string> = { "1": "first", "2": "second", "3": "third", "4": "fourth" }

/**
 * Roadmap — a filtered three-way split: a "Next" timeline (every non-shipped
 * item with a phase, 1–4, in phase order), a "Later" list (everything else
 * not shipped — unphased, any of the four non-shipped statuses), and a
 * "Shipped" ledger. Filter counts are derived from `items` on every render,
 * never stored, so an editor adding an item never has to also update a
 * count field. "Planned" in the filter means every non-shipped status, not
 * only `status: "planned"` — an `in-progress`, `exploring` or `future` item
 * is still counted and shown there.
 */
export default function RoadmapBlock({ block }: BlockComponentProps<RoadmapBlock>) {
  const {
    heading,
    filterNote,
    items,
    laterHeading,
    plannedHeading,
    procLabel,
    procLabelRight,
    shippedHeading,
    shippedStateLabel,
    subheading,
    voteHref,
    voteLabel,
    ...section
  } = block
  const all = items ?? []
  const [filter, setFilter] = useState<RoadmapFilter>("all")

  if (all.length === 0) {return null}

  const { later, next, shipped } = partitionItems(all)
  const plannedCount = next.length + later.length
  const shippedCount = shipped.length

  const showNext = filter !== "shipped" && next.length > 0
  const showLater = filter !== "shipped" && later.length > 0
  const showShipped = filter !== "planned" && shipped.length > 0

  return (
    <SectionShell
      anchorId={section.anchorId}
      blockId={block.id}
      joinPrevious={section.joinPrevious}
      procLabel={procLabel}
      procMeta={procLabelRight}
      tone={section.tone}
    >
      <Container>
        <SectionHeader heading={heading} subheading={subheading} />

        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div aria-label="Filter roadmap" className="flex gap-2 lg:hidden" role="group">
            {([
              ["all", "All", all.length],
              ["planned", "Planned", plannedCount],
              ["shipped", "Shipped", shippedCount],
            ] as const).map(([value, label, count]) => (
              <button
                aria-pressed={filter === value}
                className={cn(
                  "rounded-sm border border-border px-3 py-1.5 font-mono text-xs",
                  filter === value ? "bg-foreground text-background" : "text-muted-foreground"
                )}
                key={value}
                onClick={() => setFilter(value)}
                type="button"
              >
                {label} <span className="tabular-nums">{count}</span>
              </button>
            ))}
          </div>
          {filterNote ? <span className="font-mono text-xs text-muted-foreground">{filterNote}</span> : null}
        </div>

        <div className="grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <div className="space-y-8">
            {showNext ? (
              <PhoneDetails defaultOpenOnPhone summary={<h3 className="-my-[2px] mb-4 py-[2px] text-sm font-semibold">{plannedHeading}</h3>}>
                <NextTimeline items={next} />
              </PhoneDetails>
            ) : null}
            {showLater ? (
              <PhoneDetails summary={<h3 className="-my-[2px] mb-4 py-[2px] text-sm font-semibold">{laterHeading}</h3>}>
                <LaterList items={later} />
                {voteLabel && voteHref ? (
                  <a className="mt-4 inline-block text-xs font-medium text-primary" href={voteHref}>
                    {voteLabel} →
                  </a>
                ) : null}
              </PhoneDetails>
            ) : null}
          </div>
          {showShipped ? (
            <PhoneDetails
              summary={
                <h3 className="-my-[2px] mb-4 py-[2px] text-sm font-semibold">
                  {shippedHeading} · {shippedCount}
                </h3>
              }
            >
              <ShippedBoard items={shipped} stateLabel={shippedStateLabel ?? "shipped"} />
            </PhoneDetails>
          ) : null}
        </div>
      </Container>
    </SectionShell>
  )
}

function LaterList({ items }: { items: RoadmapItem[] }) {
  return (
    <ul className="divide-y divide-border border-t border-border">
      {items.map((item, index) => {
        const status = readStatus(item)
        const muted = status === "exploring" || status === "future"
        return (
          <li className="grid gap-0.5 py-3" key={`${item.feature}-${index}`}>
            <p className={cn("text-[15px] font-semibold", muted ? "text-muted-foreground" : "text-foreground")}>
              {item.feature}
              {muted ? (
                <span className="ml-2 rounded-full border border-border px-2 py-0.5 align-middle font-mono text-[11px] font-normal text-muted-foreground">
                  {status}
                </span>
              ) : null}
            </p>
            {item.description ? (
              <p className="text-sm leading-[1.6] text-pretty text-muted-foreground">{item.description}</p>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

function NextTimeline({ items }: { items: RoadmapItem[] }) {
  return (
    <ol className="relative space-y-6 pl-10">
      <span aria-hidden className="absolute top-2 bottom-2 left-3 w-px bg-hairline-strong" />
      {items.map((item, index) => {
        const phase = readPhase(item)
        const status = readStatus(item)
        const isNext = index === 0
        return (
          <li className="relative" key={`${item.feature}-${index}`}>
            <span
              aria-hidden
              className={cn(
                "absolute top-0 -left-10 flex size-6 items-center justify-center rounded-full border bg-background font-mono text-[11px] font-medium",
                isNext ? "border-primary text-primary ring-4 ring-mark" : "border-hairline-strong text-muted-foreground"
              )}
            >
              {phase ?? index + 1}
            </span>
            <p className="font-mono text-xs text-muted-foreground">
              After 0.1.0{phase ? ` · ${PHASE_ORDINAL[phase] ?? phase}` : ""}
              {status === "in-progress" ? " · in progress" : ""}
            </p>
            <h4 className="mt-1 text-[15px] font-semibold text-foreground">{item.feature}</h4>
            {item.description ? (
              <p className="mt-1.5 text-sm leading-[1.6] text-pretty text-muted-foreground">{item.description}</p>
            ) : null}
            {item.linkLabel && item.linkHref ? (
              <a className="mt-1.5 inline-block text-xs font-medium text-primary" href={item.linkHref}>
                {item.linkLabel} →
              </a>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * Next = every non-shipped item with a phase (1–4), in phase order. Later =
 * every other non-shipped item (unphased, whatever its specific status).
 * Shipped = status "shipped", regardless of phase. The five-status select
 * is kept — `in-progress`, `exploring` and `future` only change the node
 * style within Next/Later, never the bucket.
 */
function partitionItems(items: RoadmapItem[]) {
  const next: RoadmapItem[] = []
  const later: RoadmapItem[] = []
  const shipped: RoadmapItem[] = []
  for (const item of items) {
    const status = readStatus(item)
    if (status === "shipped") {
      shipped.push(item)
      continue
    }
    if (readPhase(item)) {
      next.push(item)
    } else {
      later.push(item)
    }
  }
  next.sort((a, b) => Number(readPhase(a) ?? "0") - Number(readPhase(b) ?? "0"))
  return { next, later, shipped }
}

function readPhase(item: RoadmapItem) {
  const value = Array.isArray(item.phase) ? item.phase[0] : item.phase
  return value && (ROADMAP_PHASES as readonly string[]).includes(value) ? value : undefined
}

function readStatus(item: RoadmapItem): RoadmapStatus {
  return readSelect({ value: item.status, options: ROADMAP_STATUSES, fallback: "planned" })
}

/**
 * The shipped list's `StatusBoard` carries far more rows than its other
 * callers (`ConvexBand`/`IncludedLedger`, a handful of items each) — the
 * className overrides below only drop its own doubled gap (the grid's
 * `gap-y-1.5` plus an identical `mt-1.5` on the title) and tighten its
 * padding/line-height, never touching the shared component other callers
 * rely on.
 */
function ShippedBoard({ items, stateLabel }: { items: RoadmapItem[]; stateLabel: string }) {
  return (
    <StatusBoard
      className="[&_li]:p-3.5 [&_b]:mt-0 [&_b]:leading-[1.3]"
      rows={items.map((item) => ({ description: item.summary, title: item.feature }))}
      stateLabel={stateLabel}
    />
  )
}
