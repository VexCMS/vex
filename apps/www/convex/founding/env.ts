/** The founding checkout's Convex env, each value `null` when unset or invalid. */
export interface FoundingEnv {
  priceId: null | string
  secretKey: null | string
  seatCap: null | number
}

/**
 * Reads the founding checkout's Convex env vars: `STRIPE_SECRET_KEY`,
 * `STRIPE_FOUNDING_PRICE_ID` and `FOUNDING_SEAT_CAP` (a positive integer).
 * Stripe has one API host for both test and live keys, so unlike Paddle's
 * `PADDLE_ENV` there is no mode to read here — `notify.ts` derives
 * `"test" | "live"` from `secretKey`'s own prefix where it's needed.
 *
 * @returns Every value, `null` where it is missing or malformed.
 */
export function readFoundingEnv(): FoundingEnv {
  const seatCap = Number(process.env.FOUNDING_SEAT_CAP)
  return {
    priceId: envValue("STRIPE_FOUNDING_PRICE_ID"),
    secretKey: envValue("STRIPE_SECRET_KEY"),
    seatCap: Number.isInteger(seatCap) && seatCap > 0 ? seatCap : null,
  }
}

/** An env var's value, or `null` when it is unset or empty. */
function envValue(name: string): null | string {
  const value = process.env[name]
  return value === undefined || value === "" ? null : value
}
