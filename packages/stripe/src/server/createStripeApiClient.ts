import * as z from "zod";

/** Stripe's single REST API base URL — one host for both test and live keys, unlike Paddle's sandbox/production split. */
export const STRIPE_API_BASE_URL = "https://api.stripe.com/v1";

const refundResponseSchema = z.object({ id: z.string(), status: z.string() });
const chargeResponseSchema = z.object({ payment_intent: z.string() });
const errorResponseSchema = z.object({ error: z.object({ message: z.string() }) });

/** The server-side Stripe calls founding fulfillment makes outside the `@convex-dev/stripe` component. */
export interface StripeApiClient {
  /** `GET /charges/{id}` → the charge's PaymentIntent id — `radar.early_fraud_warning.created`'s only identifier is the charge. */
  getChargePaymentIntentId: (chargeId: string) => Promise<string>;
  /** `POST /refunds` → a full refund of the PaymentIntent, keyed by `Idempotency-Key` (needs `refunds.write` or the full secret key). */
  refundPaymentIntent: (props: { idempotencyKey: string; metadata?: Record<string, string>; paymentIntentId: string }) => Promise<{ refundId: string; status: string }>;
}

/**
 * Builds a minimal Stripe REST client over `fetch`, so it runs in Convex's
 * default runtime without the Node SDK. Stripe's API takes
 * `application/x-www-form-urlencoded` bodies, not JSON.
 *
 * @param props.secretKey - A Stripe secret key (`sk_test_…`/`sk_live_…`).
 * @param props.fetch - Injected for tests; defaults to the global `fetch`.
 * @returns The client.
 * @throws From each method: `Stripe API <status> <message>` on a non-2xx response.
 */
export function createStripeApiClient(props: { fetch?: typeof fetch; secretKey: string }): StripeApiClient {
  const doFetch = props.fetch ?? fetch;

  async function request(method: string, path: string, body?: URLSearchParams, headers?: Record<string, string>): Promise<unknown> {
    const response = await doFetch(`${STRIPE_API_BASE_URL}${path}`, {
      body,
      headers: { Authorization: `Bearer ${props.secretKey}`, ...headers },
      method,
    });
    const text = await response.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!response.ok) {
      const parsed = errorResponseSchema.safeParse(json);
      throw new Error(`Stripe API ${response.status} ${parsed.success ? parsed.data.error.message : "non-JSON error response"}`);
    }
    if (json === null) {
      throw new Error(`Stripe API ${response.status} returned a non-JSON body`);
    }
    return json;
  }

  return {
    getChargePaymentIntentId: async (chargeId) => chargeResponseSchema.parse(await request("GET", `/charges/${encodeURIComponent(chargeId)}`)).payment_intent,
    refundPaymentIntent: async ({ idempotencyKey, metadata, paymentIntentId }) => {
      const body = new URLSearchParams();
      for (const [key, value] of Object.entries(metadata ?? {})) {
        body.set(`metadata[${key}]`, value);
      }
      body.set("payment_intent", paymentIntentId);
      const { id, status } = refundResponseSchema.parse(await request("POST", "/refunds", body, { "Idempotency-Key": idempotencyKey }));
      return { refundId: id, status };
    },
  };
}
