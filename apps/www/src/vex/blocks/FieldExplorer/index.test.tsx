import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { FieldExplorerBlock } from "~/vex.types"

import FieldExplorerBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "field_explorer",
  id: "field-explorer-1",
  procLabel: "Field types",
  heading: "Twenty field types, one helper each.",
  lead: [{ type: "p", children: [{ text: "Pick a type to see the config you write and the admin field it renders." }] }],
  footnote: [
    {
      type: "p",
      children: [
        { text: "Plus " },
        { text: "tabs", code: true },
        { text: ", " },
        { text: "collapsible", code: true },
        { text: " layout fields." },
      ],
    },
  ],
  resetLabel: "Reset",
  tryNote: "Try it. Nothing here is saved.",
  types: ["text", "relationship", "array"],
} as unknown as FieldExplorerBlock

describe("FieldExplorerBlock", () => {
  it("renders the section's procLabel, heading and lead", () => {
    render(<FieldExplorerBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Field types")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Twenty field types, one helper each." })).toBeInTheDocument()
    expect(
      screen.getByText("Pick a type to see the config you write and the admin field it renders.")
    ).toBeInTheDocument()
  })

  it("renders the footnote's inline code marks", () => {
    render(<FieldExplorerBlockRenderer block={BLOCK} />)

    expect(screen.getByText("tabs")).toBeInTheDocument()
    expect(screen.getByText("collapsible")).toBeInTheDocument()
  })

  it("shows only the block's selected types, as chips, in the given order", () => {
    render(<FieldExplorerBlockRenderer block={BLOCK} />)

    const chips = screen.getByRole("group", { name: "Field type" })
    const names = within(chips)
      .getAllByText(/^(text|textarea|relationship|array)$/)
      .map((node) => node.textContent)
    expect(names).toEqual(["text", "relationship", "array"])
  })

  it("defaults to the first selected type, in the block's own `types` order", () => {
    render(<FieldExplorerBlockRenderer block={BLOCK} />)

    const chips = screen.getByRole("group", { name: "Field type" })
    expect(within(chips).getByText("text")).toHaveAttribute("aria-pressed", "true")
  })

  it("defaults to whichever type is first, even relationship — no special-cased type", () => {
    render(<FieldExplorerBlockRenderer block={{ ...BLOCK, types: ["relationship", "text", "array"] }} />)

    const chips = screen.getByRole("group", { name: "Field type" })
    expect(within(chips).getByText("relationship")).toHaveAttribute("aria-pressed", "true")
  })

  it("renders nothing when no types are selected", () => {
    const { container } = render(<FieldExplorerBlockRenderer block={{ ...BLOCK, types: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
