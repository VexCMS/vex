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
