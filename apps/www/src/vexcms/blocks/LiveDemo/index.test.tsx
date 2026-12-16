import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { LiveDemoBlock } from "~/vex.types"

import LiveDemoBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "live_demo",
  eyebrow: "Build tools for your clients",
  heading: "A panel you can hand to a client.",
  lead: [{ type: "p", children: [{ text: "The admin panel is a route in your own Next.js app." }] }],
  bullets: [
    {
      label: "Live lists",
      text: [{ type: "p", children: [{ text: "Every list view is a Convex subscription." }] }],
    },
    {
      label: "One route",
      text: [{ type: "p", children: [{ text: "app/(vexcms)/admin/[[...path]]/page.tsx", code: true }] }],
    },
  ],
} as unknown as LiveDemoBlock

describe("LiveDemo block", () => {
  it("renders the text column's eyebrow, heading, lead and every bullet", () => {
    render(<LiveDemoBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Build tools for your clients")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "A panel you can hand to a client." })).toBeInTheDocument()
    expect(screen.getByText(/The admin panel is a route in your own Next\.js app/)).toBeInTheDocument()
    expect(screen.getByText("Live lists")).toBeInTheDocument()
    expect(screen.getByText("Every list view is a Convex subscription.")).toBeInTheDocument()
    expect(screen.getByText("One route")).toBeInTheDocument()
    expect(screen.getByText("app/(vexcms)/admin/[[...path]]/page.tsx")).toBeInTheDocument()
  })

  it("renders the settled static Pages table on first render (no island provider needed yet)", () => {
    render(<LiveDemoBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Showing 7 of 7")).toBeInTheDocument()
    expect(screen.getAllByText("Pages").length).toBeGreaterThan(0)
  })

  it("renders no bullets list for an empty bullets array", () => {
    render(<LiveDemoBlockRenderer block={{ ...BLOCK, bullets: [] }} />)

    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })
})
