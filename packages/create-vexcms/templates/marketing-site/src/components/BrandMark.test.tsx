// @vitest-environment jsdom
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { BrandMark } from "./BrandMark"

describe("BrandMark", () => {
  it("defaults to the trace mark", () => {
    const { container } = render(<BrandMark />)
    const path = container.querySelector("path")
    expect(path).not.toBeNull()
    expect(path?.getAttribute("fill")).toBe("currentColor")
    expect(path?.getAttribute("d")).toContain("5.392")
  })

  it.each(["trace", "key"] as const)("renders the %s variant", (variant) => {
    const { container } = render(<BrandMark variant={variant} />)
    expect(container.querySelector("svg")).not.toBeNull()
    expect(container.querySelector("mask")).toBeNull()
  })

  it("draws the key as two filled pieces of one path, no mask", () => {
    const { container } = render(<BrandMark variant="key" />)
    const path = container.querySelector("path")
    expect(path?.getAttribute("d")).toContain("ZM1 6.5")
  })
})
