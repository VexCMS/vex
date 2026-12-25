---
"@vexcms/paddle": minor
---

**Webhooks are now refused unless they come from Paddle's webhook addresses.** `handlePaddleWebhook` takes a required `isAllowedSource` callback. It answers `403` to a source outside the allowlist without reading the body, and `503` when the allowlist can't be checked, so Paddle retries. The new `createPaddleIpAllowlist` builds that callback from Paddle's `GET /ips` list for your environment instead of hard-coding the addresses. It refreshes hourly, refetches at most every 5 minutes when an address isn't on the list, and keeps using the last good list if a fetch fails. Existing callers must pass `isAllowedSource`.
