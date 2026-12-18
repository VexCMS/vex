import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { RailSlot } from "./RailSlot"

function mockOverflow(scrollWidth: number, clientWidth: number) {
  Object.defineProperty(HTMLSpanElement.prototype, "scrollWidth", { configurable: true, value: scrollWidth })
  Object.defineProperty(HTMLSpanElement.prototype, "clientWidth", { configurable: true, value: clientWidth })
}

function setReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    addEventListener: vi.fn(),
    matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
    media: query,
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

beforeEach(() => {
  setReducedMotion(false)
  mockOverflow(0, 0)
})

afterEach(() => {
  cleanup()
  mockOverflow(0, 0)
})

describe("RailSlot", () => {
  it("keeps its ch width fixed across a value change, so neighbours never shift", () => {
    const { container, rerender } = render(<RailSlot value="watching" widthCh={13} />)
    const box = () => container.querySelector("span")
    expect(box()?.style.width).toBe("13ch")

    rerender(<RailSlot value="regenerating" widthCh={13} />)
    expect(box()?.style.width).toBe("13ch")
  })

  it("does not flash on first mount, only on a value change after that", () => {
    const { container, rerender } = render(<RailSlot value="watching" widthCh={13} />)
    expect(container.querySelector("span")?.className).not.toContain("console-rail-tick")

    rerender(<RailSlot value="paused" widthCh={13} />)
    expect(container.querySelector("span")?.className).toContain("console-rail-tick")
  })

  it("marquees a value that overflows its slot, carrying the full text in title", () => {
    mockOverflow(120, 80)
    const { container } = render(<RailSlot value="posts.ts · a few seconds ago" widthCh={20} />)
    const box = container.querySelector("span")
    const inner = box?.querySelector("span")
    expect(box).toHaveAttribute("title", "posts.ts · a few seconds ago")
    expect(inner?.className).toContain("console-rail-marquee")
    expect(inner?.style.getPropertyValue("--console-ov")).toBe("40px")
  })

  it("never flashes or marquees under reduced motion", () => {
    setReducedMotion(true)
    mockOverflow(120, 80)
    const { container, rerender } = render(<RailSlot value="watching" widthCh={13} />)
    rerender(<RailSlot value="paused" widthCh={13} />)

    const box = container.querySelector("span")
    expect(box?.className).not.toContain("console-rail-tick")
    expect(box?.querySelector("span")?.className).not.toContain("console-rail-marquee")
  })
})
