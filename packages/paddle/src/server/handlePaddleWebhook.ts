import type { PaddleEvent } from "./types";

import { parsePaddleEvent } from "./parsePaddleEvent";
import { verifyPaddleSignature } from "./verifyPaddleSignature";

/**
 * Handles one Paddle webhook request: refuses a source outside Paddle's
 * webhook addresses, then verifies the `Paddle-Signature` over the raw body,
 * parses the event and hands it to `onEvent`. Only a `2xx` stops Paddle's
 * retries, so every failure after the source check — a bad or stale
 * signature, a missing secret, a malformed body, a throw from `onEvent` —
 * returns `500` and the event is retried (Paddle can't tell a forged request
 * from a rotated secret either, so one status covers both).
 *
 * @param props.request - The incoming request; its body is read once, as text.
 * @param props.secret - The destination's endpoint secret key, or `undefined` when unset.
 * @param props.isAllowedSource - Whether the request came from one of Paddle's webhook
 *   addresses (see `createPaddleIpAllowlist`); throws when that can't be decided.
 * @param props.onEvent - Applies the verified event; must be idempotent on `eventId`.
 * @returns `403` for a source outside the allowlist, `503` when the allowlist is
 *   unavailable, `200` once `onEvent` resolved, and `500` otherwise (a missing
 *   header, an empty body, a bad or stale signature, a missing secret, a throw
 *   from `onEvent`). Paddle retries every non-`2xx`.
 */
export async function handlePaddleWebhook(props: {
  request: Request;
  secret: string | undefined;
  isAllowedSource: () => Promise<boolean>;
  onEvent: (event: PaddleEvent) => Promise<void>;
}): Promise<Response> {
  try {
    if (!(await props.isAllowedSource())) {
      return new Response(null, { status: 403 });
    }
  } catch (error) {
    console.error(`paddle webhook: source check unavailable: ${error instanceof Error ? error.message : String(error)}`);
    return new Response(null, { status: 503 });
  }

  const signature = props.request.headers.get("paddle-signature") ?? "";
  const rawBody = await props.request.text();
  if (!signature || !rawBody) {
    console.error("paddle webhook: missing signature header or empty body");
    return new Response(null, { status: 500 });
  }

  try {
    if (!props.secret || !(await verifyPaddleSignature({ rawBody, secret: props.secret, signature }))) {
      console.error("paddle webhook: signature verification failed");
      return new Response(null, { status: 500 });
    }
    await props.onEvent(parsePaddleEvent(rawBody));
    return new Response(null, { status: 200 });
  } catch (error) {
    console.error(`paddle webhook: ${error instanceof Error ? error.message : String(error)}`);
    return new Response(null, { status: 500 });
  }
}
