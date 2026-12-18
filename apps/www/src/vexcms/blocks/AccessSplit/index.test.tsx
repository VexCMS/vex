import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { AccessSplitBlock } from "~/vex.types"

import AccessSplitBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "access_split",
  channel: "CH 07",
  procLabel: "Access control",
  heading: "Every call returns only what the caller may see.",
  lead: [{ type: "p", children: [{ text: "Access rules live in your config." }] }],
  checklist: [
    { icon: "Layers", title: "Granular", description: [{ type: "p", children: [{ text: "Per collection, operation, document and field." }] }] },
    {
      icon: "ShieldX",
      title: "Deny by default",
      description: [{ type: "p", children: [{ text: '"*": false', code: true }, { text: " until a rule grants access." }] }],
    },
  ],
} as unknown as AccessSplitBlock

describe("AccessSplitBlock", () => {
  it("renders the proc label, heading, lead, checklist rows and the access.ts window", () => {
    render(<AccessSplitBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Access control")).toBeInTheDocument()
    expect(screen.getByText("Every call returns only what the caller may see.")).toBeInTheDocument()
    expect(screen.getByText("Access rules live in your config.")).toBeInTheDocument()
    expect(screen.getByText("Granular")).toBeInTheDocument()
    expect(screen.getByText("Per collection, operation, document and field.")).toBeInTheDocument()
    expect(screen.getByText("Deny by default")).toBeInTheDocument()
    expect(screen.getByText('"*": false')).toBeInTheDocument()
    expect(screen.getByText("src/vexcms/access.ts")).toBeInTheDocument()
    expect(screen.getByText("CH 07")).toBeInTheDocument()
  })
})
