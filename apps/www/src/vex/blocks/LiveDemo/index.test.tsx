import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { LiveDemoBlock } from "~/vex.types"

import LiveDemoBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "live_demo",
  channel: "CH 03",
  id: "live-demo-1",
  procLabel: "Build tools for your clients",
  heading: "A panel you can hand to clients.",
  lead: [{ type: "p", children: [{ text: "The admin panel is a route in your own Next.js app." }] }],
  bullets: [
    {
      icon: "Activity",
      label: "Live lists",
      text: [{ type: "p", children: [{ text: "Every list view is a Convex subscription." }] }],
    },
    {
      icon: "Route",
      label: "Your routes",
      text: [{ type: "p", children: [{ text: "Mounted from a page and a layout in your app." }] }],
      proof: "app/(vexcms)/admin/layout.tsx\napp/(vexcms)/admin/[[...path]]/page.tsx",
    },
  ],
} as unknown as LiveDemoBlock

describe("LiveDemo block", () => {
  it("renders the text column's procLabel, heading, lead and every bullet", () => {
    render(<LiveDemoBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Build tools for your clients")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "A panel you can hand to clients." })).toBeInTheDocument()
    expect(screen.getByText(/The admin panel is a route in your own Next\.js app/)).toBeInTheDocument()
    expect(screen.getByText("Live lists")).toBeInTheDocument()
    expect(screen.getByText("Every list view is a Convex subscription.")).toBeInTheDocument()
    expect(screen.getByText("Your routes")).toBeInTheDocument()
    expect(screen.getByText((_, node) => node?.textContent === BLOCK.bullets[1].proof)).toBeInTheDocument()
  })

  it("renders the settled static Pages table on first render (no island provider needed yet)", () => {
    render(<LiveDemoBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Showing 7 of 7")).toBeInTheDocument()
    expect(screen.getAllByText("Pages").length).toBeGreaterThan(0)
  })

  it("renders no checklist for an empty bullets array", () => {
    render(<LiveDemoBlockRenderer block={{ ...BLOCK, bullets: [] }} />)

    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })
})
