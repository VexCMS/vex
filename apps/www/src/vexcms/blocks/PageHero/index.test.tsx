import { render, screen } from "@testing-library/react"
import { vi } from "vitest"

import { PageMetaProvider } from "~/context/PageMetaContext"

import PageHeroBlockRenderer from "."

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))


const block = {
  blockName: "Page Hero",
  blockType: "page_hero",
  heading: "Everything you get from one config.",
  id: "page-hero-1",
  lead: [{ children: [{ text: "The Convex tables, the collection types." }], type: "p" }],
  primaryCtaHref: "/docs",
  primaryCtaLabel: "Get started",
  procLabel: "Features",
  secondaryCtaHref: "/docs/read",
  secondaryCtaLabel: "Read the docs",
  statusChip: null,
}

describe("PageHero block", () => {
  it("renders the procLabel, heading, lead and both CTAs", () => {
    render(<PageHeroBlockRenderer block={block} />)
    expect(screen.getByText("Features")).not.toBeNull()
    expect(screen.getByRole("heading", { level: 1, name: "Everything you get from one config." })).not.toBeNull()
    expect(screen.getByText("The Convex tables, the collection types.")).not.toBeNull()
    expect(screen.getByRole("link", { name: "Get started" })).not.toBeNull()
    expect(screen.getByRole("link", { name: "Read the docs" })).not.toBeNull()
  })

  it("hides CTAs and status chip when absent", () => {
    render(
      <PageHeroBlockRenderer
        block={{ ...block, primaryCtaHref: null, primaryCtaLabel: null, secondaryCtaHref: null, secondaryCtaLabel: null }}
      />
    )
    expect(screen.queryByRole("link")).toBeNull()
  })

  it("fills {updatedAt} from the page's own context, formatted deterministically", () => {
    render(
      <PageMetaProvider updatedAt={new Date("2026-12-15T00:00:00Z").getTime()}>
        <PageHeroBlockRenderer block={{ ...block, statusChip: "Live · edited {updatedAt}" }} />
      </PageMetaProvider>
    )
    expect(screen.getByText("Live · edited Dec 15, 2026")).not.toBeNull()
  })

  it("falls back to 'just now' with no page context", () => {
    render(<PageHeroBlockRenderer block={{ ...block, statusChip: "Live · edited {updatedAt}" }} />)
    expect(screen.getByText("Live · edited just now")).not.toBeNull()
  })
})
