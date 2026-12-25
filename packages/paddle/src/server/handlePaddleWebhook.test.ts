import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { expectConsole } from "@vexcms/test-utils/consoleGuard";

import { handlePaddleWebhook } from "./handlePaddleWebhook";

const secret = "pdl_ntfset_01test_secret";
const body = JSON.stringify({ data: {}, event_id: "evt_01", event_type: "customer.created", occurred_at: "2026-12-01T11:00:00Z" });
const allowed = async () => true;

function signedRequest(props: { rawBody: string; key: string }): Request {
  const ts = Math.floor(Date.now() / 1000);
  const h1 = createHmac("sha256", props.key).update(`${ts}:${props.rawBody}`).digest("hex");
  return new Request("https://example.convex.site/paddle/webhook", {
    body: props.rawBody,
    headers: { "paddle-signature": `ts=${ts};h1=${h1}` },
    method: "POST",
  });
}

describe("handlePaddleWebhook", () => {
  it("passes a verified event to onEvent and answers 200", async () => {
    const onEvent = vi.fn(async () => {});
    const response = await handlePaddleWebhook({ isAllowedSource: allowed, onEvent, request: signedRequest({ key: secret, rawBody: body }), secret });
    expect(response.status).toBe(200);
    expect(onEvent).toHaveBeenCalledWith(expect.objectContaining({ eventId: "evt_01", kind: "other" }));
  });

  it("answers 500 without calling onEvent when the signature doesn't match", async () => {
    expectConsole("error", "paddle webhook: signature verification failed");
    const onEvent = vi.fn(async () => {});
    const response = await handlePaddleWebhook({ isAllowedSource: allowed, onEvent, request: signedRequest({ key: "pdl_ntfset_wrong", rawBody: body }), secret });
    expect(response.status).toBe(500);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("answers 500 when the secret isn't configured", async () => {
    expectConsole("error", "paddle webhook: signature verification failed");
    const response = await handlePaddleWebhook({ isAllowedSource: allowed, onEvent: async () => {}, request: signedRequest({ key: secret, rawBody: body }), secret: undefined });
    expect(response.status).toBe(500);
  });

  it("answers 500 when onEvent throws, so Paddle retries", async () => {
    expectConsole("error", "paddle webhook: db down");
    const response = await handlePaddleWebhook({
      isAllowedSource: allowed,
      onEvent: async () => {
        throw new Error("db down");
      },
      request: signedRequest({ key: secret, rawBody: body }),
      secret,
    });
    expect(response.status).toBe(500);
  });

  it("answers 500 for a request without a signature header", async () => {
    expectConsole("error", "paddle webhook: missing signature header or empty body");
    const request = new Request("https://example.convex.site/paddle/webhook", { body, method: "POST" });
    const response = await handlePaddleWebhook({ isAllowedSource: allowed, onEvent: async () => {}, request, secret });
    expect(response.status).toBe(500);
  });

  it("answers 403 to a source outside Paddle's addresses without reading the body or calling onEvent", async () => {
    const onEvent = vi.fn(async () => {});
    const request = signedRequest({ key: secret, rawBody: body });
    const response = await handlePaddleWebhook({ isAllowedSource: async () => false, onEvent, request, secret });
    expect(response.status).toBe(403);
    expect(request.bodyUsed).toBe(false);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("answers 503 when the allowlist can't be read, so Paddle retries", async () => {
    expectConsole("error", "paddle webhook: source check unavailable: Paddle IP list 502");
    const onEvent = vi.fn(async () => {});
    const response = await handlePaddleWebhook({
      isAllowedSource: async () => {
        throw new Error("Paddle IP list 502");
      },
      onEvent,
      request: signedRequest({ key: secret, rawBody: body }),
      secret,
    });
    expect(response.status).toBe(503);
    expect(onEvent).not.toHaveBeenCalled();
  });
});
