import { describe, expect, it } from "vitest"

import { computeProcNumbers, type ProcNumberableBlock } from "./ProcNumberProvider"

function block(id: string, blockType: string): ProcNumberableBlock {
  return { id, blockType }
}

describe("computeProcNumbers", () => {
  it("numbers the hero 00, the launch block ∎, and everything else 01… in page order", () => {
    const blocks = [
      block("hero", "home_hero"),
      block("config", "config_ledger"),
      block("convex", "convex_band"),
      block("faq", "faq"),
      block("cta", "cta"),
    ]
    const numbers = computeProcNumbers(blocks)
    expect(numbers.get("hero")).toBe("00")
    expect(numbers.get("config")).toBe("01")
    expect(numbers.get("convex")).toBe("02")
    expect(numbers.get("faq")).toBe("03")
    expect(numbers.get("cta")).toBe("∎")
  })

  it("follows a reorder — numbers are computed from position, never stored", () => {
    const reordered = [block("hero", "home_hero"), block("faq", "faq"), block("config", "config_ledger"), block("cta", "cta")]
    const numbers = computeProcNumbers(reordered)
    expect(numbers.get("hero")).toBe("00")
    expect(numbers.get("faq")).toBe("01")
    expect(numbers.get("config")).toBe("02")
    expect(numbers.get("cta")).toBe("∎")
  })

  it("keeps hero/launch out of the sequence even when they aren't first/last", () => {
    const blocks = [
      block("field_explorer", "field_explorer"),
      block("hero", "page_hero"),
      block("cta", "cta"),
      block("comparison", "comparison"),
    ]
    const numbers = computeProcNumbers(blocks)
    expect(numbers.get("field_explorer")).toBe("01")
    expect(numbers.get("hero")).toBe("00")
    expect(numbers.get("cta")).toBe("∎")
    expect(numbers.get("comparison")).toBe("02")
  })

  it("pads single-digit sequence numbers to two digits", () => {
    const blocks = Array.from({ length: 11 }, (_, index) => block(`b${index}`, "faq"))
    const numbers = computeProcNumbers(blocks)
    expect(numbers.get("b0")).toBe("01")
    expect(numbers.get("b8")).toBe("09")
    expect(numbers.get("b9")).toBe("10")
    expect(numbers.get("b10")).toBe("11")
  })
})
