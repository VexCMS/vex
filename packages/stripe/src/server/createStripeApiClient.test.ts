import { describe, expect, it, vi } from "vitest";

import { createStripeApiClient } from "./createStripeApiClient";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" }, status });
}

describe("createStripeApiClient", () => {
  it("posts a form-encoded refund with the payment intent, metadata and Idempotency-Key header", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { id: "re_01", status: "succeeded" }));
    const client = createStripeApiClient({ fetch: fetchMock, secretKey: "sk_test_key" });

    await expect(
      client.refundPaymentIntent({ idempotencyKey: "pi_01", metadata: { note: "Founding member seats sold out" }, paymentIntentId: "pi_01" }),
    ).resolves.toEqual({ refundId: "re_01", status: "succeeded" });

    expect(fetchMock).toHaveBeenCalledWith("https://api.stripe.com/v1/refunds", {
      body: new URLSearchParams({ "metadata[note]": "Founding member seats sold out", payment_intent: "pi_01" }),
      headers: { Authorization: "Bearer sk_test_key", "Idempotency-Key": "pi_01" },
      method: "POST",
    });
  });

  it("reads a charge's payment intent id from the sandbox-free API", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { id: "ch_01", payment_intent: "pi_02" }));
    const client = createStripeApiClient({ fetch: fetchMock, secretKey: "sk_live_key" });

    await expect(client.getChargePaymentIntentId("ch_01")).resolves.toBe("pi_02");
    expect(fetchMock).toHaveBeenCalledWith("https://api.stripe.com/v1/charges/ch_01", {
      body: undefined,
      headers: { Authorization: "Bearer sk_live_key" },
      method: "GET",
    });
  });

  it("throws with Stripe's error message on a non-2xx response", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(402, { error: { message: "Your card was declined." } }));
    const client = createStripeApiClient({ fetch: fetchMock, secretKey: "sk_test_key" });

    await expect(client.refundPaymentIntent({ idempotencyKey: "pi_01", paymentIntentId: "pi_01" })).rejects.toThrow("Stripe API 402 Your card was declined.");
  });

  it("keeps the HTTP status when an error response isn't JSON", async () => {
    const fetchMock = vi.fn(async () => new Response("<html>Bad Gateway</html>", { headers: { "Content-Type": "text/html" }, status: 502 }));
    const client = createStripeApiClient({ fetch: fetchMock, secretKey: "sk_test_key" });

    await expect(client.getChargePaymentIntentId("ch_01")).rejects.toThrow("Stripe API 502 non-JSON error response");
  });
});
