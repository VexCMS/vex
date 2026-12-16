import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { CodegenShowcaseBlock } from "~/vex.types"

import CodegenShowcaseBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

afterEach(cleanup)

const BLOCK = {
  blockType: "codegen_showcase",
  eyebrow: "Codegen",
  heading: "A collection and the schema it generates",
  lead: [{ type: "p", children: [{ text: "A testimonials collection, and the table it writes." }] }],
  panes: [
    {
      label: "You write",
      filename: "src/vexcms/collections/testimonials.ts",
      language: ["ts"],
      authored: ["authored"],
      code: 'export const testimonials = defineCollection({ slug: "testimonials" })',
    },
    {
      label: "Vex generates",
      filename: "convex/vex.schema.ts",
      language: ["ts"],
      authored: ["generated"],
      code: "export const testimonials = defineTable({ quote: v.string() })",
    },
  ],
} as unknown as CodegenShowcaseBlock

describe("CodegenShowcaseBlock", () => {
  it("renders the eyebrow, heading, lead and both panes' labels and filenames", () => {
    render(<CodegenShowcaseBlockRenderer block={BLOCK} />)

    expect(screen.getByText("Codegen")).toBeInTheDocument()
    expect(screen.getByText("A collection and the schema it generates")).toBeInTheDocument()
    expect(screen.getByText("A testimonials collection, and the table it writes.")).toBeInTheDocument()
    expect(screen.getByText("You write")).toBeInTheDocument()
    expect(screen.getByText("Vex generates")).toBeInTheDocument()
    expect(screen.getByText("src/vexcms/collections/testimonials.ts")).toBeInTheDocument()
    expect(screen.getByText("convex/vex.schema.ts")).toBeInTheDocument()
  })

  it("renders nothing when there are no panes", () => {
    const { container } = render(
      <CodegenShowcaseBlockRenderer block={{ ...BLOCK, panes: [] } as unknown as CodegenShowcaseBlock} />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
