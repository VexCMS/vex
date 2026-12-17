"use client"

import type { ReactNode } from "react"

import { useEffect, useRef, useState } from "react"

import type { RailEventDetail } from "~/lib/demoEvents"

import { onRailEvent } from "~/lib/demoEvents"
import { cn } from "~/lib/utils"

import { Led } from "./Led"
import { RailSlot } from "./RailSlot"
import { edgeFadeMaskImage, useEdgeFade } from "./useEdgeFade"
import { useRailAutoHide } from "./useRailAutoHide"

export interface HomeRailFact {
  /** Trailing label, e.g. "field types". */
  label: string
  /** Bolded lead value, e.g. "20". */
  value: ReactNode
}

interface HomeRailValues {
  lastSave: string
  schemaMs: string
  status: string
}

const IDLE_VALUES: HomeRailValues = { status: "watching", lastSave: "—", schemaMs: "—" }

/**
 * The home page's telemetry rail, under the header — `design/reference/
 * mission-control.css` `.rail` in its `data-rail` (demo) mode. `vex dev`
 * status, last save and schema ms follow the hero demo's own playback
 * through `~/lib/demoEvents`' `vx-rail` events; the rest are copy facts
 * passed in as props (`home_hero`'s own fields).
 *
 * Sticky directly under the header (`top-[60px]`, the header's own fixed
 * height) so it never scrolls out of the page; `useRailAutoHide` tucks it
 * up behind the header on scroll-down and brings it back on scroll-up, via
 * `transform` only, so it never shifts layout. The horizontal track
 * (`md:overflow-x-auto`) hides its scrollbar on every engine — the
 * reference's `.rail-in { scrollbar-width: none }` plus the WebKit
 * pseudo-element, since `globals.css`'s global thin scrollbar would
 * otherwise paint a bar across the ticker. With the scrollbar hidden an
 * overflowing last cell would otherwise look like a hard mid-text cut, so
 * `useEdgeFade` masks whichever edge still has more content to a fade
 * instead.
 *
 * Under 768px only the status and last save show, the save slot filling
 * the remaining width, and the rail never scrolls sideways — Decision 4's
 * "Mobile rail" edge case.
 */
export function HomeRail(props: { className?: string; facts: readonly HomeRailFact[]; }) {
  const [values, setValues] = useState<HomeRailValues>(IDLE_VALUES)
  const hidden = useRailAutoHide()
  const trackRef = useRef<HTMLDivElement>(null)
  const maskImage = edgeFadeMaskImage(useEdgeFade(trackRef))

  useEffect(() => onRailEvent((detail) => setValues((previous) => applyRailEvent(previous, detail))), [])

  return (
    <div
      className={cn(
        "sticky top-[60px] z-40 border-b border-border bg-card transition-transform duration-300 ease-[var(--ease-emphasized)] motion-reduce:transition-none",
        hidden && "-translate-y-full",
        props.className
      )}
      data-rail=""
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 md:px-8">
        <div
          aria-label="vex dev telemetry rail"
          className="grid h-[38px] grid-cols-[auto_minmax(0,1fr)] items-stretch overflow-hidden font-label text-[11.5px] text-muted-foreground [scrollbar-width:none] md:flex md:grid-cols-none md:gap-0 md:overflow-x-auto [&::-webkit-scrollbar]:hidden"
          ref={trackRef}
          role="region"
          style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
        >
          <span className="flex shrink-0 items-center gap-2 border-r border-border pr-4">
            <Led on />
            <b className="font-medium text-foreground">vex dev</b>
            <RailSlot value={values.status} widthCh={16} />
          </span>
          <span className="flex min-w-0 items-center gap-2 border-r-0 pr-0 pl-4 md:min-w-fit md:shrink-0 md:border-r md:border-border md:px-4">
            last save
            <RailSlot className="min-w-0 flex-1 md:flex-none" value={values.lastSave} widthCh={20} />
          </span>
          <span className="hidden shrink-0 items-center gap-2 border-r border-border px-4 md:flex">
            schema
            <RailSlot value={values.schemaMs} widthCh={8} />
          </span>
          {props.facts.map((fact, index) => (
            <span
              className="hidden shrink-0 items-center gap-2 border-r border-border px-4 last:border-r-0 md:flex"
              key={index}
            >
              <b className="font-medium text-foreground">{fact.value}</b> {fact.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function applyRailEvent(values: HomeRailValues, detail: RailEventDetail): HomeRailValues {
  switch (detail.type) {
    case "play":
      return { ...IDLE_VALUES }
    case "typing":
      return { ...values, status: "watching" }
    case "save":
      return { ...values, status: "regenerating", lastSave: detail.file }
    case "regen":
      return { ...values, status: "watching", schemaMs: `${detail.ms} ms` }
    case "pause":
      return { ...values, status: "paused" }
    case "end":
      return { ...values, status: "watching" }
  }
}
