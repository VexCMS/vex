import { describe, expect, it } from "vitest"

import { edgeFadeMaskImage } from "./useEdgeFade"

describe("edgeFadeMaskImage", () => {
  it("returns undefined when nothing overflows either edge", () => {
    expect(edgeFadeMaskImage({ left: false, right: false })).toBeUndefined()
  })

  it("fades only the right edge when more content sits past it", () => {
    expect(edgeFadeMaskImage({ left: false, right: true })).toBe(
      "linear-gradient(to right, black calc(100% - 24px), transparent)"
    )
  })

  it("fades only the left edge when scrolled all the way to the end", () => {
    expect(edgeFadeMaskImage({ left: true, right: false })).toBe(
      "linear-gradient(to left, black calc(100% - 24px), transparent)"
    )
  })

  it("fades both edges when scrolled to the middle", () => {
    expect(edgeFadeMaskImage({ left: true, right: true })).toBe(
      "linear-gradient(to right, transparent, black 24px, black calc(100% - 24px), transparent)"
    )
  })
})
