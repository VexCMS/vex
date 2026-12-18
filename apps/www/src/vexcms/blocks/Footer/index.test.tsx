import { render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { FooterBlock } from "~/vex.types"

import FooterBlockRenderer from "."

const block: FooterBlock = {
  blockType: "footer",
  id: "main-footer",
  logoText: "VexCMS",
  copyright: "VexCMS. Apache-2.0 licensed. Built on Convex.",
  tagline: "The content backend for everything Convex.",
  links: [
    { label: "Features", href: "/features" },
    { label: "Roadmap", href: "/roadmap" },
  ],
  groups: [
    {
      title: "Product",
      links: [
        { label: "Features", href: "/features" },
        { label: "Roadmap", href: "/roadmap" },
      ],
    },
    {
      title: "Community",
      links: [{ label: "Discussions", href: "https://github.com/VexCMS/vex/discussions" }],
    },
  ],
  socialLinks: [{ platform: "GitHub", href: "https://github.com/VexCMS/vex", icon: "Github" }],
}

describe("Footer block", () => {
  it("renders groups as headings over their own links, not the flat list", async () => {
    render(<FooterBlockRenderer block={block} />)
    expect(screen.getByText("Product")).toBeInTheDocument()
    expect(screen.getByText("Community")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Discussions" })).toHaveAttribute(
      "href",
      "https://github.com/VexCMS/vex/discussions"
    )
    expect(screen.getAllByRole("link", { name: "Features" })).toHaveLength(1)
    await waitFor(() => expect(screen.getByRole("link", { name: "GitHub" })).toBeInTheDocument())
  })

  it("falls back to the flat `links` list when `groups` is empty", async () => {
    render(<FooterBlockRenderer block={{ ...block, groups: [] }} />)
    expect(screen.queryByText("Product")).not.toBeInTheDocument()
    expect(screen.queryByText("Community")).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Features" })).toHaveAttribute("href", "/features")
    expect(screen.getByRole("link", { name: "Roadmap" })).toHaveAttribute("href", "/roadmap")
    await waitFor(() => expect(screen.getByRole("link", { name: "GitHub" })).toBeInTheDocument())
  })

  it("renders the tagline under the brand mark", async () => {
    render(<FooterBlockRenderer block={block} />)
    expect(screen.getByText("The content backend for everything Convex.")).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole("link", { name: "GitHub" })).toBeInTheDocument())
  })

  it("renders GitHub as an icon button from socialLinks", async () => {
    render(<FooterBlockRenderer block={block} />)
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
        "href",
        "https://github.com/VexCMS/vex"
      )
    )
  })
})
