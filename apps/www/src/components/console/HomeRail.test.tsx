import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { HomeRail } from "./HomeRail"

function mockTrackOverflow(scrollWidth: number, clientWidth: number) {
  Object.defineProperty(HTMLDivElement.prototype, "scrollWidth", { configurable: true, value: scrollWidth })
  Object.defineProperty(HTMLDivElement.prototype, "clientWidth", { configurable: true, value: clientWidth })
}

function scrollTo(y: number) {
  Object.defineProperty(window, "scrollY", { configurable: true, value: y })
  fireEvent.scroll(window)
}

afterEach(() => {
  scrollTo(0)
  mockTrackOverflow(0, 0)
})

describe("HomeRail", () => {
  it("renders every fact's label and value", () => {
    render(<HomeRail facts={[{ label: "field types", value: "20" }, { label: "packages", value: "8" }]} />)
    expect(screen.getByText("field types")).toBeInTheDocument()
    expect(screen.getByText("20")).toBeInTheDocument()
    expect(screen.getByText("packages")).toBeInTheDocument()
    expect(screen.getByText("8")).toBeInTheDocument()
  })

  it("stays sticky directly under the header and hides its horizontal scrollbar", () => {
    const { container } = render(<HomeRail facts={[]} />)
    const outer = container.querySelector("[data-rail]")
    expect(outer?.className).toContain("sticky")
    expect(outer?.className).toContain("top-[60px]")
    const track = outer?.querySelector('[aria-label="vex dev telemetry rail"]')
    expect(track?.className).toContain("[scrollbar-width:none]")
    expect(track?.className).toContain("[&::-webkit-scrollbar]:hidden")
  })

  it("hides on scroll down and reappears on any scroll up", () => {
    const { container } = render(<HomeRail facts={[]} />)
    const outer = () => container.querySelector("[data-rail]")
    expect(outer()?.className).not.toContain("-translate-y-full")

    scrollTo(200)
    expect(outer()?.className).toContain("-translate-y-full")

    scrollTo(190)
    expect(outer()?.className).not.toContain("-translate-y-full")
  })

  it("shows again once scrolled back to the top", () => {
    const { container } = render(<HomeRail facts={[]} />)
    const outer = () => container.querySelector("[data-rail]")

    scrollTo(300)
    expect(outer()?.className).toContain("-translate-y-full")

    scrollTo(0)
    expect(outer()?.className).not.toContain("-translate-y-full")
  })

  it("fades the right edge instead of cutting off the last cell when the ticker overflows", () => {
    mockTrackOverflow(1200, 1000)
    const { container } = render(
      <HomeRail facts={[{ label: "core licence", value: "Apache-2.0" }]} />
    )
    const track = container.querySelector('[aria-label="vex dev telemetry rail"]') as HTMLElement
    expect(track.style.maskImage).toBe("linear-gradient(to right, black calc(100% - 24px), transparent)")
  })

  it("applies no mask when the ticker's content fits", () => {
    mockTrackOverflow(500, 1000)
    const { container } = render(<HomeRail facts={[]} />)
    const track = container.querySelector('[aria-label="vex dev telemetry rail"]') as HTMLElement
    expect(track.style.maskImage).toBe("")
  })
})
