import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { ConvexBandBlock } from "~/vex.types"

import ConvexBandBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "convex_band",
  id: "home-convex-band",
  procLabel: "Under the hood",
  heading: "What your project gets from Convex",
  lead: [{ type: "p", children: [{ text: "Vex is built for Convex and nothing else." }] }],
  stateLabel: "on by default",
  moreLabel: "See everything Vex adds",
  moreHref: "/features",
  rows: [
    {
      title: "Scheduling & crons",
      description: [{ type: "p", children: [{ text: "Publish at a time, expire a banner." }] }],
    },
    {
      title: "File storage",
      description: [{ type: "p", children: [{ text: "The media library is Convex storage." }] }],
    },
  ],
} as unknown as ConvexBandBlock

describe("ConvexBand block", () => {
  it("renders the PROC label, heading, lead and more link", () => {
    render(<ConvexBandBlockRenderer block={BLOCK} />)
    expect(screen.getByText("Under the hood")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "What your project gets from Convex" })
    ).toBeInTheDocument()
    expect(screen.getByText(/Vex is built for Convex and nothing else/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /See everything Vex adds/ })).toHaveAttribute("href", "/features")
  })

  it("renders the status board's state label and every row", () => {
    render(<ConvexBandBlockRenderer block={BLOCK} />)
    expect(screen.getAllByText("on by default")).toHaveLength(2)
    expect(screen.getByText("Scheduling & crons")).toBeInTheDocument()
    expect(screen.getByText("Publish at a time, expire a banner.")).toBeInTheDocument()
    expect(screen.getByText("File storage")).toBeInTheDocument()
  })

  it("renders nothing for an empty rows array", () => {
    const { container } = render(<ConvexBandBlockRenderer block={{ ...BLOCK, rows: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
