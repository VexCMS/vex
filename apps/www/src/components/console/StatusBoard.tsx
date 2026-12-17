import type { ReactNode } from "react"

import { cn } from "~/lib/utils"

import { Led } from "./Led"

export interface StatusBoardRow {
  description: ReactNode
  title: ReactNode
}

/**
 * The status board — a grid of lit-LED cards, replacing a filled pill —
 * `design/reference/mission-control.css` `.board`. One `stateLabel` covers
 * every row in a section ("on by default", "shipped"); per Decision 4 that
 * word is a single field on the section, never per-row.
 *
 * The lattice (the thin lines between cards) is the `gap-px` + `bg-border`
 * trick: the `<ul>` paints border colour, each card paints over it with
 * `bg-background`, and the 1px gaps between cards are what show the
 * border colour through. With a responsive `auto-fill` column count, an
 * odd row count can leave the LAST row's trailing columns with no `<li>`
 * at all — nothing paints over the `<ul>`'s border-coloured background
 * there, so it reads as a stray, differently-coloured, bordered box. The
 * trailing filler `<li>` below (`grid-column-end: -1`) always auto-places
 * into whatever column the last real card left off at and spans to the
 * grid's actual last column — however many cells that is, at whatever
 * column count the current width resolves to — and paints `bg-background`
 * over them, same as a real card. It carries no padding/border/content of
 * its own, so: sharing a row with a real card, grid's default
 * `align-items: stretch` expands it to that row's height (masking the
 * gap fully); landing alone in a new row (every column count that divides
 * the row count evenly — no masking needed), its own content height is
 * zero, so the row it's alone in collapses to a hairline, invisible in
 * practice and never shifting anything below the board.
 */
export function StatusBoard(props: { className?: string; rows: readonly StatusBoardRow[]; stateLabel: string; }) {
  return (
    <ul
      className={cn(
        "grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-px overflow-hidden rounded-[4px] border border-border bg-border",
        props.className
      )}
    >
      {props.rows.map((row, index) => (
        <li className="grid grid-cols-[auto_1fr] content-start gap-x-2.5 gap-y-1.5 bg-background p-4" key={index}>
          <Led className="mt-1" on />
          <span className="type-label text-muted-foreground">{props.stateLabel}</span>
          <b className="col-span-2 mt-1.5 text-[15px] leading-normal font-medium text-foreground">{row.title}</b>
          <span className="col-span-2 text-[13.5px] leading-[1.5] text-muted-foreground">{row.description}</span>
        </li>
      ))}
      <li aria-hidden className="[grid-column-end:-1] !m-0 !border-0 !p-0 bg-background" />
    </ul>
  )
}
