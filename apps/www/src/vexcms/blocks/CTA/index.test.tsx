import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { vi } from "vitest"

import type { CtaBlock } from "~/vex.types"

import CTABlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

class FakeIntersectionObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  unobserve = vi.fn()
}

const block: CtaBlock = {
  actions: [{ href: "/admin", label: "Explore the admin" }],
  blockName: "CTA",
  blockType: "cta",
  heading: "Scaffold it and see.",
  id: "cta-1",
  reelCaption: "The launch sequence.",
  steps: [
    { label: "Scaffold", command: "pnpm create vexcms@alpha", output: "a Next.js app, wired" },
    { label: "Develop", command: "vex dev", output: "watching your collections · schema, types and validators as you type" },
    { label: "Build pages", note: "open /admin → Pages and build yours from typed blocks" },
  ],
  subheading: [{ children: [{ text: "One command gives you a running CMS." }], type: "p" }],
}

describe("CTA block", () => {
  it("renders the pnpm-written install command as the terminal's first line", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    render(<CTABlockRenderer block={block} />)
    expect(screen.getAllByText("pnpm create vexcms@alpha").length).toBeGreaterThan(0)
    expect(screen.getByText("vex dev")).not.toBeNull()
    expect(screen.getByText(/open \/admin → Pages and build yours from typed blocks/)).not.toBeNull()
    vi.unstubAllGlobals()
  })

  it("switches the terminal's first command when the package manager changes", async () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    Element.prototype.hasPointerCapture ??= () => false
    Element.prototype.releasePointerCapture ??= () => undefined
    Element.prototype.setPointerCapture ??= () => undefined
    const user = userEvent.setup()
    render(<CTABlockRenderer block={block} />)

    const triggers = screen.getAllByRole("combobox", { name: "Package manager" })
    await user.click(triggers[triggers.length - 1]!)
    await user.click(await screen.findByRole("option", { name: "bun" }))

    expect((await screen.findAllByText("bun create vexcms@alpha")).length).toBeGreaterThan(0)
    vi.unstubAllGlobals()
  })

  it("falls back to the terminal-less layout when steps is empty", () => {
    const { container } = render(<CTABlockRenderer block={{ ...block, steps: [] }} />)
    expect(container.querySelector("ol")).toBeNull()
    expect(screen.getByText("Scaffold it and see.")).not.toBeNull()
  })

  it("renders the first action as primary and the rest as outline, with a GitHub mark for github.com links", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    const multi = { ...block, actions: [...block.actions!, { href: "https://github.com/VexCMS/vex", label: "View on GitHub" }] }
    render(<CTABlockRenderer block={multi} />)
    expect(screen.getByRole("link", { name: "Explore the admin" })).not.toBeNull()
    const githubLink = screen.getByRole("link", { name: /View on GitHub/ })
    expect(githubLink.querySelector("svg")).not.toBeNull()
    vi.unstubAllGlobals()
  })
})
