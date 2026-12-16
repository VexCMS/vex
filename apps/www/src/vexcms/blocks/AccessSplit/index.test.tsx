import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { AccessSplitBlock } from "~/vex.types"

import AccessSplitBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "access_split",
  eyebrow: "Access control",
  heading: "Every call returns only what the caller may see.",
  lead: [{ type: "p", children: [{ text: "Access rules live in your config." }] }],
  bullets: [
    { label: "Granular", text: [{ type: "p", children: [{ text: "Per collection, operation, document and field." }] }] },
    {
      label: "Deny by default",
      text: [{ type: "p", children: [{ text: '"*": false', code: true }, { text: " until a rule grants access." }] }],
    },
  ],
  code: "export const access = defineAccess({ roles: [] })",
  codeFilename: "src/vexcms/access.ts",
  codeLanguage: ["ts"],
} as unknown as AccessSplitBlock

describe("AccessSplitBlock", () => {
  it("renders eyebrow, heading, lead, bullet labels/text and the code window", () => {
    render(<AccessSplitBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Access control")).toBeInTheDocument()
    expect(screen.getByText("Every call returns only what the caller may see.")).toBeInTheDocument()
    expect(screen.getByText("Access rules live in your config.")).toBeInTheDocument()
    expect(screen.getByText("Granular")).toBeInTheDocument()
    expect(screen.getByText("Per collection, operation, document and field.")).toBeInTheDocument()
    expect(screen.getByText("Deny by default")).toBeInTheDocument()
    expect(screen.getByText('"*": false')).toBeInTheDocument()
    expect(screen.getByText("src/vexcms/access.ts")).toBeInTheDocument()
  })
})
