import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import type { ServicesPackageBlock } from "~/vex.types"

import ServicesPackageBlockRenderer from "."

afterEach(cleanup)

const BLOCK = {
  blockType: "services_package",
  id: "services-package-1",
  procLabel: "A fixed-price starting point",
  heading: "A marketing site at a fixed price",
  channel: "CH 05",
  packageEyebrow: "Marketing site",
  price: "$6,500",
  priceUnit: "fixed",
  note: "Fixed price, for about 30 hours of work.",
  actions: [{ label: "Start a project", href: "mailto:agency@vexcms.dev" }],
  includedHeading: "What's in it",
  included: [{ label: "Schema design", icon: "Check" }, { label: "A themed Next.js frontend", icon: "Check" }],
  paymentHeading: "How do payment and sign-off work?",
  paymentSteps: [{ text: "50% when the agreement is signed, 50% on delivery." }],
  alsoHeading: "Everything else is quoted after a conversation",
  also: [{ label: "Internal tools", tag: "quoted" }, { label: "Paid feature development", tag: "hourly" }],
} as unknown as ServicesPackageBlock

describe("ServicesPackageBlock", () => {
  it("renders the package card and the also list", () => {
    render(<ServicesPackageBlockRenderer block={BLOCK} />)

    expect(screen.getByText("A marketing site at a fixed price")).toBeInTheDocument()
    expect(screen.getByText("$6,500")).toBeInTheDocument()
    expect(screen.getByText("Start a project")).toBeInTheDocument()
    expect(screen.getByText("Schema design")).toBeInTheDocument()
    expect(screen.getByText("50% when the agreement is signed, 50% on delivery.")).toBeInTheDocument()
    expect(screen.getByText("Internal tools")).toBeInTheDocument()
    expect(screen.getByText("quoted")).toBeInTheDocument()
  })
})
