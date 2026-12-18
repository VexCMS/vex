// @vitest-environment edge-runtime
import { TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import "../vex"

import { createConvexTest } from "~/testing/createConvexTest"
import { create } from "~/vexcms/api"

import { api } from "../_generated/api"

describe("founding.checkout.offerStatus", () => {
  beforeEach(() => {
    vi.stubEnv("PADDLE_FOUNDING_PRODUCT_ID", "pro_founding")
    vi.stubEnv("PADDLE_FOUNDING_PRICE_ID", "pri_founding")
    vi.stubEnv("FOUNDING_SEAT_CAP", "30")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("is unavailable, with no cap, when the seat cap isn't configured", async () => {
    vi.stubEnv("FOUNDING_SEAT_CAP", "")
    const t = createConvexTest()

    await expect(t.query(api.founding.checkout.offerStatus, {})).resolves.toEqual({
      seatCap: null,
      seatsTaken: 0,
      status: "unavailable",
    })
  })

  it("is open with the exact taken count and cap below the cap", async () => {
    const t = createConvexTest()
    for (let i = 0; i < 13; i++) {
      await t.run((ctx) =>
        create({
          access: { bypass: true },
          collection: TABLE_SLUG_FOUNDING_MEMBERS,
          ctx,
          data: { lastEventAt: i, status: "active", transactionId: `txn_${i}` },
        }),
      )
    }

    await expect(t.query(api.founding.checkout.offerStatus, {})).resolves.toEqual({
      seatCap: 30,
      seatsTaken: 13,
      status: "open",
    })
  })

  it("is soldOut once seatsTaken reaches the cap, carrying no priceId field", async () => {
    vi.stubEnv("FOUNDING_SEAT_CAP", "2")
    const t = createConvexTest()
    for (let i = 0; i < 2; i++) {
      await t.run((ctx) =>
        create({
          access: { bypass: true },
          collection: TABLE_SLUG_FOUNDING_MEMBERS,
          ctx,
          data: { lastEventAt: i, status: "active", transactionId: `txn_${i}` },
        }),
      )
    }

    const result = await t.query(api.founding.checkout.offerStatus, {})

    expect(result).toEqual({ seatCap: 2, seatsTaken: 2, status: "soldOut" })
    expect(result).not.toHaveProperty("priceId")
  })
})
