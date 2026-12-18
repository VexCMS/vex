import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import type { RoadmapBlock } from "~/vex.types"

import RoadmapBlockRenderer from "."

afterEach(cleanup)

const BLOCK = {
  blockType: "roadmap",
  heading: "Roadmap",
  plannedHeading: "Next, in order",
  laterHeading: "Later, in no particular order",
  shippedHeading: "Shipped",
  voteLabel: "Vote on what ships first",
  voteHref: "https://github.com/VexCMS/vex/discussions/97",
  items: [
    { feature: "vex init", description: "Adds Vex to an existing app.", phase: ["1"], status: ["in-progress"] },
    { feature: "Plugin launch", description: "Supported plugin API.", phase: ["2"], status: ["planned"] },
    { feature: "Form builder", description: "Forms for site visitors.", phase: ["3"], status: ["planned"] },
    { feature: "Brownfield adoption", description: "Adopt table by table.", phase: ["4"], status: ["planned"] },
    { feature: "Scheduled publishing", description: "Publish at a set time.", status: ["exploring"] },
    { feature: "TanStack Start adapter", description: "A second framework.", status: ["future"] },
    { feature: "20 field types", summary: "text to commitTs included", status: ["shipped"] },
    { feature: "Richtext field", summary: "Plate.js editor", status: ["shipped"] },
  ],
} as unknown as RoadmapBlock

describe("RoadmapBlock grouping and counts", () => {
  it("puts every non-shipped phased item (1-4) under Next, in phase order, and unphased items under Later", () => {
    render(<RoadmapBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Next, in order")).toBeInTheDocument()
    expect(screen.getByText("vex init").closest("ol")).not.toBeNull()
    expect(screen.getByText("Plugin launch").closest("ol")).not.toBeNull()
    expect(screen.getByText("Form builder").closest("ol")).not.toBeNull()
    expect(screen.getByText("Brownfield adoption").closest("ol")).not.toBeNull()
    expect(screen.getByText(/in progress/)).toBeInTheDocument()
    expect(screen.getByText(/fourth/)).toBeInTheDocument()

    expect(screen.getByText("Later, in no particular order")).toBeInTheDocument()
    expect(screen.getByText("Scheduled publishing").closest("ul")).not.toBeNull()
    expect(screen.getByText("TanStack Start adapter").closest("ul")).not.toBeNull()
    expect(screen.getByText("exploring")).toBeInTheDocument()
    expect(screen.getByText("future")).toBeInTheDocument()
    expect(screen.queryByText("phase 4")).not.toBeInTheDocument()
  })

  it("derives filter counts from items, counting every non-shipped status as Planned", () => {
    render(<RoadmapBlockRenderer block={BLOCK} />)

    expect(screen.getByRole("button", { name: "All 8" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Planned 6" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Shipped 2" })).toBeInTheDocument()
  })
})
