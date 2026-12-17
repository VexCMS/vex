---
status: done
spec_id: 2026-12-16-control-room
touches:
  - see spec-tasks.md
prompt_version: 1
---

# 2026-12-16-control-room — Spec

## Overview

Round 6 of the vexcms.dev design: the **Control Room** direction becomes the VexCMS brand. This spec rebuilds the marketing site (`apps/www`) in that design, ships the brand foundations (tokens, Archivo + Martian Mono, the Control × Ember theme preset, BrandMark variants), applies the developer-reviewed copy, points the harness at the new brand doc, and answers the Part F investigations. The admin panel pass (Part E) is a separate, later spec.

Design source (vendored, read-only): `design/` — `PROMPT.md` (the hand-off, Parts A–F), `brand/BRAND.md`, `reference/mission-control.html` (`crHome`, `crFeatures`, desk + mob frames), `reference/live-wire-rounds-1-5.html` (roadmap, founding + every checkout state, services), `reference/brand.html`, `reference/redesign.js` (every composition, reel scripts and demo engines), `reference/*.css`, `brand/{globals.css,fonts.ts,theme-preset.ts,symbols/}`, `FIELD-RENDERS.md`.

Low-care: agents implement. The reference implementation in `design/reference/redesign.js` + `mission-control.css` is the code source for markup, spacing and behaviour; this spec fixes the decisions, contracts and checks the implementation must meet rather than restating that code.

## Design Decisions

1. **New spec, same method** (developer, round 1). Mirrors `2026-12-15-www-redesign`: one section block per design section; a worker per block folder; one integrator owns `blocks/{constants,config,index}.ts` + `convex/seed.ts` (board lock); per-section fidelity gate (design vs app pairs at 1280/390 × dark/light, heights within ±4px, `screenshots/sections/`, append-only `NOTES.md`); a whole-site sweep last. Each agent measures in its own headless tab.
2. **Design truth = the rendered reference** (round 1), including doc-chrome quirks (e.g. `.doc-sec h2` 40px, `.doc h3` 20px, `.doc p`). Where the reference and the product disagree (CLI lines, file paths, field renders), the code wins and the deviation is listed in the report.
3. **Scope A–D + F** (round 1). Part E (admin) and the admin package reading `--font-display`/`--font-label` move to a later spec (round 3). The hero shader stays on hold. Archivo + Martian Mono load on vexcms.dev only; scaffolded projects fall back to Geist.
4. **Field ownership** (round 2) — the rule each block follows:
   | Data | Owner |
   |---|---|
   | PROC number (00 hero, 01… sections in page order, ∎ launch) | computed at render from block order (`ProcNumberProvider` in `PageContent`) |
   | PROC label | field `procLabel` (migrated from `eyebrow`) |
   | PROC right-side meta ("0.1.0-alpha", "6 procedures") | computed (package version at build; procedure count from the page) |
   | CH tags | field `channel` on blocks that render panels |
   | Home rail live values (state, last save, schema ms) | computed from the hero demo's events |
   | Home rail facts (20 field types, 8 npm packages…) | fields on `home_hero` |
   | Other pages' rail | derived from the page's PROC labels (procedure index), no block |
   | Hero terminal + readout | always rendered by `home_hero`; lines/counts computed from demo state |
   | Checklist row icon | field `icon` (select of a validated Lucide name list) |
   | Status-board state word | one `stateLabel` field per board section |
   | Reel scripts (Local API, codegen, launch playback) | component; the code must stay valid and match the CLI |
   | Reel/demo screen-reader captions | field |
   | Launch sequence steps | editable array (`label`, command/output lines); step 1's command always follows the package-manager picker |
   | Counts ("4 of 4 on"), LED states | computed |
   No `mode`/`variant`/`show*` knobs. Copy-only fields elsewhere (carried from the last pass).
5. **Evolve blocks in place** (round 3). Each Control Room section maps onto an existing block where 1:1 (`home_hero`, `config_ledger`, `convex_band`, `faq`, `cta`, `page_hero`, `field_explorer`, `live_demo`, `included_ledger`, `codegen_showcase`, `access_split`, `comparison`, `roadmap_stats`, `roadmap`, `founding_checkout`, `services_package`); new blocks only for new sections (e.g. the brand mark matrix); unused blocks are deleted; a Pages reset (Decision 27 of the previous spec) runs whenever a field changes type or a block is removed.
6. **BrandMark** (round 3): `BrandMark({ variant: "legacy" | "trace" | "trace-key" | "key", angle?, stroke? })`; the /brand page shows a matrix (stroke 1.5/1.75/2.0 × today's/steeper angle, each plain and cut into the Key) so the developer can pick; header/favicon stay `legacy` until the pick. Every inlined mask id is unique (`useId`).
7. **Theme preset** (round 3): `CONTROL_EMBER` (design/brand/theme-preset.ts; its `fontFamily` already points at `var(--font-geist-sans)`) goes first in `THEME_PRESETS` and becomes active in www and in the create-vexcms templates (template-sync rules); Stark × Ember stays.
8. **Harness** (round 3): `BRAND.md` vendored to `.agent/docs/product/brand.md`; docs theme, OG image, README, standards and skills that describe design or voice point at it.
9. **Part F** (round 3): research doc in `.agent/docs/research/` + backlog issue for the opt-in per-cell pulse; nothing built.
10. **Copy**: the developer reviewed the reference copy, so seed copy = the reference's copy (Part C items included), except `LAWYER REVIEW`/legal strings (byte-identical to the current seed) and code-reality fixes: the Local API is created once in `src/vexcms/api.ts` with `vexServerApi()` and imported from `~/vexcms/api`; the admin routes in a fresh scaffold are `app/(vexcms)/admin/layout.tsx` and `app/(vexcms)/admin/[[...path]]/page.tsx`; `vex dev` prints `[vex] Config found: <path>`, `[vex] Generated <path>`, `[vex] Watching <n> files for changes...` (packages/cli/src/commands/dev.ts, lib/generateSchema.ts).
11. **Class names**: nothing starts with `ad-`/`ads-`/`advert` or contains `-ad-`/`banner-ad` (ad-blocker cosmetic filters).

## Out of Scope

- Part E admin pass and admin font fallbacks (backlog: "Control Room admin pass").
- Hero shader (on hold, developer).
- Shipping Archivo/Martian Mono in scaffolds.
- The lessons spec — written after this spec is implemented and the developer has reviewed it; it captures every correction given (backlog: "Lessons: design-to-code + block-field ownership").

## Edge cases

- **Rail slot shift** — a changing value moves its neighbours. Done when: neighbour `getBoundingClientRect().left` is identical before/after a value change at 1280 and 390.
- **Rewind hard cut / CLS** — rewind removes lines without fading or shifts the section. Done when: a `PerformanceObserver('layout-shift')` over two full loops reports 0 and added lines fade (320 ms) then close (420 ms).
- **Pane resize** — min widths ignored or keyboard unsupported. Done when: e2e drags and arrow-keys each separator to its limit (config/schema ≥190, admin ≥320), Home/double-click resets, `aria-valuenow` updates; no separators below 1024.
- **PROC numbering after reorder** — numbers stored or stale. Done when: a unit test renders blocks in two orders and the numbers follow order (00 hero, ∎ launch).
- **Unknown Lucide icon** — an editor picks a name not in lucide-react. Done when: the select's options are generated from a list validated against `lucide-react` exports by a test.
- **LAWYER REVIEW drift** — Done when: every `LAWYER REVIEW` string in the new seed is byte-identical to the pre-spec seed (scripted diff).
- **Ad-blocker hiding** — Done when: a grep over `apps/www/src` for the banned class patterns returns nothing.
- **Reduced motion** — reels/rail still animate. Done when: e2e with `reducedMotion: "reduce"` sees finished files, no marquee/flash, no typing.
- **Launch step 1 ignores the picker** — Done when: changing the package manager updates the hero install row, the CTA install row and launch step 1 together.
- **Mobile rail** — Done when: under 768 only `vex dev` status + last save show and the rail's `scrollWidth === clientWidth`.

## Implementation

### Step 1 — Records, board, brand doc [agent]
Vendor BRAND.md; board rows CR-0…CR-13 in `launch-coordination.md` with locks (`seed.ts`, registry, `globals.css`); backlog entries (admin pass; lessons spec — note it runs after CR + developer review and captures every correction, and that the dev-spec interview must ask leading field-ownership questions like round 2 of this spec); `tasks.md` in-progress.

### Step 2 — Brand foundations [agent]
`globals.css`: merge `design/brand/globals.css` (every change marked `R6`) into the shipped file; keep last-pass utilities R6 doesn't replace (`type-*` measured values, `.prose-field`, section spacing). Fonts: `apps/www/src/fonts/{Archivo,MartianMono}/*.woff2` + `OFL.txt`, `src/app/fonts.ts` per `design/brand/fonts.ts`, `.variable` classes on `<html>` beside Geist. `layout.tsx` themeColor. Seed: `CONTROL_EMBER` first + active; templates via template-sync.

### Step 3 — BrandMark [agent]
`apps/www/src/components/BrandMark.tsx` (and the marketing-site template copy): variants from `design/brand/symbols/` (trace = t-series path parameterised by angle and stroke; key = round-1/cand-06; trace-key = k-series mask). Brand page: a `brand_marks` section block rendering the matrix (copy fields only; the matrix itself is component data).

### Step 4 — Console parts [agent]
`apps/www/src/components/console/`: `ProcHeader`, `ProcNumberProvider`/`useProcNumber(blockId)`, `ChannelTag`, `Led`, `Checklist`, `StatusBoard`, `Readout`, `Reel` + `useReel`, `RailSlot`, `HomeRail`, `ProcIndexRail`. `apps/www/src/vexcms/fields/console.ts`: `procLabelField()`, `channelField()`, `checklistIconField()` (options from `LUCIDE_CHECKLIST_ICONS`, a list checked against `lucide-react` exports in a test). `SectionShell` gains `procLabel` and renders `ProcHeader`. Demo events: reuse `src/lib/demoEvents.ts` for the hero → rail channel. Markup/CSS from `mission-control.css` (`.proc-h`, `.ch`, `.led`, `.ck`, `.board`, `.reel*`, `.rail*`, `.ro`).

### Step 5 — Home [agent]
Sections per `crHome()`; behaviour per the "Behaviour the blocks must keep" table (`design/reference/mission-control.html`) and PROMPT Part D. Seed in reference copy order: home_hero → config_ledger → convex_band → faq → cta.

### Step 6 — Features [agent]
Sections per `crFeatures()`; rail = procedure index. Order: page_hero → field_explorer → live_demo → included_ledger → codegen_showcase → access_split → comparison → cta.

### Step 7 — Other pages [agent]
Layouts and copy from `live-wire-rounds-1-5.html` (`roadmap`, `founding`, `foundingStates`, `services`), restyled with the console parts; brand and accessibility pages restyled the same way.

### Step 8 — Copy + wording sweep [agent]
Part C items 1–19 in seed, block defaults, header/footer, siteSettings, templates; repo-wide wording sweep (FactScout list: `HomeHero/config.ts:42`, `FAQ/config.ts:49`, `convex/seed.ts:1101`, template seed `:988`; docs/README/package descriptions). Specs/design docs are historical and not rewritten.

### Step 9 — Harness pointers [agent]
Docs (`apps/docs/astro.config.mjs` theme/custom CSS), OG (`apps/www/src/lib/metadata.ts` + any OG route), README header, `.agent/docs/standards/docs/voice-and-wording.md`, `.agent/docs/design/README.md`, skills mentioning design/voice; report the list.

### Step 10 — Part F [agent]
Research doc answering F1/F2 with `packages/react/src/collections/listView/`, `ui/data-table/` references and Convex docs links; backlog issue F3 with scope, API shape (`admin.list.changePulse`, per-user toggle), test plan.

### Step 11 — Sweep [agent]
As the last pass's FidelitySweep: every page, every section, 1280/390, route mismatches to owners, iterate ≤2 rounds, `SWEEP.md`.

### Step 12 — Gates [agent]
Typecheck, `TZ=UTC` vitest, lint; Playwright e2e for axe light/dark per page, CLS during loops/resizes, reduced motion, 390 overflow, keyboard focus; banned class grep; `scripts/check-site-bundle.mjs`; Lighthouse → human queue (Vercel Preview).

### Step 13 — Manual checklist [agent]
`manual-checklist.md` from the code as built.
