import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { IncludedLedgerBlock } from "~/vex.types"

import IncludedLedgerBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "included_ledger",
  procLabel: "Ready today",
  heading: "What's included today",
  lead: [{ type: "p", children: [{ text: "Everything below is shipped in the published packages." }] }],
  stateLabel: "shipped",
  groups: [
    {
      channel: "SYS 01",
      title: "Content model",
      rows: [
        {
          title: "Schema & type generation",
          description: [{ type: "p", children: [{ text: "Written once, generated everywhere." }] }],
        },
        {
          title: "Globals",
          description: [{ type: "p", children: [{ text: "Singletons for site settings." }] }],
        },
      ],
    },
    {
      channel: "SYS 02",
      title: "Admin",
      rows: [
        {
          title: "Media library",
          description: [{ type: "p", children: [{ text: "A searchable, paginated picker." }] }],
        },
      ],
    },
  ],
} as unknown as IncludedLedgerBlock

describe("IncludedLedger block", () => {
  it("renders the PROC label, heading and lead", () => {
    render(<IncludedLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("Ready today")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "What's included today" })).toBeInTheDocument()
    expect(screen.getByText(/Everything below is shipped/)).toBeInTheDocument()
  })

  it("renders every group's channel tag, title and each row", () => {
    render(<IncludedLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText("SYS 01")).toBeInTheDocument()
    expect(screen.getByText("SYS 02")).toBeInTheDocument()
    expect(screen.getByText("Content model")).toBeInTheDocument()
    expect(screen.getByText("Admin")).toBeInTheDocument()
    expect(screen.getByText("Schema & type generation")).toBeInTheDocument()
    expect(screen.getByText("Singletons for site settings.")).toBeInTheDocument()
    expect(screen.getByText("Media library")).toBeInTheDocument()
  })

  it("computes each group's N of N on count from its own row total", () => {
    render(<IncludedLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getByText(/2 of 2 on/)).toBeInTheDocument()
    expect(screen.getByText(/1 of 1 on/)).toBeInTheDocument()
  })

  it("renders the status board's state label on every row", () => {
    render(<IncludedLedgerBlockRenderer block={BLOCK} />)
    expect(screen.getAllByText("shipped")).toHaveLength(3)
  })

  it("renders nothing for an empty groups array", () => {
    const { container } = render(<IncludedLedgerBlockRenderer block={{ ...BLOCK, groups: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
