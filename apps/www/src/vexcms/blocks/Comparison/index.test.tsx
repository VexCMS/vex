import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { ComparisonBlock } from "~/vex.types"

import ComparisonBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

const block: ComparisonBlock = {
  blockType: "comparison",
  fromLabel: "In Payload",
  heading: "How Payload concepts map to Vex",
  id: "comparison",
  rows: [
    { from: "CollectionConfig", to: "defineCollection", note: [{ children: [{ text: "Same shapes, typed field helpers." }], type: "p" }] },
    { from: "Blocks field", to: "blocks", note: [{ children: [{ text: "A typed discriminated union." }], type: "p" }] },
  ],
  toLabel: "In Vex",
}

describe("Comparison block", () => {
  afterEach(cleanup)

  it("renders nothing with no rows", () => {
    const { container } = render(<ComparisonBlockRenderer block={{ ...block, rows: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("renders every row's from and to terms, and the column labels", () => {
    render(<ComparisonBlockRenderer block={block} />)

    expect(screen.getByText("In Payload")).toBeInTheDocument()
    expect(screen.getByText("In Vex")).toBeInTheDocument()
    expect(screen.getByText("CollectionConfig")).toBeInTheDocument()
    expect(screen.getByText("defineCollection")).toBeInTheDocument()
    expect(screen.getByText("Blocks field")).toBeInTheDocument()
  })
})
