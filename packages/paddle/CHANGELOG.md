# @vexcms/paddle

## 0.1.0-alpha.1

### Minor Changes

- e835b7a: **Webhooks are now refused unless they come from Paddle's webhook addresses.** `handlePaddleWebhook` takes a required `isAllowedSource` callback. It answers `403` to a source outside the allowlist without reading the body, and `503` when the allowlist can't be checked, so Paddle retries. The new `createPaddleIpAllowlist` builds that callback from Paddle's `GET /ips` list for your environment instead of hard-coding the addresses. It refreshes hourly, refetches at most every 5 minutes when an address isn't on the list, and keeps using the last good list if a fetch fails. Existing callers must pass `isAllowedSource`.

## 0.0.1-alpha.0

### Patch Changes

- 36597db: **Webhook validation failures now answer `500`, not `400`.** `handlePaddleWebhook` treats a
  missing `Paddle-Signature` header or an empty body the same as a bad or stale signature: every
  pre-`onEvent` failure returns `500` so Paddle retries, instead of the `400` it used to send for
  just those two cases.

  **`reduceFoundingMember` no longer fetches the buyer's email for a sale it doesn't leave `active`.**
  An over-cap sale and a sale whose transaction arrives after an adjustment already moved the
  member off `active` (refunded, disputed) now skip the `fetchEmail` effect, matching the events
  table: only a plain `active` sale fetches the email.
