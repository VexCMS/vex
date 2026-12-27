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
| DISCORD_NOTIFICATIONS_DISABLED | no | Convex env (www, set on dev deployments): `true` = post nothing to Discord and skip the digest, even with the `DISCORD_WEBHOOK_*` URLs set. Unset = post normally |
| DISCORD_MENTION_USER_ID | no | Convex env (www): Discord user ID that money and failure posts @mention. Unset = no mention |
| GITHUB_DIGEST_TOKEN | no | Convex env (www): fine-grained GitHub token (public repos, read-only, no permissions) for the weekly digest's GitHub line. Unset = anonymous call, usually rate-limited |
| VERCEL_ANALYTICS_TOKEN_WWW | no | Convex env (www, prod only): project-scoped Vercel token for the `www` project; the digest reads its Web Analytics. Needs `VERCEL_ANALYTICS_PROJECT_WWW` |
| VERCEL_ANALYTICS_PROJECT_WWW | no | Convex env (www, prod only): the www Vercel project's name or ID |
| VERCEL_ANALYTICS_TOKEN_DOCS | no | Convex env (www, prod only): project-scoped Vercel token for the docs project. Needs `VERCEL_ANALYTICS_PROJECT_DOCS` |
| VERCEL_ANALYTICS_PROJECT_DOCS | no | Convex env (www, prod only): the docs Vercel project's name or ID |
| GITHUB_CLIENT_ID | no | Convex env (www, dev + prod): GitHub OAuth app client ID. Optional: unset hides nothing, GitHub sign-in errors |
| GITHUB_CLIENT_SECRET | no | Convex env (www, dev + prod): GitHub OAuth app client secret. Optional: unset hides nothing, GitHub sign-in errors |
| STRIPE_SECRET_KEY | no | Convex env (www, per deployment) + `apps/www/.env.local`: restricted runtime key (`rk_test_…`/`rk_live_…` — Checkout Sessions/Customers/Refunds write, Products+Prices read). Unset = `/founding` shows its unavailable label and the webhook refuses radar warnings |
| STRIPE_CATALOG_KEY | no | `apps/www/.env.local` only, for `scripts/stripe.mjs` (catalog, brand, refund, audit): restricted key with Products/Prices write. Never set on Vercel or Convex |
| STRIPE_WEBHOOK_SECRET | no | Convex env (www): the webhook endpoint's `whsec_…` — the `stripe listen` CLI secret on dev, the dashboard endpoint's secret on prod |
| STRIPE_FOUNDING_PRICE_ID | no | Convex env (www): the active founding `price_…` ID for the key's Stripe account (test and live differ) |
| FOUNDING_SEAT_CAP | no | Convex env (www): founding seat cap, a positive integer (30) |
