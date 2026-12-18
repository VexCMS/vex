"use client"

import { useEffect, useRef, useState } from "react"

import { cn } from "~/lib/utils"

import type { ProcLabeledBlock } from "./ProcNumberProvider"

import { Led } from "./Led"
import { procAnchorId } from "./procAnchor"
import { computeProcNumbers, isProcLabeled } from "./ProcNumberProvider"
import { edgeFadeMaskImage, useEdgeFade } from "./useEdgeFade"
import { useRailAutoHide } from "./useRailAutoHide"

/** The minimal shape `deriveProcIndexItems`/`ProcIndexRail` need from a block value. */
export interface ProcIndexableBlock extends ProcLabeledBlock {
  anchorId?: null | string
}

export interface ProcIndexItem {
  anchorId: string
  blockId: string
  label: string
  number: string
}

/**
 * The page's procedure index — every block with a `procLabel`, excluding
 * the hero and the launch sequence, in page order. No block of its own:
 * decision 4's "other pages' rail" is always derived straight from the
 * page's own blocks. Shares `isProcLabeled` with `useProcCount`, so a
 * hero's "N procedures" meta always matches this list's length.
 */
export function deriveProcIndexItems(blocks: readonly ProcIndexableBlock[]): ProcIndexItem[] {
  const numbers = computeProcNumbers(blocks)
  return blocks.filter(isProcLabeled).map((block) => ({
    blockId: block.id,
    number: numbers.get(block.id) ?? "00",
    label: block.procLabel!,
    anchorId: procAnchorId({ anchorId: block.anchorId, blockId: block.id }),
  }))
}

/**
 * A secondary page's rail — the procedure index, each entry linking to its
 * section — `design/reference/mission-control.css` `.rail` in its
 * non-`data-rail` (index) mode. Renders nothing for a page with no
 * PROC-labelled sections (e.g. before a hero worker adopts `procLabel`).
 *
 * Sticky directly under the header and auto-hiding on scroll, identically
 * to `HomeRail` (shared `useRailAutoHide`). The lit LED tracks whichever
 * section is currently in view (`useActiveAnchorId`'s `IntersectionObserver`)
 * instead of always the first entry — this rail doubles as in-page nav.
 * The scrollbar-hidden track also shares `HomeRail`'s `useEdgeFade`, so an
 * overflowing last entry fades instead of cutting off mid-text.
 */
export function ProcIndexRail(props: { blocks: readonly ProcIndexableBlock[]; className?: string }) {
  const items = deriveProcIndexItems(props.blocks)
  const hidden = useRailAutoHide()
  const activeAnchorId = useActiveAnchorId(items.map((item) => item.anchorId))
  const trackRef = useRef<HTMLElement>(null)
  const maskImage = edgeFadeMaskImage(useEdgeFade(trackRef))
  if (items.length === 0) {return null}

  return (
    <div
      className={cn(
        "sticky top-[60px] z-40 border-b border-border bg-card transition-transform duration-300 ease-[var(--ease-emphasized)] motion-reduce:transition-none",
        hidden && "-translate-y-full",
        props.className
      )}
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 md:px-8">
        <nav
          aria-label="Procedures on this page"
          className="flex h-[38px] items-stretch gap-0 overflow-x-auto [scrollbar-width:none] font-label text-[11.5px] text-muted-foreground [&::-webkit-scrollbar]:hidden"
          ref={trackRef}
          style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
        >
          {items.map((item) => (
            <a
              className="flex shrink-0 items-center gap-2 border-r border-border px-4 text-inherit no-underline first:pl-0 last:border-r-0 hover:text-foreground"
              href={`#${item.anchorId}`}
              key={item.blockId}
            >
              <Led on={item.anchorId === activeAnchorId} />
              <b className="font-medium text-foreground">{item.number}</b> {item.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  )
}

/**
 * Which of `anchorIds`' sections is currently in view — the entry nearest
 * the rail's own bottom edge among those intersecting, tracked via one
 * `IntersectionObserver` per mount. `rootMargin`'s top offset clears the
 * header (60px) and this rail (38px) plus a little breathing room; its
 * bottom offset (-70%) keeps a section "current" until it's mostly scrolled
 * past, instead of flipping the instant its top crosses the fold.
 *
 * Falls back to the first anchor id (no observer needed) outside the
 * browser and when `IntersectionObserver` is unavailable (jsdom in tests).
 */
function useActiveAnchorId(anchorIds: readonly string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(anchorIds[0])

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || anchorIds.length === 0) {return}
    const elements = anchorIds.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null)
    if (elements.length === 0) {return}

    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {visible.add(entry.target.id)} else {visible.delete(entry.target.id)}
        }
        const next = anchorIds.find((id) => visible.has(id))
        if (next) {setActive(next)}
      },
      { rootMargin: "-110px 0px -70% 0px", threshold: 0 }
    )
    for (const element of elements) {observer.observe(element)}
    return () => observer.disconnect()
  }, [anchorIds.join("|")]) // eslint-disable-line react-hooks/exhaustive-deps -- stable join, not the array identity

  return active
}
