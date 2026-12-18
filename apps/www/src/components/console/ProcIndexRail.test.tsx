import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { deriveProcIndexItems, type ProcIndexableBlock, ProcIndexRail } from "./ProcIndexRail"

function mockTrackOverflow(scrollWidth: number, clientWidth: number) {
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, value: scrollWidth })
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: clientWidth })
}

afterEach(() => {
  mockTrackOverflow(0, 0)
})

const BLOCKS: ProcIndexableBlock[] = [
  { blockType: "page_hero", id: "hero" },
  { anchorId: null, blockType: "field_explorer", id: "fe", procLabel: "Field types" },
  { anchorId: "build-tools", blockType: "live_demo", id: "ld", procLabel: "Build tools for your clients" },
  { blockType: "cta", id: "cta" },
]

describe("deriveProcIndexItems", () => {
  it("excludes the hero and the launch block, numbering the rest in order", () => {
    const items = deriveProcIndexItems(BLOCKS)
    expect(items).toEqual([
      { anchorId: "proc-fe", blockId: "fe", label: "Field types", number: "01" },
      { anchorId: "build-tools", blockId: "ld", label: "Build tools for your clients", number: "02" },
    ])
  })

  it("renders nothing for a page with no PROC-labelled blocks", () => {
    const { container } = render(<ProcIndexRail blocks={[{ blockType: "page_hero", id: "hero" }]} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe("ProcIndexRail", () => {
  it("links each entry to its section anchor, with the LED lit on the first", () => {
    render(<ProcIndexRail blocks={BLOCKS} />)
    const links = screen.getAllByRole("link")
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute("href", "#proc-fe")
    expect(links[1]).toHaveAttribute("href", "#build-tools")
    expect(links[0].querySelector(".led")?.className).toContain("led-on")
    expect(links[1].querySelector(".led")?.className).not.toContain("led-on")
  })

  it("is sticky directly under the header and hides its scrollbar", () => {
    const { container } = render(<ProcIndexRail blocks={BLOCKS} />)
    const outer = container.firstElementChild
    expect(outer?.className).toContain("sticky")
    expect(outer?.className).toContain("top-[60px]")
    const nav = screen.getByRole("navigation", { name: "Procedures on this page" })
    expect(nav.className).toContain("[scrollbar-width:none]")
  })

  it("hides on scroll down and reappears on scroll up", () => {
    const { container } = render(<ProcIndexRail blocks={BLOCKS} />)
    const outer = () => container.firstElementChild
    Object.defineProperty(window, "scrollY", { configurable: true, value: 300 })
    fireEvent.scroll(window)
    expect(outer()?.className).toContain("-translate-y-full")

    Object.defineProperty(window, "scrollY", { configurable: true, value: 290 })
    fireEvent.scroll(window)
    expect(outer()?.className).not.toContain("-translate-y-full")
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 })
    fireEvent.scroll(window)
  })

  it("lights whichever section's anchor the IntersectionObserver reports in view", () => {
    let reportVisible: (id: string) => void = () => undefined
    class FakeIntersectionObserver implements IntersectionObserver {
      root = null
      rootMargin = ""
      thresholds: number[] = []
      constructor(private callback: IntersectionObserverCallback) {}
      disconnect = () => undefined
      observe = (el: Element) => {
        reportVisible = (id: string) => {
          this.callback(
            [{ isIntersecting: el.id === id, target: el } as IntersectionObserverEntry],
            this
          )
        }
      }
      takeRecords = () => []
      unobserve = () => undefined
    }
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)

    document.body.innerHTML = '<div id="build-tools"></div>'
    render(<ProcIndexRail blocks={BLOCKS} />)
    const links = screen.getAllByRole("link")
    expect(links[0].querySelector(".led")?.className).toContain("led-on")

    act(() => reportVisible("build-tools"))
    expect(links[1].querySelector(".led")?.className).toContain("led-on")
    expect(links[0].querySelector(".led")?.className).not.toContain("led-on")

    vi.unstubAllGlobals()
  })

  it("fades the right edge instead of cutting off the last entry when the index overflows", () => {
    mockTrackOverflow(1200, 1000)
    render(<ProcIndexRail blocks={BLOCKS} />)
    const nav = screen.getByRole("navigation", { name: "Procedures on this page" }) as HTMLElement
    expect(nav.style.maskImage).toBe("linear-gradient(to right, black calc(100% - 24px), transparent)")
  })
})
