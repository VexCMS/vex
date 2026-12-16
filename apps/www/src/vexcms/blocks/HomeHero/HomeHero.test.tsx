import { act, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

import HomeHeroBlock from "./index"

const BLOCK = {
  demoAdminPreview: "Live preview",
  demoAdminTitle: "Post",
  demoStatusDone: "Every field is saved. Rewinding…",
  demoStatusIdle: "regenerated in 38 ms · 6 fields",
  facts: [
    { label: "field types", value: "20" },
    { label: "npm packages", value: "8" },
    { label: "API layers to run", value: "0" },
    { label: "core licence", value: "Apache-2.0" },
  ],
  heading: "The content backend for everything Convex.",
  id: "home-hero",
  installCommand: "pnpm create vexcms@alpha",
  lead: [
    {
      children: [{ text: "Define your collections in TypeScript." }],
      type: "paragraph",
    },
  ],
  pillHref: "https://www.npmjs.com/package/@vexcms/core",
  pillText: "Public alpha — now on npm",
  primaryCtaHref: "https://docs.vexcms.dev/guides/quickstart/",
  primaryCtaLabel: "Get started",
  secondaryCtaHref: "https://github.com/VexCMS/vex",
  secondaryCtaLabel: "View on GitHub",
} as unknown as Parameters<typeof HomeHeroBlock>[0]["block"]

class FakeIntersectionObserver implements IntersectionObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  readonly root = null
  readonly rootMargin = ""
  readonly thresholds: number[] = []
  unobserve = vi.fn()
  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
}

describe("HomeHeroBlock", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
    // Reduced motion: the demo island settles immediately, no loop timers
    // left running past the test.
    vi.stubGlobal("matchMedia", (query: string) => ({
      addEventListener: () => undefined,
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      removeEventListener: () => undefined,
    }))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("renders the pill, heading, lead, CTAs and install command", async () => {
    render(<HomeHeroBlock block={BLOCK} />)
    await act(async () => undefined)
    const pill = screen.getByRole("link", { name: /public alpha/i })
    expect(pill).toHaveAttribute("href", BLOCK.pillHref)
    expect(screen.getByRole("heading", { level: 1, name: BLOCK.heading })).toBeInTheDocument()
    expect(screen.getByText(/Define your collections in TypeScript/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute("href", BLOCK.primaryCtaHref)
    expect(screen.getByRole("link", { name: /View on GitHub/ })).toHaveAttribute("href", BLOCK.secondaryCtaHref)
    expect(screen.getAllByText(BLOCK.installCommand!).length).toBeGreaterThan(0)
  })

  it("renders every fact's value and label", async () => {
    render(<HomeHeroBlock block={BLOCK} />)
    await act(async () => undefined)
    for (const fact of BLOCK.facts!) {
      expect(screen.getByText(fact.value!)).toBeInTheDocument()
      expect(screen.getByText(fact.label!)).toBeInTheDocument()
    }
  })

  it("renders the live config → schema → admin demo region", async () => {
    render(<HomeHeroBlock block={BLOCK} />)
    await act(async () => undefined)
    expect(screen.getByText(/a Posts collection is written one field at a time, on a loop/)).toBeInTheDocument()
  })

  it("renders nothing when there are no facts", async () => {
    render(<HomeHeroBlock block={{ ...BLOCK, facts: [] }} />)
    await act(async () => undefined)
    expect(screen.queryByText("field types")).not.toBeInTheDocument()
  })
})
