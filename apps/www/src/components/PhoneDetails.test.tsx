import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { PhoneDetails } from "./PhoneDetails"

describe("PhoneDetails", () => {
  it("renders closed with data-phone-closed set by default", () => {
    render(
      <PhoneDetails summary="Product">
        <p>Body</p>
      </PhoneDetails>
    )
    const details = screen.getByText("Body").closest("details")
    expect(details).not.toHaveAttribute("open")
    expect(details).toHaveAttribute("data-phone-closed", "")
  })

  it("renders open and omits data-phone-closed when defaultOpenOnPhone is true", () => {
    render(
      <PhoneDetails defaultOpenOnPhone summary="Next, in order">
        <p>Body</p>
      </PhoneDetails>
    )
    const details = screen.getByText("Body").closest("details")
    expect(details).toHaveAttribute("open")
    expect(details).not.toHaveAttribute("data-phone-closed")
  })
})
