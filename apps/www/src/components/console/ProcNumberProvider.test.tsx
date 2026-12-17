import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ProcNumberProvider, useProcCount, useProcNumber } from "./ProcNumberProvider"

function Probe(props: { blockId: string }) {
  const number = useProcNumber(props.blockId)
  const count = useProcCount()
  return (
    <p>
      {props.blockId}: {number ?? "none"} of {count}
    </p>
  )
}

describe("useProcNumber / useProcCount", () => {
  it("resolve a block's own number and the page's procedure count from context", () => {
    const blocks = [
      { blockType: "page_hero", id: "hero" },
      { blockType: "field_explorer", id: "fe", procLabel: "Field types" },
      { blockType: "live_demo", id: "ld", procLabel: "Build tools" },
      { blockType: "cta", id: "cta" },
    ]

    render(
      <ProcNumberProvider blocks={blocks}>
        <Probe blockId="hero" />
        <Probe blockId="fe" />
        <Probe blockId="cta" />
      </ProcNumberProvider>
    )

    expect(screen.getByText("hero: 00 of 2")).toBeInTheDocument()
    expect(screen.getByText("fe: 01 of 2")).toBeInTheDocument()
    expect(screen.getByText("cta: ∎ of 2")).toBeInTheDocument()
  })

  it("resolve to undefined/0 outside a ProcNumberProvider", () => {
    render(<Probe blockId="anything" />)
    expect(screen.getByText("anything: none of 0")).toBeInTheDocument()
  })
})
