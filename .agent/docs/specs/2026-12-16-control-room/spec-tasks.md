---
status: done
spec_id: 2026-12-16-control-room
touches:
  - .agent/docs/specs/2026-12-16-control-room/**
  - .agent/docs/product/**
  - .agent/docs/research/**
  - .agent/docs/standards/**
  - .agent/docs/design/**
  - .omp/skills/**
  - README.md
  - apps/docs/**
  - packages/*/package.json
  - packages/create-vexcms/templates/**
  - apps/www/convex/seed.ts
  - apps/www/convex/seed.test.ts
  - apps/www/convex/vex.schema.ts
  - apps/www/src/vex.types.ts
  - apps/www/src/app/**
  - apps/www/src/fonts/**
  - apps/www/src/components/**
  - apps/www/src/lib/**
  - apps/www/src/context/**
  - apps/www/src/vexcms/**
  - apps/www/e2e/**
  - apps/www/public/**
prompt_version: 1
---

# 2026-12-16-control-room — Tasks

Low-care (developer, interview round 1): agents implement every group. Method carried from `2026-12-15-www-redesign`: one section block per design section, a worker per block folder, one integrator owning the registry (`blocks/{constants,config,index}.ts`) and `convex/seed.ts`, a per-section fidelity gate, then a whole-site sweep. Design source: `design/` (vendored round-6 hand-off). The developer reviewed the reference copy: seed copy = reference copy, except `LAWYER REVIEW`/legal strings (byte-identical) and code-reality fixes (code wins).

## Step 1 — Records, board, brand doc [agent]
Why: every later step reads the brand doc, the field-ownership decisions and the board.
Verify: `harness doctor` clean; `.agent/docs/product/brand.md` exists and README/AGENTS pointers name it; board rows CR-0…CR-13 exist; backlog has the lessons spec and the admin-pass spec.
- [x] Vendor `design/brand/BRAND.md` → `.agent/docs/product/brand.md`; add a pointer in `.omp/AGENTS.md` Pointers
- [x] Board rows + locks for `seed.ts`, registry, `globals.css`
- [x] Backlog: "Control Room admin pass (Part E) + admin font fallbacks" and "Lessons: design-to-code + block-field ownership (after CR implementation + developer review)"
- [x] `tasks.md`: spec in progress

## Step 2 — Brand foundations: tokens, fonts, theme preset [agent]
Why: every section reads Control × Ember tokens, `type-label`/`type-readout`/`led` utilities and the Archivo/Martian Mono faces.
Verify: `/` renders in Archivo headings + Martian labels in both themes; the active theme record is Control × Ember; `--font-sans` resolves to Geist; typecheck + `TZ=UTC` tests green.
- [x] Merge `design/brand/globals.css` into `apps/www/src/app/globals.css` (keep the shipped `type-*` measurements, `.prose-field`, `[data-reveal]` etc. from the last pass where R6 doesn't replace them)
- [x] Vendor Archivo + Martian Mono woff2 + OFL into `apps/www/src/fonts/`; `next/font/local` per `design/brand/fonts.ts`; `.variable` on `<html>`
- [x] `viewport.themeColor` → `#F2F3F5` / `#08090C`
- [x] `CONTROL_EMBER` first in `THEME_PRESETS` and active (www seed + create-vexcms templates via template-sync rules); keep Stark × Ember

## Step 3 — BrandMark variants + mark matrix [agent]
Why: the developer picks the symbol from a rendered matrix; the header stays legacy until then.
Verify: `BrandMark` renders `legacy | trace | trace-key | key` with `angle`/`stroke` props, unique mask ids per instance; `/brand` shows the matrix (stroke 1.5/1.75/2.0 × today's/steeper angle, each also in the Key) in both themes; header unchanged.
- [x] `BrandMark` variants + props + tests
- [x] Brand page matrix section (block) + seed

## Step 4 — Console parts [agent]
Why: every section block composes these; building them once keeps sections consistent.
Verify: unit tests for each part; `ProcHeader` numbers follow page order after a reorder (00 hero, ∎ launch, 01… others); reel engine loops (6.5 s hold, fade 320 ms + close 420 ms rewind), Pause is the only control, plays at 40% visibility, settles under reduced motion; rail slots keep fixed widths, flash 600 ms, marquee long values.
- [x] `ProcHeader` + `ProcNumberProvider` (PageContent computes numbers from block order); `SectionShell` takes `procLabel`
- [x] `ChannelTag`, `Led`, `Checklist` (row `icon` from a validated Lucide name list), `StatusBoard` (`stateLabel` per section), `Readout`
- [x] Reel engine (`useReel`): script type, fixed-height panes, typing clip reveal 22–24 ms/char line-at-a-time, rewind, pause, visibility, reduced motion
- [x] Telemetry rail: `RailSlot` (fixed ch widths, flash, marquee, `title`), `HomeRail` (demo events + fact fields), `ProcIndexRail` (derived from the page's PROC labels)
- [x] Shared field helpers: `procLabelField()`, `channelField()`, `checklistIconField()`; migrate `eyebrow` → `procLabel`

## Step 5 — Home sections [agent]
Why: `crHome()` is the primary reference.
Verify: fidelity gate per section (1280/390 × dark/light vs `crHome` frames, ±4px); behaviour table rows hold (panes resize from 1024 with separators + keyboard + min widths 190/190/320; loop hold/rewind; terminal `[vex]` lines match the CLI; readout counts computed).
- [x] `home_hero` → hero wall + home rail + terminal + readout + resizable panes
- [x] `config_ledger` → checklist + Local API reel
- [x] `convex_band` → status board
- [x] `faq` → Control Room FAQ
- [x] `cta` → launch sequence (steps editable, first step follows the package-manager picker)
- [x] Integrate + seed home (reference copy) + Pages reset

## Step 6 — Features sections [agent]
Why: `crFeatures()`.
Verify: fidelity gate per section vs `crFeatures` frames; codegen reel highlights only the two added fields; access panel has no outcomes/trace panel; procedure index rail links the page's procedures.
- [x] `page_hero` → Control Room compact hero (PROC 00, computed meta) + procedure index rail
- [x] `field_explorer`, `live_demo` (checklist), `included_ledger` (systems boards), `codegen_showcase` (codegen reel, script in component), `access_split` (checklist + access.ts fills height), `comparison`
- [x] Integrate + seed features + Pages reset

## Step 7 — Roadmap, Founding, Services, Brand, Accessibility [agent]
Why: Part B: restyle the live-wire layouts with the console parts.
Verify: per-section gate vs `live-wire-rounds-1-5.html` frames restyled with the parts (PROC headers, CH tags, checklist icons, status board for shipped lists, launch sequence CTA); founding states all render; `/founding` still fits 1280×800 above the footer; LAWYER REVIEW byte-identical.
- [x] `roadmap_stats`, `roadmap` (shipped list as status board)
- [x] `founding_checkout` (every state)
- [x] `services_package`
- [x] Brand + Accessibility page sections
- [x] Integrate + seed + Pages reset

## Step 8 — Copy (Part C) + wording sweep [agent]
Why: the developer reviewed the reference copy; every item in Part C and the "database" wording must land everywhere it's hard-coded.
Verify: each Part C item grep-checked in seed, block defaults, templates; no "second database"/"Convex is the database"/"a database" about Convex in site, docs, README, package descriptions; Local API location says `src/vexcms/api.ts` + `vexServerApi()` everywhere; admin route list matches a fresh scaffold.
- [x] Seed + block defaults + header/footer (Services before Founding; tagline "Mission control for your content.") + `siteSettings.description`
- [x] Docs/README/package.json wording sweep

## Step 9 — Harness brand pointers [agent]
Why: Part A.5: docs theme, scaffold templates, OG image, README, skills/standards read from `brand.md`.
Verify: list of changed files; `voice-and-wording.md` cross-references brand.md voice rules; templates synced.
- [x] Docs theme tokens/fonts note, OG image, README header, standards/skills pointers, create-vexcms templates (template-sync)

## Step 10 — Part F research + backlog issue [agent]
Why: list-animation and rapid-update behaviour need cited answers before the per-cell pulse is designed.
Verify: `.agent/docs/research/2026-12-16-list-updates.md` with code refs + Convex docs links; backlog entry for the opt-in per-cell pulse with scope, API shape, test plan.
- [x] Research doc
- [x] Backlog issue

## Step 11 — Whole-site fidelity sweep [agent]
Why: per-section gates miss cross-section drift (shared parts, type, rhythm).
Verify: `screenshots/sections/SWEEP.md` table, every section within ±4px at 1280/390 or a traced reason.
- [x] Sweep + route + iterate

## Step 12 — Gates [agent]
Why: hard constraints from the hand-off.
Verify: typecheck, `TZ=UTC` tests, lint 0 errors; e2e axe on every page light/dark; CLS 0 while demos loop/rewind and panes resize; reduced motion shows finished states; 390 no overflow; keyboard reaches every control/separator with visible focus; no class matches `^ad-|^ads-|advert|-ad-|banner-ad`; site bundle budget; Lighthouse via Vercel Preview (human queue).
- [x] Run + fix

## Step 13 — Manual checklist [agent]
Why: the developer's review list.
Verify: `manual-checklist.md` written from the code as built with ✅/❌/☐.
- [x] Manual checklist

## Step 14 — Brand mark roll-out (A2 Trace + Key) [agent]
Why: the owner picked the mark (design/brand-assets/, 2026-12-16); it replaces the legacy V everywhere.
Verify: favicon/icon/apple-icon/manifest live in light + dark tabs; header/footer lockup; admin sidebar Trace + VexCMS + ADMIN; /brand downloads serve the new files; README/docs logo + favicon; no `M2.5 3.25 7.25 12.75` / `M4 8 L16 24` left; outlined lockup SVG/PNGs; tests, typecheck, lint.
- [x] Favicons: developer's RealFaviconGenerator package installed in `apps/www/public` + `metadata` (manifest set to #08090C / display browser per the assets README); `npx realfavicon check 3030` all green — re-verified green by CrFinal, 2026-12-16
- [x] `BrandMark` → `trace` (default) / `key`; legacy removed; matrix block retired — verified: `BrandMark.tsx` only exports `"trace" | "key"`, the `legacy` path and its mask geometry are gone, `BrandMarks`/mark-matrix has no registry, seed, or block-folder trace left (CrFinal, 2026-12-16)
- [x] Header/footer lockup; admin sidebar mark; scaffold admin shows Key only (no favicon change in users' apps) — header/footer done (`Header`/`Footer` render `<BrandMark variant="trace" />`); admin sidebar mark landed 2026-12-17: `packages/react/src/admin/AdminSidebar.tsx` renders the Trace alone in the collapsed icon rail and the full wordmark + `ADMIN` tag expanded (changeset `.changeset/admin-sidebar-brand-lockup.md`); user apps keep their own favicons — no scaffold favicon change
- [x] `/brand` downloads + seed labels; outlined lockups (Archivo wght 700 wdth 112) — downloads + seed labels done (`apps/www/public/brand/` logo/mark/key SVG+PNG set + `vexcms-brand-kit.zip`, `seed.ts` brand page matches); the brand-v3 outline-converted wordmark (Vex + CMS superscript, Archivo-derived paths) shipped 2026-12-17 as `apps/{www,test}/public/brand/vexcms-logo-{light,dark}.svg` and `.github/assets/vexcms-wordmark.svg` (prefers-color-scheme variant)
- [x] README header, docs logo + favicon, OG image; GitHub avatar → human queue — README `.github/assets/vexcms-mark.png` updated; docs `astro.config.mjs` logo → `vexcms-trace.svg`, `favicon.svg` updated; OG image is the existing dynamic `siteSettings.ogImage` path (unaffected); GitHub avatar confirmed still human-queue-only (CrFinal, 2026-12-16)
