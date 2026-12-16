import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { ConfigLedgerBlock } from "~/vex.types"

import ConfigLedgerBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "config_ledger",
  eyebrow: "Your config",
  heading: "One config. Your entire backend.",
  lead: [{ type: "p", children: [{ text: "vex.config.ts is the only place you write your content model." }] }],
  columnHeading: "What you call from your app",
  columnTag: "@vexcms/core",
  rows: [
    {
      title: "The Local API",
      description: [{ type: "p", children: [{ text: "Created once in convex/vex.ts." }] }],
      code: 'import { find } from "./vex"',
      linkLabel: "Local API docs",
      linkHref: "/docs/local-api",
    },
    {
      title: "Drafts & live preview",
      description: [{ type: "p", children: [{ text: "Publish promotes a draft." }] }],
      code: null,
      linkLabel: null,
      linkHref: null,
    },
  ],
} as unknown as ConfigLedgerBlock

describe("ConfigLedger block", () => {
  it("renders the eyebrow, heading and lead", () => {
    render(<ConfigLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("Your config")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "One config. Your entire backend." })).toBeInTheDocument()
    expect(screen.getByText(/vex.config.ts is the only place/)).toBeInTheDocument()
  })

  it("renders the ledger column heading, tag and every row's title and description", () => {
    render(<ConfigLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("What you call from your app")).toBeInTheDocument()
    expect(screen.getByText("@vexcms/core")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 4, name: "The Local API" })).toBeInTheDocument()
    expect(screen.getByText("Created once in convex/vex.ts.")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 4, name: "Drafts & live preview" })).toBeInTheDocument()
  })

  it("renders a row's optional code and link only when present", () => {
    render(<ConfigLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText('import { find } from "./vex"')).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Local API docs/ })).toHaveAttribute("href", "/docs/local-api")
  })

  it("renders nothing for an empty rows array", () => {
    const { container } = render(<ConfigLedgerBlockRenderer block={{ ...BLOCK, rows: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
