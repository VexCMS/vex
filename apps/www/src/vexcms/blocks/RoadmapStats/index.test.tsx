import { render, screen } from "@testing-library/react"

import type { RoadmapStatsBlock } from "~/vex.types"

import RoadmapStatsBlockRenderer from "."

const block: RoadmapStatsBlock = {
  anchorId: null,
  blockName: "Roadmap Stats",
  blockType: "roadmap_stats",
  id: "roadmap-stats-1",
  items: [
    { label: "field types", monoNote: false, note: "From text and select to blocks, relationships and richtext", value: "20" },
    { label: "packages", monoNote: true, note: "core · react · next · cli", value: "8" },
    { label: "on npm today", monoNote: false, note: "0.1.0 tags when the launch checklist is done", value: "0.1.0-alpha" },
  ],
}

describe("RoadmapStats block", () => {
  it("renders every stat's value, label and note", () => {
    render(<RoadmapStatsBlockRenderer block={block} />)
    expect(screen.getByText("20")).not.toBeNull()
    expect(screen.getByText("field types")).not.toBeNull()
    expect(screen.getByText("core · react · next · cli")).not.toBeNull()
    expect(screen.getByText("0.1.0-alpha")).not.toBeNull()
  })

  it("renders nothing for an empty items array", () => {
    const { container } = render(<RoadmapStatsBlockRenderer block={{ ...block, items: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
