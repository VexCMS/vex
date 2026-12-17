import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { CodegenShowcaseBlock } from "~/vex.types"

import CodegenShowcaseBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

class FakeIntersectionObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  unobserve = vi.fn()
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
})

afterEach(() => {
  vi.unstubAllGlobals()
  cleanup()
})

const BLOCK = {
  blockType: "codegen_showcase",
  caption: "Two fields are added to a testimonials collection.",
  configChannel: "CH 04",
  heading: "A collection and the schema it generates",
  id: "codegen",
  lead: [{ type: "p", children: [{ text: "Add fields to a collection and save." }] }],
  procLabel: "Codegen",
  schemaChannel: "CH 05",
  terminalChannel: "CH 06",
} as unknown as CodegenShowcaseBlock

describe("CodegenShowcaseBlock", () => {
  it("renders the proc label, heading, lead and every pane's channel tag and filename", () => {
    render(<CodegenShowcaseBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Codegen")).toBeInTheDocument()
    expect(screen.getByText("A collection and the schema it generates")).toBeInTheDocument()
    expect(screen.getByText("Add fields to a collection and save.")).toBeInTheDocument()
    expect(screen.getByText("CH 04")).toBeInTheDocument()
    expect(screen.getByText("CH 05")).toBeInTheDocument()
    expect(screen.getByText("CH 06")).toBeInTheDocument()
    expect(screen.getByText("src/vexcms/collections/testimonials.ts")).toBeInTheDocument()
    expect(screen.getByText("convex/vex.schema.ts")).toBeInTheDocument()
  })

  it("counts the script's added fields into the reel's idle label", () => {
    render(<CodegenShowcaseBlockRenderer block={BLOCK} />)

    expect(screen.getByText("2 fields added")).toBeInTheDocument()
  })
})
