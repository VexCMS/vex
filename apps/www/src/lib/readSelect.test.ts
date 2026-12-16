import { describe, expect, it } from "vitest"

import { readSelect } from "./readSelect"

const OPTIONS = ["default", "band"] as const

describe("readSelect", () => {
  it("reads the first element of an array value", () => {
    expect(readSelect({ value: ["band"], options: OPTIONS, fallback: "default" })).toBe("band")
  })

  it("reads a bare string value (a hand-edited document)", () => {
    expect(readSelect({ value: "band", options: OPTIONS, fallback: "default" })).toBe("band")
  })

  it("falls back for an array value outside the option set", () => {
    expect(readSelect({ value: ["inverse"], options: OPTIONS, fallback: "default" })).toBe("default")
  })

  it("falls back for a bare string value outside the option set", () => {
    expect(readSelect({ value: "inverse", options: OPTIONS, fallback: "default" })).toBe("default")
  })

  it("falls back for an empty array", () => {
    expect(readSelect({ value: [], options: OPTIONS, fallback: "default" })).toBe("default")
  })

  it("falls back for null", () => {
    expect(readSelect({ value: null, options: OPTIONS, fallback: "default" })).toBe("default")
  })

  it("falls back for undefined", () => {
    expect(readSelect({ value: undefined, options: OPTIONS, fallback: "default" })).toBe("default")
  })
})
