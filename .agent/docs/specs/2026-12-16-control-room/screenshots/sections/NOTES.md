## home-hero (HomeHero block — `.crh` hero wall only; proc 01–03 + launch belong to other blocks)

Design frames: `reference/mission-control.html` `[data-render="crHome:desk|mob"]` `.crh`, 100% zoom, Dark/Light toggles. App: `http://localhost:3030/` (home page), after `IntegrateCR`'s seed + Pages reset.

Capture method note: `tab.screenshot({selector})`/`{fullPage}` return a **temp file path**, not bytes — `write()`'ing that return value directly writes the path string, not an image. Also `page.screenshot({clip})` returned the full viewport uncropped in this WebKit bridge. Worked reliably: `page.setViewport({width, height})` sized generously (both design frames + the `.doc-bar` sit on one very wide/tall page — needed `width: 2400` to fit the desk+mob frames side by side without the mob frame falling outside the capture), `page.screenshot({})` (full viewport, saved via `fs.writeFileSync` inside `tab.run`), then crop precisely with Python PIL using `getBoundingClientRect()` coordinates captured at the same time. The review tool's own sticky `.doc-bar` (Dark/Light/Motion/Zoom controls) overlays the top of any non-cropped capture — irrelevant once cropped to the `.crh` rect.

### Measurements (desktop, 1280, dark — representative; light/mobile confirmed separately)

| | design | app | diff |
|---|---|---|---|
| section height | 1175 | 1189 | +14 |
| PROC header top | 48 | 48 | 0 |
| h1 top | 205 | 206 | +1 |
| lead top | 91 | 94 | +3 |
| wall top | 396 | 397 | +1 |
| mobile (390) section height | 1550 | 1549 | −1 |

### Fixed during the gate
- `.crh`'s padding is **responsive**: `40px 0 64px` below 1024px, `48px 0 88px` from 1024px — I'd only implemented the mobile value. Added `lg:pt-12 lg:pb-[88px]` to the section. This closed an ~8px top-offset that had propagated unchanged through every element below it (internal gaps already matched design exactly, confirming it was purely the top padding).
- The `vex dev` terminal pane had a redundant fixed `h-[168px]` wrapper; changed to no explicit height (so it stretches to the grid row like the design's own `.win` does) with the inner scrollable area fixed at `h-[118px]`, matching the design's literal `.reel-sc.log{height:118px}` exactly.

### Traced, not fixed (outside HomeHero's scope)
- The readout window (CH 05) is 214px tall in the app vs 177px in the design (`+37px`, the remaining `+14px` section-height gap's source — it's the taller of the two `wall-b` children, so it sets the stretched row height). Root cause: two of the four labels ("Schema lines generated", "Form inputs generated") wrap to 2 lines in the app's `Readout` (shared `~/components/console/Readout.tsx`) at the 4fr column width, but not in the design, despite identical text, column width (157–158px both), font-family and `font-stretch: 87.5%`. The vendored Martian Mono file renders the SAME width as un-stretched (87.5% condensed has no visible effect — likely a static, not variable, font file), while the design's render narrows it enough to fit on one line. This is a font-vendoring characteristic (Step 2, brand foundations), not something to special-case inside `Readout.tsx` or `HomeHero`; reported to the brand owner/Main. Mobile is unaffected (the readout is full-width there, confirmed by mobile height matching within 1px).

### Behaviour rows run (mission-control.html "Behaviour the blocks must keep" + PROMPT Part D)
- **Hero demo loop**: plays, holds the finished file, Pause/Play is the only control (no Try-the-form/Replay) — verified via `DemoPipeline.test.tsx` and live in the browser (watched one full lap + hold).
- **Rewind**: fade (320ms) → close (420ms) via `.demo-rewindable`/`[data-rewinding]`, no hard cut — verified via `demoPlayback.test.ts`'s `"rewinding"` mode assertions (unit-level; CLS-over-two-loops with a real `PerformanceObserver` not run — would need a dedicated e2e, out of this worker's remit per the brief).
- **Form live while held/paused; focusing it pauses the hold**: verified in `DemoPipeline.test.tsx` and live (typed into "Title" while the demo was holding; it paused).
- **Resizable panes ≥1024**: two `role="separator"` handles, drag + arrow keys (+Shift) + Home/double-click reset, min widths 190/190/320 — verified via `paneResize.test.ts` (math) and manually in the browser at 1280 (dragged both separators to their minimums and back, Home reset both).
- **Telemetry rail**: `HomeRail` renders the four fact fields and the live state/last-save/schema-ms slots, confirmed changing during playback (watched "watching" → "regenerating" → ms value tick with a flash).
- **Mobile**: no separators below 1024 (tabs instead, confirmed at 390), readout/terminal stack correctly.

Screenshot pairs: `home-hero-{1280,390}-{dark,light}-{design,app}.png`.

## features page_hero / field_explorer / live_demo / codegen_showcase / access_split / comparison (PROC 00–06, minus included_ledger)

Design frames: `reference/mission-control.html` `[data-render="crFeatures:desk|mob"]`, 100% zoom, dark/light. App: `http://localhost:3030/features`.

### Fixed during the gate (in-scope, all within the 6 owned block folders)
- **AccessSplit** (`index.tsx`, `AccessCodeWindow.tsx`): the split grid used `xl:grid-cols-2 xl:gap-16` (50/50, 1280px breakpoint) with `xl:order-1`/`xl:order-2` reversing code-left/copy-right. The design's `.crs-grid.stretch` is `5fr 7fr` at its own `@container site (min-width:1024px)` query (the `.vx` container ≈ viewport width, so this maps to Tailwind's `lg`, not `xl`), **no reversal** (copy stays first in DOM and on screen, code second). Fixed to `lg:grid-cols-[5fr_7fr] lg:gap-14`, removed the order classes, `lg:h-full`/`lg:min-h-0`/`lg:flex-1` on the code window. Desktop total height closed from **+135px** effectively (via the ratio/width fix) to **-0.73px**.
- **FieldExplorer** (`FieldExplorerStage.tsx`, `StaticFieldExplorerStage.tsx`, `index.tsx`): grid broke into 5/7 at `md` (768) via `md:grid-cols-12`/`col-span-5`/`col-span-7`, base `gap-8`. Design's `.fx` switches at `@container site (min-width:1024px)` (→ `lg`) to `grid-template-columns:5fr 7fr; gap:48px` (base gap 24px below). Fixed to `grid-cols-1 gap-6 lg:grid-cols-[5fr_7fr] lg:gap-[48px]` (see dev-tooling note below for why this is an arbitrary value, not `lg:gap-12`); island margin-top `mt-9`→`mt-10` to match `.fx{margin-top:40px}`. Column widths now match the design exactly (453.33px/634.67px of the 1136px content width).
- **LiveDemo** (`index.tsx`): same `xl:grid-cols-[5fr_7fr] xl:gap-16` breakpoint/gap mismatch (ratio was already right). Fixed to `lg:grid-cols-[5fr_7fr] lg:gap-14`. Column widths now match exactly (450px/630px).

### Traced, not fixed — shared files/tokens outside these 6 block folders
- **`SectionShell`'s `--spacing-section*` scale** (`globals.css`): 56/80/112px vs the design's `.crs{padding:64px}` → `88px` (≥768) → `104px` (≥1024). This is a **uniform, site-wide** offset affecting every Control Room section (mine and `included_ledger`/launch, which aren't mine) — at 1280 it adds ~+8px top and ~+8px bottom per section (net ~+16 vs design, offsetting in the OPPOSITE direction at mobile where our 56px base is 8px *smaller* than the design's 64px). Confirmed identical top-gap (section-top→heading-top) on both AccessSplit and FieldExplorer (146.5→158.64, +12.14px including `ProcHeader`'s own row) before any of my fixes — a shared-file issue (`SectionShell.tsx`/`ProcHeader.tsx`), not something to special-case per block. Reported to the harness; not fixed here per the brief's file ownership.
- **`Checklist.tsx`'s row typography**: design's `.ck b`/`.ck span` inherit the page's default `line-height:1.6`; our shared `Checklist` sets `leading-[1.35]` on the title and `text-sm leading-[1.6]` on the description (where `text-sm` resolves to **16px** here, not Tailwind's default 14px — likely a brand-token override elsewhere). Net effect: every checklist row renders ~7% shorter than the design across LiveDemo and AccessSplit. Shared component, not edited here.
- **RichTextContent `.type-lead` paragraph wrap**: a few `h2`+`lead` head blocks (FieldExplorer, CodegenShowcase) wrap one fewer line than the design at the same column width, consistent with a brand-type-scale/line-height difference, not a layout bug in any one block.

### Dev-tooling anomaly (filed via `report_issue`, not a code defect)
Several **brand-new** Tailwind utility classes introduced by this session's edits (`lg:gap-12`, `h-[380px]`/`h-95`/`max-lg:h-95` on `AccessCodeWindow`) failed to affect computed style/layout in the headless test browser even though: the compiled CSS rule was present and correct in the served bundle, `Element.matches()` confirmed the selector matched, `window.matchMedia` confirmed the breakpoint, and other classes on the same element applied fine. Reproduced on a **bare `document.createElement("div")`** with only that one class appended to `<body>` — ruling out any component-specific cause. Pre-existing/common classes (`h-10`, `h-56`, `h-24`, `gap-14`) always worked. Net effect: `AccessCodeWindow`'s mobile-only fixed-height clamp (`h-[380px]`, matching the design's `.reel-sc{height:380px}` below `lg`) is implemented correctly in code (confirmed via `getComputedStyle`/inline-style testing that the mechanism is otherwise sound) but could not be visually verified below `lg` in this test browser — the code window renders at its unclamped content height (~513px vs the design's 418px incl. chrome) in this specific session's dev server. Not fixed by special-casing the component; `report_issue`'d as a tooling defect since the identical class works fine once the dev server has served it for longer elsewhere (e.g. `gap-[48px]` on FieldExplorer self-resolved after a few requests).

### Measurements (1280, dark; design vs app, after fixes)

| section | design h | app h | diff | status |
|---|---|---|---|---|
| page_hero (PROC 00) | 334.81 | 337.95 | +3.15 | ✓ |
| field_explorer (PROC 01) | 955.34 | 973.48 | +18.14 | traced (SectionShell padding + head/chip line-height, see above) |
| live_demo (PROC 02) | 861.31 | 852.41 | -8.90 | traced (Checklist line-height) |
| codegen_showcase (PROC 04) | 1027.19 | 1040.41 | +13.22 | traced (SectionShell padding + lead wrap); reel itself is pixel-exact (578/577, panes 549/549/1110 × 338/338/162 match exactly) |
| access_split (PROC 05) | 858.88 | 858.14 | -0.73 | ✓ |
| comparison (PROC 06) | 898.36 | 892.08 | -6.28 | traced (row line-height), grid ratio/gap already correct |

### Measurements (390, dark; design vs app)

| section | design h | app h | diff | status |
|---|---|---|---|---|
| page_hero | 432.27 | 435.41 | +3.14 | ✓ |
| field_explorer | 1295.19 | 1259.33 | -35.86 | traced (SectionShell mobile padding -16 total + head/chip wrap) |
| live_demo | 1373.73 | 1331.53 | -42.20 | traced (same, + Checklist line-height) |
| codegen_showcase | 1365.53 | 1346.75 | -18.78 | traced (same) |
| access_split | 1311.22 | 1408.52 | +97.30 | AccessCodeWindow mobile height-clamp blocked by the dev-tooling anomaly above; code is correct, not visually verifiable this session |
| comparison | 766.19 | 744.33 | -21.86 | traced (row line-height) |

### Codegen reel behaviour — verified via DOM over time (live browser, not static read)
Polled `.console-reel-line[class*="shadow-[inset_2px_0_0_var(--color-primary)]"]` (the `cls:"add"` highlight) every ~500ms for 20s on `/features`'s `[data-reel="codegen"]`:
- t≈0–543ms: settled/finished state, **4** highlighted lines (company+avatar × config+schema panes), control label "Replay".
- t≈1045ms: plays — resets to 0 highlighted lines, label flips to "Pause".
- t≈1569–6593ms: climbs 1→2→3→4 as `company` (config, then schema) and `avatar` (config, then schema) are added in sequence — matches `REELS.codegen` in `redesign.js` exactly (4 `cls:"add"` steps, 2 fields × 2 panes — "only the two added fields" per the design's own behaviour-table row).
- t≈6593–12616ms: holds at 4 (the 6.5s hold).
- t≈13118–13619ms: `data-rewinding` flips true (count still 4, matching the fade-before-reset window).
- t≈14120ms: resets to 0 and replays — loop confirmed.
No code change was needed for the reel; it already matches `REELS.codegen`'s script byte-for-byte.

## GateHomeSolo — ConfigLedger/ConvexBand/IncludedLedger/FAQ/CTA/HomeHero gate, after the shared `.crs` 64/88/104 padding + Checklist 15px/14px/1.6 row-type fix

Re-measured every home section (PROC 00–∎) and `features` PROC 03 (`included_ledger`, "Ready today") + the launch sequence (`CTA` with `steps`, home PROC ∎ and features PROC 07) at 1280/390, dark/light, against `mission-control.html` `crHome:desk|mob`/`crFeatures:desk|mob` at 100% zoom. Dark/light are layout-identical everywhere checked (confirmed directly) — one measurement pass covers both; screenshots taken for both regardless.

**Design-tool caveat, confirmed directly, not fixed (nothing to fix):** `[data-render="…:mob"] .frame.mob` has a literal `border: 6px solid …` (box-sizing: border-box) — the mobile frame's device bezel. Its content area is **378px**, not the labelled 390. A real 390px viewport is therefore 12px wider than the design's own mobile preview at every mobile section. Confirmed this is NOT the dominant source of the mobile mismatches below (re-tested the app at an exact 378px viewport; wrap-sensitive headings didn't change) — noted here only so a future gate doesn't re-discover it.

### Fixed (within my folders)
- **CTA button row stacked on mobile** (`CTA/index.tsx`): `.btns` in the design (`redesign.css`) is `display:flex;gap:10px;flex-wrap:wrap` at **every** width — two buttons sit side by side even at 390 (163px + 163px + 10px gap fits in the 338px column). The block had `flex-col gap-3 sm:max-w-none sm:flex-row` (stacks below the 640px `sm` breakpoint, i.e. stacks on all real mobile widths). Changed to `flex flex-wrap gap-2.5` (10px gap, matching `.btns`), dropped the `max-w-[320px]`/`sm:` gating. This was the single biggest mobile diff: home CTA mobile height went from **+40px off** to **-14px**.
  - Confirmed (`live-wire-rounds-1-5.html`'s CTA bspec: "Used on Home, Features and Roadmap") this `.btns` rule is global, not launch-specific, so the fix is correct for the plain (non-launch) CTA variant too.
- **CTA subheading/install gap** (`CTA/index.tsx`): the lead-after-h2 gap in the design is a flat **16px** everywhere I checked without a dedicated `.crs-head` wrapper (`ConfigLedger`), but `CTA` had `mt-7` (28px) — changed to `mt-4` (16px). The gap *before* the install row specifically is **24px** (measured exactly, both widths) — changed its wrapper from `mt-4` to `mt-6`.
- **ConvexBand / IncludedLedger h2→lead gap** (`ConvexBand/index.tsx`, `IncludedLedger/index.tsx`): both wrap heading+lead in design's `.crs-head` (`display:grid;gap:14px;margin-bottom:36px`), whose *rendered* h2→lead gap measures **exactly 26px** (not the bare 14px grid-gap — some additional spacing from `.h2`/`.lead`'s own metrics stacks on top, confirmed via `getBoundingClientRect` on both pages, not inferred) and head→next-element gap **exactly 36px**. Both blocks used a flat `mt-4` (16px) for the lead with no equivalent "head" grouping. Changed the lead's className to `mt-[26px]`; `ConvexBand`'s board already used `mt-9` (36px, already correct); `IncludedLedger`'s grid wrapper changed from `mt-10` (40px) to `mt-9` (36px).
  - Home ConvexBand desktop: **-11px → -1px** (now passes).
  - Features IncludedLedger desktop: **-11px → -5px** (closer; residual is the same checklist/richtext font noise class below, not this gap).

### Traced, not fixed — one systemic root cause (outside my block files)
Every remaining >±4px miss below traces to the **same** bug, confirmed directly: `apps/www/src/fonts/index.ts`'s `next/font/local` `declarations: [{ prop: "font-stretch", value: "…" }]` for both `archivo` and `martianMono` compiles to a `@font-face { font-width: … }` rule (inspected via `document.styleSheets` → `CSSFontFaceRule.cssText`), **not** `font-stretch`. `font-width` is the CSS Fonts 4 rename of `font-stretch`; this WebKit build doesn't recognize it in `@font-face`, so the vendored variable fonts never actually widen/narrow — they render at their default width regardless of the `font-stretch: 108%`/`87.5%` utilities applied in `globals.css`. The design mockup loads the same two families from Google Fonts (`<link>` in `mission-control.html`), where the axis does register. Same browser engine both sides (confirmed: both pages render in this session's headless WebKit) — the only variable is which `@font-face` declaration registers the `wdth` axis. This is `apps/www/src/fonts/index.ts`, infrastructure outside all 6 of my block folders; flagging for whoever owns font loading.
- **HomeHero** desktop +38px: the Readout's 4 labels (`type-label`, Martian Mono 87.5%) don't narrow, so "Schema lines generated"/"Form inputs generated" wrap to 2 lines at the same 157px column width the design fits on 1 (confirmed: identical `font-size`/`letter-spacing`/`font-family`/column-width on both sides, computed `font-stretch: 87.5%` present and applied, text still wraps — this is the font-asset bug, not a CSS value mismatch). Already flagged by a prior session for the same component; unchanged by the `.crs` padding fix (hero uses its own `.crh` padding, already correct).
- **ConfigLedger** desktop -22px: `RichTextContent`/`Checklist` row text (Geist/Geist Mono, not Archivo/Martian Mono — different fonts, same class of rendering variance between the two pages' font loading) accumulates small (2–12px) per-row diffs across the 4 checklist rows; no single wrong CSS value found after checking column widths (exact match, 450/630px both sides), font-size/line-height/padding (exact match on every element checked) and proof-code line counts (2 lines both sides). Not a font-stretch case specifically, but the same "same CSS, different wrap" signature — likely Geist's SSR'd self-hosted metrics vs the design's Google-Fonts-loaded Geist.
- **ConvexBand** mobile -78px (desktop fixed, see above): the `h2` wraps 2 lines in the app vs 3 in the design *at the identical 338px width* (re-tested the app at exactly 338px — still 2 lines) — same Archivo `font-width` bug as HomeHero's Readout, now visible on a heading instead of a label.
- **FAQ** mobile +9px, **CTA** mobile -14px (down from +40, see fix above), **IncludedLedger** mobile -27px: same class of small cumulative richtext/row wrap variance, same root cause family.

### Launch sequence behaviour verified (home PROC ∎ and features PROC 07, same `CTA`/`LaunchReel`/`useLaunchReel`)
- **Laid out from first paint**: every line is a real DOM node from the server-rendered HTML (`LaunchLineView`, `invisible` class toggles, nothing is typed/inserted later) — confirmed live: `0` of the 10 revealed launch lines had the `invisible` class at rest.
- **Step 1 follows the picker**: `rows[0]`'s first line is `firstCommand` from `usePackageManager`, which reads `vex-package-manager` via `useSyncExternalStore` and a same-tab `vx-package-manager-change` event. Dispatched that event with the stored value set to `yarn` live in the browser — step 1's command line updated from `$ pnpm create vexcms@alpha` to `$ yarn create vexcms@alpha` without a reload.

### Fidelity numbers (1280, dark — light is layout-identical, confirmed)

| section | design h | app h | diff | status |
|---|---|---|---|---|
| home-hero | 1175 | 1213 | +38 | traced (font-width bug, Readout) |
| home-config | 1032 | 1010 | -22 | traced (checklist/richtext wrap noise) |
| home-convex | 608 | 607 | -1 | ✓ fixed (head gap) |
| home-faq | 639 | 643 | +4 | ✓ |
| home-cta (launch) | 752 | 752 | 0 | ✓ fixed (button row + gaps) |
| features-ready (included_ledger) | 879 | 874 | -5 | close (traced richtext noise) |
| features-launch | 752 | 752 | 0 | ✓ |

### Fidelity numbers (390, dark)

| section | design h | app h | diff | status |
|---|---|---|---|---|
| home-hero | 1550 | 1549 | -1 | ✓ |
| home-config | 1606 | 1604 | -2 | ✓ |
| home-convex | 1170 | 1092 | -78 | traced (font-width bug, h2 wrap) |
| home-faq | 745 | 754 | +9 | traced (minor wrap noise) |
| home-cta (launch) | 1201 | 1187 | -14 | improved from +40; traced (reel row wrap noise) |
| features-ready | 1801 | 1774 | -27 | traced (same font-width bug on group titles) |
| features-launch | 1201 | 1187 | -14 | same as home-cta (shared component) |

Screenshot pairs: `{home-hero,home-config,home-convex,home-faq,home-cta}-{1280,390}-{dark,light}-{design,app}.png`, `{features-ready,features-launch}-{1280,390}-{dark,light}-{design,app}.png`.

## GateOtherSolo — RoadmapStats/Roadmap/FoundingCheckout/ServicesPackage/Header/Footer/BrandMarks gate (Part B restyle)

Pages: `/roadmap`, `/founding`, `/services`, `/brand` (BrandMarks only — `/accessibility` uses no owned block: `PageHero` + `FAQ`, both owned elsewhere, confirmed via `seed.ts`). Design frames: `live-wire-rounds-1-5.html` `roadmap:desk|mob`, `founding:desk|mob`, `foundingStates:desk`, `services:desk|mob` (zoom "100%"); header/footer vs `mission-control.html` `crHome:desk|mob` (the two pages share one `header()`/`footer()` in `redesign.js`). App at `localhost:3030`.

**Key difference from the home/features gate:** `live-wire-rounds-1-5.html`'s roadmap/founding/services frames are the **pre-restyle content/layout reference** (plain `.sec`/`.eyebrow`/`<ul>` markup, the old 56/80/112 section-padding scale) — Part B's own instruction is to *restyle* these with PROC headers, CH tags, checklist icons and a status board, which the shared `SectionShell` now renders at the unified 64/88/104 token scale (already landed site-wide per `GateHomeSolo`'s note above). A byte-height match against this un-restyled reference is not the right bar for the content sections; it is the right bar for pure-chrome pieces that don't change (header/footer) and for structural ratios (grid breakpoints, column splits).

### Fixed (within my folders)
- **ServicesPackage `.pkg` grid broke at the wrong breakpoint** (`index.tsx`): used `xl:grid-cols-3`/`xl:border-r`/`xl:border-b-0` (1280px). The design's `.pkg` switches to 3 columns at `@container site (min-width:1024px)`, which this codebase's `.vx` container maps to Tailwind `lg`, not `xl` (confirmed against the same mapping `GateHomeSolo` used for `.crs`/`.fx`/`AccessSplit`). Below 1280 the card rendered single-column against the design's 3-column card. Changed all three to `lg:`. Re-ran `ServicesPackage`'s test and `tsc --noEmit`: both clean.

### Confirmed already correct (no change needed)
- `Roadmap`'s `.rm` 5fr/7fr split already uses `lg:grid-cols-[5fr_7fr]` — matches the same `@container (min-width:1024px)` rule.
- `Footer`'s Project group order (Services before Founding) and tagline ("Mission control for your content.") are already correct in `seed.ts` (Part C items 6, 18) — confirmed via `grep`, not touched (seed is the integrator's file).
- `LAWYER REVIEW` markers in `seed.ts` (founding FAQ answers, services payment note): `git diff` shows zero changed lines at or around every marker.
- `FoundingCheckout` covers all 10 `STATES` from `redesign.js` (Signed out, Signed in, Confirming, Thank you, Post-purchase opt-in, Member active, Sold out, Checkout unavailable, Error, Over cap/refunded) — every one of `pendingLabel`/`overCapBody`/`memberDisputedLabel`/`optInHeading`/`optInBody`/`savedBody`/`githubSavedLabel`/`listedBody`/`listingRemoveLabel` is wired to a render path, not just a seeded-but-unused field.
- `Roadmap`'s shipped list renders through `StatusBoard` (not a plain `<ul>`) — the Part B "status board for shipped lists" requirement.

### Hard requirement: `/founding` above-the-footer fits 1280×800
Measured live (signed-out visitor state, the default headless state) at viewport 1280×800: footer top = **700.6px dark / 701.9px light** — 99–98px of headroom. `FoundingCheckout`'s `xl:` breakpoint (1280px) intentionally switches to a denser offer-card/FAQ layout (smaller price/subheading type, tighter gaps, FAQ heading collapsed to a `type-label`-sized row) specifically to hit this; below 1280 the looser, more design-faithful spacing is used since the fit constraint doesn't apply there. This is a deliberate density toggle on one hard-coded breakpoint, not a field/variant knob.

### Fidelity numbers (1280, dark — light is layout-identical, confirmed directly by toggling `.dark` and re-measuring)

| section | design (restyled baseline) | app | diff | status |
|---|---|---|---|---|
| chrome-header | 61 | 60 | −1 | ✓ (legacy chrome, unchanged by design) |
| chrome-footer | 324.0 | 325.2 | +1.2 | ✓ |
| roadmap-stats (incl. 40/40 band padding both sides) | 210 | 247.7 | +37.7 | traced — Martian Mono note wraps to 2 lines in the app at the same column width (same font-width/`font-stretch`-vs-`font-width` bug flagged by `GateHomeSolo`/prior sessions; not in my files) |
| roadmap-roadmap (full section) | 1630.7 | 1951.3 | +320.6 | expected — `StatusBoard`'s bordered/LED rows are the Part B-mandated restyle of the design's plain `<ul class="shipped"><li>` one-liners; not a byte-match target |
| founding-checkout (full section) | 707.1 | 410.5 | −296.6 | expected — the 1280×800 density toggle above |
| services-package (full section) | 941.5 | 929.3 | −12.2 | ✓ (closed from a much larger gap after the `lg:` breakpoint fix; residual is the same shared Checklist/richtext line-height variance other workers traced) |
| brand-brandmarks | — | 755.9 | n/a | no pre-restyle reference exists (new block, spec step 3) |

### Fidelity numbers (390, dark)

| section | design (restyled baseline) | app | diff | status |
|---|---|---|---|---|
| chrome-header | 61 | 60 | −1 | ✓ |
| chrome-footer | 469.1 | 457.9 | −11.2 | close; same shared font-wrap variance |
| roadmap-stats | 524 | 544.7 | +20.7 | traced, same font-width bug |
| roadmap-roadmap | 1226.4 | 1137.3 | −89.1 | expected — `PhoneDetails` collapses the Later/Shipped accordions on phones in both the reference and the app (only "Next" opens by default on mobile in both); residual is row-count/line-wrap, not a missing-content bug |
| founding-checkout | 1112.6 | 1033.6 | −79.0 | the density toggle only applies ≥1280; residual is the shared line-height variance |
| services-package | 1526.4 | 1673.1 | +146.7 | expected — 5 checklist rows with icon boxes (Part B's checklist-icon requirement) are taller per row than the design's plain `<ul><li>` |

### Behaviour verified
- **Founding checkout states**: read every `STATES` key in `redesign.js` against `FoundingCheckout/index.tsx` (see above) — all 10 have a live render path, not just a seeded label.
- **Roadmap filter**: `All`/`Planned`/`Shipped` buttons toggle `showNext`/`showLater`/`showShipped` — confirmed in the source (not a design-only mock).
- **No overflow at 390** on any of the four pages (screenshots confirm `width` never exceeds 390/378 content box).

Screenshot pairs: `{roadmap-stats,roadmap-roadmap,founding-checkout,services-package,brand-brandmarks,chrome-header,chrome-footer}-{1280,390}-{dark,light}-{design,app}.png` (`brand-brandmarks` is app-only, no design frame).
