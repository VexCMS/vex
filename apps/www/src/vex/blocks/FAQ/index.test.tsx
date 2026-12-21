import { render, screen } from "@testing-library/react"
import { vi } from "vitest"

import type { FaqBlock } from "~/vex.types"

import FAQBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

const block: FaqBlock = {
  blockName: "FAQ",
  blockType: "faq",
  heading: "Frequently asked questions",
  id: "faq-1",
  items: [
    { answer: [{ children: [{ text: "A headless CMS that runs inside Convex." }], type: "p" }], question: "What is VexCMS?" },
    { answer: [{ children: [{ text: "Not yet, but close." }], type: "p" }], question: "Is it production ready?" },
  ],
  procLabel: "Questions",
  supportLabel: "Open an issue",
  supportLink: "https://github.com/VexCMS/vex/issues",
}

describe("FAQ block", () => {
  it("renders every question inside a closed <details>, with the answer present in the SSR HTML", () => {
    const { container } = render(<FAQBlockRenderer block={block} />)
    const details = container.querySelectorAll("details")
    expect(details).toHaveLength(2)
    for (const item of details) {
      expect(item.hasAttribute("open")).toBe(false)
    }
    expect(container.textContent).toContain("A headless CMS that runs inside Convex.")
    expect(container.textContent).toContain("Not yet, but close.")
  })

  it("wraps each question in an h3 inside the summary", () => {
    render(<FAQBlockRenderer block={block} />)
    expect(screen.getByRole("heading", { level: 3, name: "What is VexCMS?" })).not.toBeNull()
    expect(screen.getByRole("heading", { level: 3, name: "Is it production ready?" })).not.toBeNull()
  })

  it("uses the supportLabel field instead of hardcoded 'Open an issue' copy", () => {
    render(<FAQBlockRenderer block={{ ...block, supportLabel: "Ask a question" }} />)
    expect(screen.getByRole("link", { name: "Ask a question" })).not.toBeNull()
  })

  it("hides the support link when supportLink is empty", () => {
    render(<FAQBlockRenderer block={{ ...block, supportLink: "" }} />)
    expect(screen.queryByRole("link")).toBeNull()
  })

  it("renders nothing for an empty items array", () => {
    const { container } = render(<FAQBlockRenderer block={{ ...block, items: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
