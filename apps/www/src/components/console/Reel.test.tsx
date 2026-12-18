import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { ReelScript } from "./reelEngine"

import { Reel } from "./Reel"

class FakeIntersectionObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  unobserve = vi.fn()
}

const SCRIPT: ReelScript = {
  caption: "A reel.",
  panes: [
    {
      channel: "CH 06",
      file: "convex/posts.ts",
      heightPx: 200,
      init: [{ code: "export const published = query({" }, { code: "})" }],
      label: "You write",
    },
  ],
  steps: [{ code: "  // saved", insertAt: 1, pane: 0 }],
}

describe("Reel", () => {
  it("renders every pane's chrome and the finished file, with Replay as the initial control", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)

    render(<Reel caption={SCRIPT.caption} idleLabel="result is live" name="localapi" script={SCRIPT} />)

    expect(screen.getByText("CH 06")).toBeInTheDocument()
    expect(screen.getByText("convex/posts.ts")).toBeInTheDocument()
    expect(screen.getByText("result is live")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Replay" })).toBeInTheDocument()
    expect(screen.getByText("// saved")).toBeInTheDocument() // the settled/final file, rendered on first paint

    vi.unstubAllGlobals()
  })

  it("spans a wide pane across both columns in twoColumn mode", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    const script: ReelScript = {
      caption: "A reel.",
      panes: [
        { file: "a.ts", heightPx: 100, label: "You write" },
        { file: "b.ts", heightPx: 100, label: "Vex generates" },
        { file: "terminal", heightPx: 60, label: "vex dev", wide: true },
      ],
      steps: [],
    }

    render(<Reel caption={script.caption} idleLabel="ready" name="codegen" script={script} twoColumn />)

    const terminalFile = screen.getByText("terminal")
    const terminalPane = terminalFile.closest("div.flex.min-w-0.flex-col")
    expect(terminalPane?.className).toContain("lg:col-span-2")

    const configPane = screen.getByText("a.ts").closest("div.flex.min-w-0.flex-col")
    expect(configPane?.className).not.toContain("lg:col-span-2")

    vi.unstubAllGlobals()
  })
})
