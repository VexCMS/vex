# {{PROJECT_NAME}}

A VexCMS project built with Next.js, Better Auth, and Convex.

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start Vex

In one terminal, start the Vex CLI and leave it running:

```bash
npx vex dev
```

`vex dev` replaces `convex dev`. It generates your Convex schema and types from
`vex.config.ts`, runs Convex's dev server, and regenerates both whenever the
config changes.

The first run sets up Convex:

- Asks you to log in to Convex, or create an account.
- Creates (or links) your dev deployment.
- Writes the real `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL` and
  `CONVEX_DEPLOYMENT` into `.env.local`, replacing the placeholders.

### 3. Set the deployment's environment variables

`.env.local` already has a generated `BETTER_AUTH_SECRET` and a
`http://localhost:3010` `SITE_URL`/`NEXT_PUBLIC_SITE_URL` pair, so the app
builds and typechecks immediately.

`next.config.ts` reads `NEXT_PUBLIC_CONVEX_URL` at build/start time and adds that
deployment's hostname to `images.remotePatterns` automatically, so `next/image` can serve
uploaded media without a manual edit.

Better Auth runs inside your Convex deployment, not in the Next.js server —
it does **not** read `.env.local`. In a second terminal, set the same two
values on the deployment itself:

```bash
npx convex env set SITE_URL http://localhost:3010
npx convex env set BETTER_AUTH_SECRET <the BETTER_AUTH_SECRET value from .env.local>
```

Skipping this step is the most common cause of a `403` on your first sign-in
attempt.

### 4. Run Next.js

In the same second terminal:

```bash
pnpm dev
```

If you scaffolded the marketing-site starter (no `--bare`), seed its starter
content once, while `vex dev` is running:

```bash
pnpm seed
```

### 5. Create your admin account

Visit `http://localhost:3010` and sign up — the "Create Admin Account" button on
a `--bare` project, or "Sign in" → "Sign up" in the marketing site's header. The
first user to sign up on a fresh project is automatically promoted to admin and
sent to `/admin` — see `convex/vex/firstUser.ts`.

Everyone who signs up after that gets the `user` role: no admin panel. To let
someone in, edit their user in `/admin` and add `editor` (creates, edits and
publishes content) or `viewer` (read-only). Roles and their permissions live in
`src/db/constants/auth.ts` and `src/auth/access.ts`.

### 6. Read the example collection

`src/vexcms/collections/posts.ts` is an example: drafts, a lifecycle hook,
relationships, uploads, groups, arrays, a conditional field and rich text, each
with a short comment. Its header lists the lines to delete when you no longer
need it.

<!-- {{OAUTH_SETUP_GUIDE}} -->

## Project Structure

```
.
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (frontend)/         # Public site routes
│   │   ├── (vexcms)/admin/     # Admin panel routes
│   │   └── layout.tsx          # Root layout
│   ├── auth/                   # Auth client + server helpers, access control
│   ├── components/             # React components
│   ├── vexcms/collections/     # Collection definitions
│   ├── vex.config.ts           # VexCMS client config (collections, globals, access)
│   ├── vex.config.server.ts    # VexCMS server config (auth adapter, storage adapters)
│   └── env.mjs                 # Typed environment variables
├── convex/                     # Convex backend
│   ├── auth/                   # Better Auth config + plugins (schema.ts, options.ts)
│   ├── vex/                    # Bootstrap, media, globals endpoints
│   └── schema.ts               # Database schema
└── .env.local                  # Environment variables (not committed)
```

## Scripts

Run `vex` through your package manager, e.g. `npx vex dev`. The `vex:*` scripts
below are optional aliases for the same commands.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the Next.js dev server |
| `pnpm vex:dev` | Alias for `npx vex dev` — schema watcher + `convex dev` |
| `pnpm vex:generate` | Alias for `npx vex dev --once` — regenerate the Convex schema and types once |
| `pnpm build` | Build for production |
| `pnpm start` | Serve the production build |
| `pnpm typecheck` | Type check without emitting |
| `pnpm lint` | Lint |
| `pnpm format` | Format with Prettier |
| `pnpm secret:create` | Generate a Better Auth secret |
| `pnpm vex:update` | Update every `@vexcms/*` package |
| `pnpm vex:deploy` | Alias for `npx vex deploy` — generate the schema and deploy to Convex production |

## Documentation

- **VexCMS**: [docs.vexcms.dev](https://docs.vexcms.dev)
- **Next.js**: [nextjs.org/docs](https://nextjs.org/docs)
- **Better Auth**: [better-auth.com/docs](https://www.better-auth.com/docs)
- **Convex**: [docs.convex.dev](https://docs.convex.dev)

## Deployment

See the [deployment guide](https://docs.vexcms.dev/guides/deployment/) for the full walkthrough
(production Convex env, Vercel env vars, build command). Short version:

```bash
npx vex deploy
```

pushes your schema and deploys to Convex production. Then deploy this app to Vercel with the
build command `npx vex deploy --cmd 'pnpm build'`, and `CONVEX_DEPLOY_KEY` set to a
**Production**-scoped deploy key.
