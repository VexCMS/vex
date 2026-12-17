import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { ConfigLedgerBlock } from "~/vex.types"

import ConfigLedgerBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

class FakeIntersectionObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  unobserve = vi.fn()
}

afterEach(cleanup)

const BLOCK = {
  blockType: "config_ledger",
  caption: "A Convex query that calls the Local API, then its live result.",
  channelLocal: "CH 06",
  channelResult: "CH 07",
  procLabel: "Your config",
  heading: "One config. Your entire backend.",
  lead: [{ type: "p", children: [{ text: "vex.config.ts is the only place you write your content model." }] }],
  rows: [
    {
      icon: "Braces",
      title: "The Local API",
      description: [{ type: "p", children: [{ text: "Created once in src/vexcms/api.ts." }] }],
      code: 'import { find } from "~/vexcms/api"',
      linkLabel: "Local API docs",
      linkHref: "/docs/local-api",
    },
    {
      icon: "GitBranch",
      title: "Drafts & live preview",
      description: [{ type: "p", children: [{ text: "Publish promotes a draft." }] }],
      code: null,
      linkLabel: null,
      linkHref: null,
    },
  ],
} as unknown as ConfigLedgerBlock

describe("ConfigLedger block", () => {
  it("renders the PROC label, heading and lead", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    render(<ConfigLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("Your config")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "One config. Your entire backend." })).toBeInTheDocument()
    expect(screen.getByText(/vex.config.ts is the only place/)).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it("renders every row's title and description in the checklist", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    render(<ConfigLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("The Local API")).toBeInTheDocument()
    expect(screen.getByText("Created once in src/vexcms/api.ts.")).toBeInTheDocument()
    expect(screen.getByText("Drafts & live preview")).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it("renders a row's optional code and link only when present", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    render(<ConfigLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getAllByText('import { find } from "~/vexcms/api"').length).toBeGreaterThan(0)
    expect(screen.getByRole("link", { name: /Local API docs/ })).toHaveAttribute("href", "/docs/local-api")
    vi.unstubAllGlobals()
  })

  it("renders the Local API reel with the block's channel tags", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    render(<ConfigLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("CH 06")).toBeInTheDocument()
    expect(screen.getByText("CH 07")).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it("renders nothing for an empty rows array", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    const { container } = render(<ConfigLedgerBlockRenderer block={{ ...BLOCK, rows: [] }} />)
    expect(container).toBeEmptyDOMElement()
    vi.unstubAllGlobals()
  })
})
