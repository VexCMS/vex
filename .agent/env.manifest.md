# Environment Variables

| VAR | required | description |
|---|---|---|
| NEXT_PUBLIC_CONVEX_URL | yes | Convex deployment URL for the www app client |
| NEXT_PUBLIC_CONVEX_SITE_URL | yes | Convex site URL (HTTP actions) for the www app |
| CONVEX_DEPLOYMENT | yes | Deployment name used by `npx convex dev` |
| NEXT_PUBLIC_SITE_URL | yes | Public site URL (http://localhost:3020 in dev) |
| BETTER_AUTH_SECRET | yes | Better Auth session signing secret |
| NPM_TOKEN | no | npm publish token (root .env.local) — only needed for `pnpm release` |
| DISCORD_WEBHOOK_SALES | no | Convex env (www, per deployment): `#sales` channel webhook URL for founding sales, refunds, disputes and listing changes. Unset = no posts |
| DISCORD_WEBHOOK_TELEMETRY | no | Convex env (www): `#telemetry` channel webhook URL for a new project's first CLI event. Unset = no posts |
| DISCORD_WEBHOOK_DIGEST | no | Convex env (www): `#digest` channel webhook URL for the daily and weekly digest. Unset = no posts |
| DISCORD_MENTION_USER_ID | no | Convex env (www): Discord user ID that money and failure posts @mention. Unset = no mention |
| GITHUB_DIGEST_TOKEN | no | Convex env (www): fine-grained GitHub token (public repos, read-only, no permissions) for the weekly digest's GitHub line. Unset = anonymous call, usually rate-limited |
| VERCEL_ANALYTICS_TOKEN_WWW | no | Convex env (www, prod only): project-scoped Vercel token for the `www` project; the digest reads its Web Analytics. Needs `VERCEL_ANALYTICS_PROJECT_WWW` |
| VERCEL_ANALYTICS_PROJECT_WWW | no | Convex env (www, prod only): the www Vercel project's name or ID |
| VERCEL_ANALYTICS_TOKEN_DOCS | no | Convex env (www, prod only): project-scoped Vercel token for the docs project. Needs `VERCEL_ANALYTICS_PROJECT_DOCS` |
| VERCEL_ANALYTICS_PROJECT_DOCS | no | Convex env (www, prod only): the docs Vercel project's name or ID |
| GITHUB_CLIENT_ID | no | Convex env (www, dev + prod): GitHub OAuth app client ID. Optional: unset hides nothing, GitHub sign-in errors |
| GITHUB_CLIENT_SECRET | no | Convex env (www, dev + prod): GitHub OAuth app client secret. Optional: unset hides nothing, GitHub sign-in errors |
| NEXT_PUBLIC_PADDLE_CLIENT_TOKEN | no | www (Vercel + `.env.local`): Paddle client-side token, `test_…` sandbox or `live_…` live. Unset = `/founding` shows its unavailable label |
| NEXT_PUBLIC_PADDLE_ENV | no | www (Vercel + `.env.local`): `sandbox` or `production`; must match the token |
| PADDLE_API_KEY | no | Two different keys under one name. `apps/www/.env.local`: the admin key for `scripts/paddle.mjs` (`pdl_sdbx_…`/`pdl_live_…`). Convex env (www, per deployment): the runtime key, `customer.read` + `adjustment.write` only |
| PADDLE_ENV | no | Convex env (www): `sandbox` or `production`. Picks the API base and the webhook IP allowlist (`GET /ips`); unset = every webhook refused |
| PADDLE_WEBHOOK_SECRET | no | Convex env (www): the notification destination's `endpoint_secret_key`, piped in by `scripts/paddle.mjs destination` |
| PADDLE_FOUNDING_PRODUCT_ID | no | Convex env (www): founding `pro_…` ID for `PADDLE_ENV`'s account |
| PADDLE_FOUNDING_PRICE_ID | no | Convex env (www): active founding `pri_…` ID for `PADDLE_ENV`'s account |
| FOUNDING_SEAT_CAP | no | Convex env (www): founding seat cap, a positive integer (30) |
