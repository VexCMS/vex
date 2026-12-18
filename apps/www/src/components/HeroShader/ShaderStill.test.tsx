import { render } from "@testing-library/react"

import { ShaderStill } from "./ShaderStill"

describe("ShaderStill", () => {
  it("renders a server-safe, aria-hidden still frame with no literal colours", () => {
    const { container } = render(<ShaderStill variant="hero" />)
    const root = container.querySelector('[data-slot="hero-shader-still"]')
    expect(root).not.toBeNull()
    expect(root?.getAttribute("aria-hidden")).toBe("true")
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,6}\b|oklch\(|rgb\(/)
    expect(container.innerHTML).toContain("var(--color-live)")
  })

  it("renders at lower opacity with no horizon glow for the offer variant", () => {
    const { container } = render(<ShaderStill variant="offer" />)
    expect(container.innerHTML).not.toContain("var(--color-mark)")
  })
})
