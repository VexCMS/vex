/**
 * Pure math behind the hero demo's two draggable separators (config ↔
 * schema ↔ admin), ported from `design/reference/redesign.js`'s `nudge()`/
 * `cols()`. Framework-free so it's unit-testable with no DOM; `DemoPipeline`
 * holds the `fr` state and a ref to the grid's own width, `PipelineFrame`
 * renders the `role="separator"` handles and wires pointer/keyboard events
 * to these functions.
 *
 * Decision 4 / PROMPT Part D.2: minimum pane widths are config 190px,
 * schema 190px, admin 320px (the admin form needs the most room) — `index`
 * `0` is the config↔schema separator, `1` is schema↔admin.
 *
 * The default split is 27.5% config / 27.5% schema / 45% admin (developer
 * review 2026-12-20: the admin form reads best with the most room, config
 * and schema split the rest evenly) — summing to exactly 100 so each
 * value is also its own default percentage.
 */
export const PANE_FR0: readonly [number, number, number] = [27.5, 27.5, 45]
export const PANE_MIN_PX: readonly [number, number, number] = [190, 190, 320]

/**
 * Nudges the separator at `index` by `deltaPx` of the grid's own
 * `containerWidthPx`, clamped so neither pane crosses its minimum width.
 * Returns `fr` unchanged (a new, equal array) when the move would violate
 * either minimum or the container has no measured width yet.
 */
export function nudgePaneSplit(props: {
  containerWidthPx: number
  deltaPx: number
  fr: readonly [number, number, number]
  index: 0 | 1
}): [number, number, number] {
  const { containerWidthPx, deltaPx, fr, index } = props
  if (containerWidthPx <= 0) {
    return [...fr]
  }
  const total = fr[0] + fr[1] + fr[2]
  const deltaFr = (deltaPx / containerWidthPx) * total
  const minFr = PANE_MIN_PX.map((px) => (px / containerWidthPx) * total) as [number, number, number]
  const a = Math.max(minFr[index], fr[index] + deltaFr)
  const b = fr[index] + fr[index + 1] - a
  if (b < minFr[index + 1]) {
    return [...fr]
  }
  const next = [...fr] as [number, number, number]
  next[index] = a
  next[index + 1] = b
  return next
}

/** The grid's `grid-template-columns`, two 1px separator columns included. */
export function paneGridTemplate(fr: readonly [number, number, number]): string {
  return `minmax(0,${fr[0]}fr) 1px minmax(0,${fr[1]}fr) 1px minmax(0,${fr[2]}fr)`
}

/** The two separators' `aria-valuenow` (each pane split as a percentage of the whole, matching the reference's own rounding). */
export function paneSplitValueNow(fr: readonly [number, number, number]): [number, number] {
  const total = fr[0] + fr[1] + fr[2]
  return [Math.round((fr[0] / total) * 100), Math.round(((fr[0] + fr[1]) / total) * 100)]
}
