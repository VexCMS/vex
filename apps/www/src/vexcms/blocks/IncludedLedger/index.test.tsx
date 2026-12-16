import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { IncludedLedgerBlock } from "~/vex.types"

import IncludedLedgerBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "included_ledger",
  eyebrow: "Everything else",
  heading: "What's included today",
  lead: [{ type: "p", children: [{ text: "Everything below is shipped in the published packages." }] }],
  groups: [
    {
      title: "Content model",
      tag: null,
      rows: [
        {
          title: "Schema & type generation",
          description: [{ type: "p", children: [{ text: "Written once, generated everywhere." }] }],
          code: null,
        },
        {
          title: "Globals",
          description: [{ type: "p", children: [{ text: "Singletons for site settings." }] }],
          code: 'defineGlobal({ slug: "siteSettings" })',
        },
      ],
    },
    {
      title: "Admin",
      tag: null,
      rows: [
        {
          title: "Media library",
          description: [{ type: "p", children: [{ text: "A searchable, paginated picker." }] }],
          code: null,
        },
      ],
    },
  ],
} as unknown as IncludedLedgerBlock

describe("IncludedLedger block", () => {
  it("renders the eyebrow, heading and lead", () => {
    render(<IncludedLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("Everything else")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "What's included today" })).toBeInTheDocument()
    expect(screen.getByText(/Everything below is shipped/)).toBeInTheDocument()
  })

  it("renders every group's title and each row's title and description", () => {
    render(<IncludedLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("Content model")).toBeInTheDocument()
    expect(screen.getByText("Admin")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 4, name: "Schema & type generation" })).toBeInTheDocument()
    expect(screen.getByText("Singletons for site settings.")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 4, name: "Media library" })).toBeInTheDocument()
  })

  it("renders a row's optional code only when present", () => {
    render(<IncludedLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText('defineGlobal({ slug: "siteSettings" })')).toBeInTheDocument()
  })

  it("renders one <details> per group, only the first open", () => {
    const { container } = render(<IncludedLedgerBlockRenderer block={BLOCK} />)
    const details = container.querySelectorAll("details")
    expect(details).toHaveLength(2)
    expect(details[0]?.hasAttribute("open")).toBe(true)
    expect(details[1]?.hasAttribute("open")).toBe(false)
  })

  it("renders nothing for an empty groups array", () => {
    const { container } = render(<IncludedLedgerBlockRenderer block={{ ...BLOCK, groups: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
