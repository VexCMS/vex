---
status: in-progress
spec_id: 2026-12-15-www-redesign
touches:
  - .agent/docs/specs/2026-12-15-www-redesign/**
  - .agent/docs/product/launch-coordination.md
  - .agent/docs/product/backlog.md
  - .agent/docs/standards/naming-conventions.md
  - .agent/docs/specs/2026-11-06-public-presence/public-copy.md
  - README.md
  - apps/docs/src/content/docs/roadmap.md
  - .changeset/*.md
  - pnpm-workspace.yaml
  - pnpm-lock.yaml
  - scripts/check-site-bundle.mjs
  - scripts/check-site-bundle.test.mjs
  - packages/react/src/forms/**
  - packages/react/src/fields/upload/**
  - packages/react/src/fields/relationship/**
  - packages/react/src/fields/commitTs/**
  - packages/react/src/collections/listView/ListViewLayout.tsx
  - packages/react/src/collections/listView/ListViewLayout.test.tsx
  - packages/react/src/adminEntry.ts
  - apps/www/package.json
  - apps/www/next.config.ts
  - apps/www/vitest.config.ts
  - apps/www/convex/seed.ts
  - apps/www/convex/seed.test.ts
  - apps/www/convex/founding/checkout.ts
  - apps/www/convex/founding/seats.test.ts
  - apps/www/convex/vex.schema.ts
  - apps/www/src/vex.types.ts
  - apps/www/public/demo/**
  - apps/www/src/app/globals.css
  - apps/www/src/app/(frontend)/(site)/layout.tsx
  - apps/www/src/app/(frontend)/(site)/PageContent.tsx
  - apps/www/src/context/PageMetaContext.tsx
  - apps/www/src/types/glsl.d.ts
  - apps/www/src/components/**
  - apps/www/src/lib/**
  - apps/www/src/vexcms/fields/**
  - apps/www/src/vexcms/blocks/**
prompt_version: 1
---

# 2026-12-15-www-redesign — Tasks

Low-care for this spec (developer, interview round 1): an agent implements every group from full code in spec.md. Shared files take the board lock named in each group (`launch-coordination.md` § Locks).

## Step 1 — Board, locks, records [agent]
Why: REDESIGN joins the launch board, changes what REVIEW's vexcms.dev entries 1–32 read, and must land before the REVIEW sign-off SHA (round 1, Q6).
Verify: `rg -n "REDESIGN-" .agent/docs/product/launch-coordination.md` lists REDESIGN-0…17, REDESIGN-R and two § Human queue items (REDESIGN-16, REDESIGN-R); `rg -n "www-redesign" .agent/docs/product/backlog.md` lists the template-port and per-field-editor-features entries
- [x] Board: REDESIGN row in the session table, § REDESIGN rows REDESIGN-0…17 and REDESIGN-R (REVIEW entries 1–32 re-read after the redesign deploys), § Human queue REDESIGN-16 (Vercel Preview for Lighthouse) and REDESIGN-R, § Log line
- [x] `backlog.md`: marketing-site template port of the redesign (template-sync run); per-field richtext editor features
- [x] `naming-conventions.md`: `www-block-module` and `host-app-component-folders` rules for the demo-island block folders and `components/HeroShader/`
- [x] `harness tasks move` / spec frontmatter `status: in-progress`

## Step 2 — Public copy first [agent]
Why: VW-001: strings that live in `public-copy.md` change there before any surface quotes them; the roadmap regrouping and the footer groups both touch it.
Verify: `rg -n "Next, in order|Later, in no particular order" .agent/docs/specs/2026-11-06-public-presence/public-copy.md` hits § Roadmap; § Footer has a `group` column with Product · Community · Project · Legal for all 19 links; `public-copy.md` lock taken and released
- [x] `public-copy.md` § Roadmap — after 0.1.0: phases 1–3 "Next, in order", phase 4 brownfield, voted items under "Later, in no particular order" with the vote link; § Footer: `group` column + `tagline`
- [x] `voice-and-wording.md`: one VW entry for any new wording rule the redesign brings (none expected; record "none" in the board note if so)

## Step 3 — Tooling: GLSL, three, R3F [agent]
Why: the shader is GLSL in `.glsl` files (owner's pattern); Turbopack loads them as strings with `type: "raw"`, vitest needs the same, and three/R3F join the catalog (P-015).
Verify: `pnpm --filter www typecheck` and `pnpm --filter www test` green; a colocated `src/components/HeroShader/glslImport.test.ts` asserts the imported fragment shader is a non-empty string containing `void main` (fails if vitest resolves `.glsl` as JS)
- [x] `pnpm-workspace.yaml` catalog + `apps/www/package.json`: `three`, `@react-three/fiber`, `@types/three` (lock: package.json)
- [x] `apps/www/next.config.ts`: `turbopack.rules["*.glsl"] = { type: "raw" }` (lock: next.config.ts)
- [x] `apps/www/src/types/glsl.d.ts`: `declare module "*.glsl"`
- [x] `apps/www/vitest.config.ts`: inline `glslRaw()` plugin (lock: vitest.config.ts)

## Step 4 — Package: upload, relationship, commitTs app-form leaves [agent]
Why: round 2 Q1: the field explorer and hero form use www's own app form; these three types have no `@vexcms/react/form` leaf, and the admin fields must render the same leaf so there is one implementation (forms.md).
Verify: `pnpm --filter @vexcms/react exec vitest run src/forms/UploadField.test.tsx src/forms/RelationshipField.test.tsx src/forms/CommitTsField.test.tsx src/fields/upload src/fields/relationship src/fields/commitTs`; `pnpm --filter @vexcms/react typecheck`; `node scripts/check-import-cost.mjs`; leaf tests render with NO Convex/QueryClient provider (fails if a leaf calls `useQuery`)
- [x] `packages/react/src/forms/UploadField.tsx` (+ test), `RelationshipField.tsx` (+ test), `CommitTsField.tsx` (+ test): plain props (`documents`, `searchResults`, `onSearch`, `onSelect`, picker state), compose the existing Empty/Filled/picker pieces
- [x] `forms/index.ts`, `forms/useAppForm.ts`: export and register the three leaves
- [x] `fields/upload/Field.tsx`, `fields/relationship/Field.tsx`, `fields/commitTs/Field.tsx`: fetch in the admin layer, render the leaf through `AdminFieldBinding`
- [x] `.changeset/*.md` (patch, P-025)

## Step 5 — Package: export `ListViewLayout` with `tabsSlot` [agent]
Why: round 2 Q2: the live list renders the real list chrome from sample rows; `SavedListViewTabs` needs Convex, so a caller without saved views passes its own tabs row.
Verify: `pnpm --filter @vexcms/react exec vitest run src/collections/listView/ListViewLayout.test.tsx` — renders 7 rows with `tabsSlot` and no ConvexProvider, footer "Showing 7 of 7" (fails if `SavedListViewTabs` still mounts); typecheck; check-import-cost
- [x] `ListViewLayout.tsx`: optional `tabsSlot?: ReactNode`
- [x] `adminEntry.ts`: export `ListViewLayout`, `ListViewLayoutProps`
- [x] `.changeset/*.md` (patch)

## Step 6 — Foundations: tokens, code surface, section fields, inline richtext, install row [agent]
Why: every block restyle reads these; derived tokens are `@theme color-mix()` (never stored); code panes follow the theme via `--syn-*`; the per-word blur on the LCP heading goes.
Verify: `pnpm --filter www exec vitest run src/lib src/components src/vexcms/fields`; `inlineRichtext` validate test rejects a bold mark and an `h2` and accepts `code` + `a`; `usePackageManager` test: SSR snapshot equals the seeded manager, a stored `bun` applies after hydration and both install rows switch together; `rg -n "TextEffect|AnimatedGroup|reveal.module" apps/www/src` → no hits; `rg -n "#[0-9a-fA-F]{3,6}\b|oklch\(|rgb\(" apps/www/src/vexcms/blocks --glob '*.tsx'` → no hits (renderers; sample data in `.ts` modules is allowed)
- [x] `globals.css`: `--color-hairline-strong`, `--color-code`, `--color-live`, `--color-mark`, `--color-syn-*`, motion tokens; delete the fixed dark `--color-code-*` block
- [x] `lib/highlight.ts` + `highlightClient.ts`: shiki `createCssVariablesTheme` mapped to `--syn-*`; `CodePane.tsx` restyle
- [x] `vexcms/fields/sectionFields.ts`, `vexcms/fields/inlineRichtext.ts` (+ tests); `lib/richTextNodes.ts` `code()`; `RichTextContent` `inline` variant
- [x] `components/SectionShell.tsx` (tone, joinPrevious, anchorId), `Container` rails
- [x] `lib/usePackageManager.ts` (+ test), `InstallCommand.tsx` reads it
- [x] delete `components/motion-primitives/*`

## Step 7 — Chrome: Header and Footer [agent]
Why: every page wears them; the footer gains `groups`/`tagline` (public-copy § Footer from Step 2) and phone dropdowns with no layout shift.
Verify: Footer/Header tests; `seed:reinit` (lock: seed.ts) then ardia at 390/1280 on :3030 shows four footer groups (dropdowns under 768, open from 768) and the header's Admin outline button with the gear; `e2e/widths.e2e.ts` passes
- [x] `Header/index.tsx` restyle (60px bar, `AdminDemoButton` outline + gear, `SessionButton` slot)
- [x] `Footer/config.ts` `groups[]`, `tagline`; `Footer/index.tsx`; `components/PhoneDetails.tsx` + `components/PhoneDetailsScript.tsx` (pre-paint close on phones, rendered once in the site layout)
- [x] `convex/seed.ts` header/footer entries

## Step 8 — Hero, Stats, CTA, FAQ [agent]
Why: the four blocks the home fold and close are built from; CTA takes over `how_it_works` as `cta.steps` plus the shared install row; FAQs become closed accordions at every width.
Verify: block tests (Hero heading is a plain `h1` with no animation class; FAQ answers present in SSR HTML while closed; CTA terminal's first command follows the shared package manager); `seed:reinit`; ardia `/` at 1280/390
- [x] `Hero/config.ts` + `index.tsx`: `background` (none · shader), `statusChip`, `subheading` → `inlineRichtext`, `sectionFields()`; full = left copy column + shader stage
- [x] `Stats`: `variant` (inline · band), `joinPrevious`
- [x] `CTA`: `actions[].variant`, `steps[]`, `terminalLabel`, `terminalNote`, `installCommand`, `subheading` → `inlineRichtext`
- [x] `FAQ`: closed `<details>` accordion, `columns`, `supportLabel`, `anchorId`; `FaqAccordion` updated
- [x] `convex/seed.ts`: one `SCAFFOLD_CTA` const spread into home/features/roadmap (round 1, Q4)

## Step 9 — Features, Split, Roadmap; retire how_it_works [agent]
Why: ledger rows replace the icon grid; roadmap regroups into Next/Later/Shipped with links out of descriptions; how_it_works is removed now (round 1, Q9).
Verify: block tests (roadmap counts derived; Later/Shipped closed on phones via the script, open on desktop); `rg -n "how_it_works|HowItWorks|BLOCK_SLUG_HOW_IT_WORKS" apps/www` → no hits; `vex dev` regenerates `vex.types.ts` without `HowItWorksBlock`; `seed:reinit`
- [x] `Features`: `eyebrow`, `variant` (ledger · flat · grid), `features[].group|code|linkLabel|linkHref`, `groupTags`
- [x] `Split`: `bullets[].label`, `tone`; `bullets[].icon` kept for grid only
- [x] `Roadmap`: `items[].phase|summary|linkLabel|linkHref`, `showFilter`, `plannedHeading`, `laterHeading`, `shippedHeading`, `voteLabel`, `voteHref`
- [x] delete `HowItWorks/`; `blocks/config.ts`, `index.ts`, `constants.ts`
- [x] `convex/seed.ts` features/roadmap

## Step 10 — Comparison, Offer; founding offer card [agent]
Why: two new static blocks (Payload mapping, the services package); the founding card gets the seat meter and price (round 1, Q7) inside its fixed-size card, every LAWYER REVIEW string word for word.
Verify: block tests; `convex/founding/seats.test.ts` (new `offerStatus` query: taken/total/price, `unavailable` without env); `rg -c "LAWYER REVIEW" apps/www/convex/seed.ts` unchanged (15) and `git diff -U0 apps/www/convex/seed.ts` shows no edit inside a LAWYER REVIEW string; `seed:reinit`; ardia `/founding`, `/services`
- [ ] `Comparison/` (config + renderer), `Offer/` (config + renderer), registration
- [ ] `FoundingCheckout`: offer card layout, `seatsLabel`, `priceNote`, faint shader still frame; display name always rendered, disabled until opt-in
- [ ] `convex/founding/checkout.ts` `offerStatus` query (+ test)
- [ ] `convex/seed.ts` founding/services

## Step 11 — Hero config demo (CodeShowcase live) [agent]
Why: the hero's moving piece: config → schema → admin, compiling at every frame, ending in the real form (www app form) with page-only state.
Verify: `CodeShowcase/demoSchema.test.ts` — the seeded schema pane equals `generateVexSchema` output for the seeded config (fails on any hand-written drift); `DemoPipeline` tests (reduced motion → settled, no timers; Pause → "Try the form" focuses Title; typing Title updates the header; no network/mutation); ardia drive on :3030
- [x] `CodeShowcase/config.ts`: `variant`, `adminPreview`, `adminTitle`, `adminSample`, `tryLabel`, `statusIdle`, `statusDone`; `heading` optional; `sectionFields()`
- [x] `CodeShowcase/DemoPipeline.tsx` (dynamic island), `demoPlayback.ts` (state machine), `pipelineData.ts`, `lib/demoForm.ts` (www app form, shared with Step 12)
- [x] `lib/demoEvents.ts` (`vx-demo` typing/rest events)
- [x] `convex/seed.ts` home showcase

## Step 12 — Field explorer [agent]
Why: every field type renders its real interactive input from www's own app form with bundled sample data (round 2 Q1, Q3: on /features).
Verify: `FieldExplorer/*.test.tsx` — one `it()` per type renders its leaf from the generic config; Reset restores samples; chip `aria-pressed`; the stage keeps its reserved height when switching types (style assertion); ardia drive on :3030 (type, date+time, colour popover, relationship + upload pickers, array add/move/remove, block picker, JSON edit, keyValue add, Reset)
- [x] `FieldExplorer/config.ts`, `index.tsx` (server shell + reserved stage), `FieldExplorerStage.tsx` (dynamic island), `fieldExplorerForm.ts`, `sampleData.ts`, `public/demo/*` sample images
- [x] registration + `convex/seed.ts` features

## Step 13 — Live list demo (live_demo) [agent]
Why: "Build tools for your clients": the real list chrome from `ListViewLayout` with sample rows; one row's Updated At ticks; no write path.
Verify: `LiveDemo/*.test.tsx` (7 rows, "Showing 7 of 7", ticking stops under reduced motion and when hidden); ardia :3030
- [x] `LiveDemo/config.ts`, `index.tsx`, `LiveDemoTable.tsx` (dynamic island), `sampleRows.ts`
- [x] registration + `convex/seed.ts` features

## Step 14 — Hero shader (reactive field) [agent]
Why: the quiet shader behind the full hero (round 1, Q1–Q2), a client island after idle, still frame first, colours from CSS variables, paused off-screen / hidden tab / while the demo types.
Verify: `HeroShader/*.test.ts(x)` (uniform reader maps computed `--background` etc. to `THREE.Color`; pause controller: hidden tab, off-screen, `vx-demo` typing all stop the loop and a rest event schedules a wave 800 ms later; `HeroStage` never calls the dynamic loader for `background: "none"` or without WebGL); reduced motion and no-WebGL render only `ShaderStill`; `node scripts/check-site-bundle.mjs --app apps/www`; ardia :3030 frames at rest and mid-wave in both themes, no three chunk on `/features`
- [ ] `components/HeroShader/{index.tsx,HeroStage.tsx,ReactiveField.tsx,vertex.glsl,fragment.glsl,useShaderColors.ts,useShaderPause.ts,useCappedFrame.ts}` (the still frame is the CSS-only `ShaderStill` from Step 8, so no poster images); `scripts/check-site-bundle.mjs` deny pattern
- [ ] Hero wiring (`HeroStage` replaces Step 8's still in the stage box); FoundingCheckout keeps the CSS-only `ShaderStill variant="offer"`

## Step 15 — Page composition and copy sweep [agent]
Why: home, features, roadmap, founding and services in the design's order, copy checked against VW-017–023 and the humanizer with `vex-overrides.md`; one reinit on dev.
Verify: `pnpm --filter www exec vitest run convex/seed.test.ts`; `seed:reinit` on dev; `rg -n "VexCMS" apps/www/convex/seed.ts` only at the listed exceptions; `rg -n "from \"./vex\"|@vexcms/core/server|convex/vex.ts" apps/www/convex/seed.ts` → no hits in code samples (VW-020)
- [ ] `convex/seed.ts` page order for all five pages, design strings, `~/vexcms/api` imports in samples

## Step 16 — Live in-browser verification [agent]
Why: the design is the source of truth for the look; tests can't see it.
Verify: `screenshots/app/` holds every page × 1280/390 × dark/light × motion on/reduced next to `screenshots/design/`; `comparison.md` records each difference and its disposition; demos driven with ardia; `pnpm --filter www typecheck`, `test`, `lint`; `pnpm --filter www test:e2e` (axe 1.0, widths); `node scripts/check-site-bundle.mjs --app apps/www`; Lighthouse on the Vercel Preview (§ Human queue)
- [ ] side-by-side screenshots + `comparison.md`
- [ ] demo drives (hero form, field explorer, live list, install row sync)
- [ ] static checks, e2e, bundle budget, Lighthouse

## Step 17 — Manual checklist [agent]
Why: the developer's acceptance pass, written from the code as built.
Verify: `manual-checklist.md` exists with ✅/☐/❌ rows
- [ ] Rows cover: home fold (shader + demo hand-off + install sync), every block restyle per page, field explorer per type group, live list, founding states (signed out, signed in, sold out, unavailable, member), services offer, footer/FAQ dropdowns on phones, reduced motion everywhere, theme edit in admin recolours shader and syntax, LAWYER REVIEW strings read, admin (`/admin`) unaffected by the package leaves, REVIEW entries 1–32 re-check handoff
