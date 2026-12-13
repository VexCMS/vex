# REVIEW inventory — derived 2026-12-10 from production

Five read-only passes on 2026-12-10, against production (`master`), `gh`, `npm view` and
`git ls-files`. The raw per-surface notes went into the generated checklist entries. This file keeps
the counts, the commands and what the passes turned up.

## Counts

| Surface | Count | Source |
|---|---|---|
| docs.vexcms.dev sitemap URLs | 1122 | `curl -s https://docs.vexcms.dev/sitemap-index.xml` → `sitemap-0.xml` |
| — `/api/**` (TypeDoc, out of scope) | 1063 | same |
| — in scope: top-level 4, `guides/` 26, `fields/` 23, `dev/` 6 | **59** | same; 59/59 matched to `apps/docs/src/content/docs/**` (no orphans) |
| docs non-sitemap public files | 6 (`/llms.txt`, `/llms-full.txt`, `/llms-small.txt`, `/agent-setup.md`, `/_llms-txt/guides.txt`, `/_llms-txt/fields.txt`) + 404 page | `curl -s -o /dev/null -w '%{http_code}'` |
| vexcms.dev sitemap URLs | **10** (7 seeded `pages` + 3 `policies`) | `curl -s https://vexcms.dev/sitemap.xml` |
| vexcms.dev non-sitemap routes | `/tour`, `/admin` (+ 12 anonymous admin views, 1 global), `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/unauthorized`, 404, `@policy` modal | `apps/www/src/app/**`, `apps/www/src/vex.config.ts` |
| vexcms.dev seeded posts | 1 (`vexcms-0-1-0`, draft, out of scope: LK pass 2) | `apps/www/convex/seed.ts` |
| www footer links / socialLinks | 19 / 2 | seed `Main Footer` |
| GitHub community files (README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, LICENSE, NOTICE, PR template, FUNDING.yml, issue `config.yml` + 2 forms) | 11, byte-identical `master` = `dev` | `gh api repos/VexCMS/vex/contents/<path>` blob SHA vs `git hash-object` |
| Discussion categories / open Ideas discussions | 4 / 1 (#97 vote) | `gh api graphql` |
| Open issues / `good first issue` | **0 / 0** | `gh issue list --repo VexCMS/vex` |
| Labels: `.github/labels.yml` vs live | 29 vs 29, no drift | `gh api repos/VexCMS/vex/labels` |
| Published npm packages | **8** (`@vexcms/core`, `react`, `next`, `cli`, `better-auth`, `file-storage-convex`, `richtext-plate`, `create-vexcms`) | `packages/*/package.json` without `private`; `npm view` |
| Agent skill files | 4 (`skills/README.md`, `SKILL.md`, 2 `references/*.md`) | `git ls-files skills` |
| Release-notes highlights / breaking groups | 6 / 8 (all 8 cited in CHANGELOGs) | `.agent/docs/specs/2026-11-06-public-presence/release-notes.md` |
| Code: tracked files `apps/www` / `apps/test` / `base-nextjs` / `marketing-site` | 328 / 316 / 106 / 98 | `git ls-files <root>` |
| Code: authored (after skip classes) | ~301 / ~250 / 92 / 89 | see checklist § Template and site code |
| Interactions | see `interaction-checklist.md` header | specs PAY, NOTIFY, TEL, INIT, SK, PM, LI, CW, LEGAL + code |

## What the inventory turned up

Every item is attached to the checklist entry it belongs to. They're repeated here so none gets lost.

1. **Repo moved to `VexCMS/vex`.** `github.com/ianyimi/vex` 301s (repo root, issues, Discussions,
   #97, advisories, LICENSE blob). `public-copy.md` and the skill install command
   (`npx skills add ianyimi/vex`) still use `ianyimi/vex`. `apps/www/convex/seed.ts` already uses
   `VexCMS/vex` (12×, 0× `ianyimi`), but **production still renders `ianyimi/vex`** (curl of `/`,
   2026-12-10). The prod content predates the current seed: `seed:reinit --prod` hasn't run since.
   `/tour` and SECURITY.md use `VexCMS/vex`.
2. **The repo description says ABAC** (L-006, still open); every other surface says RBAC.
3. **npm:** `latest` is `0.0.20` for 5 packages and `0.1.0-alpha.2` for `next`/`react`/
   `richtext-plate`; `alpha` = `0.1.0-alpha.46` everywhere. npmjs.com renders the `latest` version's
   README, so until Release the package pages show 0.0.20/alpha.2 content (the registry packument
   `readme` for `@vexcms/core` is empty; the alpha.46 tarball does ship `README.md`). L-005: `core`,
   `cli`, `better-auth` and `create-vexcms` show null `homepage`/`repository`/`bugs`/`license`/
   `engines` on the registry.
4. **create-vexcms** hardcodes `.version('0.0.2')`, so `--version` doesn't match npm.
5. **GitHub Sponsors:** the live bio differs from `public-copy.md` ("I'm building" / "will arrive"
   vs "I build" / "may come"). Only the $50/$250 tiers showed in the HTML; the $3/$10 tiers need a
   browser check. Buy Me a Coffee shows a generic personal bio.
6. **0 open issues and 0 `good first issue`.** CONTRIBUTING's issue-first flow has nothing to point at.
7. **The bug form's adapter dropdown omits `@vexcms/next`.**
8. **`packages/react/CHANGELOG.md` is headed `# @vexcms/ui`**, and the release notes link it.
9. **docs:** there's no `robots.txt` (404). `dev/adding-a-field-type.mdx:57` links branch `main`,
   which 404s. `compare.mdx` `[^p6]` is still 404 (L-004). The Next.js-group guides appear twice in
   the sidebar. The fields tree has 23 pages against the headline "Twenty field types" (4 are layout
   fields). There are 0 bare "Vex " hits in the docs; L-007's docs part needs a re-check.
10. **www:** prices on `/founding` and `/services` conflict with `public-copy.md`'s "never name a price"
    header and VW-002, so they need a ruling. There are `LAWYER REVIEW` markers in the seed. The LLC
    name is pending the LLC-2 rename (Paddle domain review). `/services` has no form, only
    `mailto:agency@`. `/tour` is linked from no nav, footer or home page (M-061). The npm footer link
    returns 403 to curl (bot block; check in a browser).
11. **Interactions:** the published alpha's create-vexcms installs cleanly only on pnpm 10 and bun
    (PM `matrix.md`), and the fixes ship with the review alpha. The marketing template's first
    sign-up lands on `/`. Opt-out email to `business@` needs a manual `listing:removeByEmail`. Nothing
    alerts on rate-limit hits or failing Convex functions (Convex Pro only). The `#inbox` relay is
    built but unused.
12. **Board prerequisites:** NOTIFY-7, LI-15, PP-8 and LI-8 are done (developer, 2026-12-10). LI-9 is
    open. CW-8 has drifted: `master` requires axe + lighthouse (no `CI`), `dev` requires axe +
    lighthouse + Release, and the squash message default is "commit messages".
13. **TEL consent/legal gate** (runtime-telemetry Step 12) is unchecked. It stays a separate Release gate.
14. **Production www content lags `seed.ts`** (see 1). Until `pnpm --filter www exec convex run
    seed:reinit --prod` runs, the vexcms.dev entries show older copy than the source the fixes edit.
    Reseed before reading the vexcms.dev domain (human queue).

## Link-check baseline (2026-12-10, `node link-check.mjs prod`)

75 pages crawled (59 docs + 10 www sitemap + 6 extra routes), 189 unique links. Broken: 2.
`https://github.com/VexCMS/vex/blob/main/.agent/docs/standards/core/adding-a-field-type.md` (404,
from docs `dev/adding-a-field-type/`, a new finding) and `https://payloadcms.com/pricing` (404, from
`compare/`, L-004). Manual (bot-blocked, check in a browser): `npmjs.com/package/@vexcms/core`,
`npmjs.com/package/convex-test`, `buymeacoffee.com/zaye`; GitHub returned 429 on the `ianyimi/vex`
LICENSE redirect during the crawl.
