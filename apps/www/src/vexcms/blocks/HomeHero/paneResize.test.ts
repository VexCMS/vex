import { describe, expect, it } from "vitest"

import { nudgePaneSplit, PANE_FR0, paneGridTemplate, paneSplitValueNow } from "./paneResize"

describe("nudgePaneSplit", () => {
  it("moves the separator proportionally to the drag distance", () => {
    // A small enough move that neither pane crosses its own minimum width
    // under the tighter 27.5%/27.5%/45% default split (developer review
    // 2026-12-20) — the clamping itself has its own test below.
    const next = nudgePaneSplit({ containerWidthPx: 1000, deltaPx: 20, fr: PANE_FR0, index: 0 })
    const total = PANE_FR0[0] + PANE_FR0[1] + PANE_FR0[2]
    expect(next[0]).toBeCloseTo(PANE_FR0[0] + 0.02 * total, 5)
    expect(next[1]).toBeCloseTo(PANE_FR0[1] - 0.02 * total, 5)
    expect(next[2]).toBe(PANE_FR0[2])
  })

  it("clamps the config↔schema separator at the config pane's 190px minimum", () => {
    const next = nudgePaneSplit({ containerWidthPx: 1000, deltaPx: -1_000, fr: PANE_FR0, index: 0 })
    const total = PANE_FR0[0] + PANE_FR0[1] + PANE_FR0[2]
    expect(next[0]).toBeCloseTo((190 / 1000) * total, 5)
  })

  it("refuses a move that would push the admin pane (the larger 320px minimum) below its floor — the whole move, not a partial clamp", () => {
    const next = nudgePaneSplit({ containerWidthPx: 1000, deltaPx: 1_000, fr: PANE_FR0, index: 1 })
    expect(next).toEqual([...PANE_FR0])
  })

  it("is a no-op (not a crash) with an unmeasured (zero-width) container", () => {
    expect(nudgePaneSplit({ containerWidthPx: 0, deltaPx: 100, fr: PANE_FR0, index: 0 })).toEqual([...PANE_FR0])
  })
})

describe("paneSplitValueNow", () => {
  it("reports each separator's position as a percentage of the whole", () => {
    const [first, second] = paneSplitValueNow(PANE_FR0)
    const total = PANE_FR0[0] + PANE_FR0[1] + PANE_FR0[2]
    expect(first).toBe(Math.round((PANE_FR0[0] / total) * 100))
    expect(second).toBe(Math.round(((PANE_FR0[0] + PANE_FR0[1]) / total) * 100))
  })
})

describe("paneGridTemplate", () => {
  it("renders two fixed 1px separator columns between the three fr columns", () => {
    expect(paneGridTemplate([1, 1, 1])).toBe("minmax(0,1fr) 1px minmax(0,1fr) 1px minmax(0,1fr)")
  })
})
