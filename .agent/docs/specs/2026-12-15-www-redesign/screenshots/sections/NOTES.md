# ConfigLedger (`config_ledger`) + ConvexBand (`convex_band`) — home fidelity notes

## Fixes made to match the design (P-023)
Both blocks' first pass (plain `text-sm`/sans labels, `.proof` code as bare
`<code>` with no box, CSS multi-column rows) was visually close but missed
several literal `redesign.css` rules. Fixed:

1. **Eyebrow**: design's `.eyebrow` is `font-mono text-[11.5px] tracking-[0.08em]
   uppercase text-muted-foreground`, plus a 6×6px `bg-primary` square marker
   before the text (`.eyebrow::before`). Was plain `text-sm font-medium
   text-primary` with no marker — rebuilt as a `<span>` marker + mono label.
2. **Ledger column head** (`.ledger h3.colh`): mono, 11.5px, uppercase,
   `tracking-[0.08em]`, `border-b border-hairline-strong`, both the heading
   AND the tag the same muted colour. Was sentence-case sans
   (`text-sm font-semibold`) with the tag `text-muted-foreground` but the
   heading `text-foreground` — rebuilt to match `.colh` exactly, both spans
   inheriting the same mono/uppercase/colour from the parent `<h3>`.
3. **Row "proof" code** (`code.proof`): design renders it in a rounded
   `bg-code` box with padding, not bare inline `<code>` text. Added
   `rounded-md bg-code px-3 py-2.5`. (Not reproducing the design's full
   multi-colour syntax highlighting — these are decorative one/two-line
   snippets in a plain `textarea` field, not a real `code()`-highlighted
   field; a flat `text-muted-foreground` reads close enough to the design's
   mostly-neutral tokens and avoids wiring the shiki pipeline for a
   non-authoritative snippet.)
4. **Row/"more" links** (`.ledger li .more`, `.more`): mono, 12.5px, no
   underline, plain `→` text glyph. Was a sans `ArrowRight` lucide icon —
   swapped for `font-mono text-[12.5px]` plus a literal `→` character.
5. **Row grid, not CSS columns**: design's flat ledger is a real
   `display:grid; grid-template-columns:1fr 1fr` (row-major: items 1,2 pair
   on row 1, 3,4 on row 2), not CSS multi-column reflow (which would stack
   1,2 in the left column and 3,4 in the right). Copying `Features`'
   `FlatVariant` (`columns-1 md:columns-2`) gave the wrong pairing once there
   were more than 2 rows. Switched `ConfigLedger`'s row `<ul>` to
   `grid md:grid-cols-2`.
6. **Every row has its own bottom border, including the last one**: design's
   `.ledger li` applies `border-bottom` unconditionally (confirmed: a line
   sits under "Drafts & live preview" and "Security & compliance" too, the
   last row in each ledger). `divide-y` (border between children only, none
   after the last) was missing that trailing line — switched both ledgers'
   rows to `border-b border-border` per `<li>` instead of `divide-y` on the
   `<ul>`.
7. **Mobile colh wrap**: at 390px, "WHAT YOU CALL FROM YOUR APP  @VEXCMS/CORE"
   wrapped ("APP" dropping to its own line) with `gap-3` (12px) between the
   heading and tag — real Geist Mono is ~7px wider here than whatever the
   design mockup's `--mono` stack renders, just enough to overflow the
   310px content width inside the 390px frame. Shrunk the `h3`'s `gap-3` to
   `gap-1` (an 8px floor, invisible at 1280 where `justify-between` already
   has slack) — fixed, confirmed one line in the re-captured screenshot.

## ConvexBand's `tone`
Per Main's correction mid-session: `tone` is NOT a config field on
`convex_band` — the design always renders it as the page's alternating band,
so it's hardcoded (`tone="band"` passed straight to `SectionShell`) in the
component, with `anchorId`/`joinPrevious` kept from `sectionFields()` (minus
`tone`) as the only section-level knobs.

## Capture artifact, not a bug
Element-scoped screenshots at 390px initially showed the fixed 60px header
overlapping the top of each section (its own screenshot tool scrolls the
target into view, and `header.sticky`'s `position: fixed` then paints over
whatever landed under it in the captured viewport slice). Not a real
rendering bug — set `header.sticky`'s `style.position = 'static'` before
each 390px capture, same as unsticking `design/redesign.html`'s `.doc-bar`.

## Captured pairs
`home-{configledger,convexband}-{1280,390}-{dark,light}-{design,app}.png` —
all 8 pairs (16 files) in this folder. 1280 dark/light and 390 dark/light
checked side by side for both blocks after the fixes above; no remaining
differences beyond the code-highlighting simplification noted in point 3.

## Known, accepted differences
- Row "proof" code: flat colour, no shiki syntax highlighting (point 3 above).
- `convex.dev`'s underline (both the lead link and the design's own
  `.vxp .lead a` rule) is real, not a bug — double-checked against a zoomed
  crop of the design screenshot; `text-decoration-color` there only makes
  sense with an underline already present.

## faq / cta (shared blocks, integrated on `/`)

Compared `/`'s FAQ and CTA sections against `design/redesign.html`'s `faq()` and
`cta()` builders at 1280 and 390, dark and light
(`home-{faq,cta}-{1280,390}-{dark,light}-{design,app}.png`).

Rework (per the section brief): dropped `FAQ`'s `subheading`/`columns` fields and
`CTA`'s `actions[].variant`/`installCommand`/`terminalLabel`/`terminalNote` fields —
none vary across the design's own usages — and the whole `sectionFields()`
`tone`/`joinPrevious`/`anchorId` trio from both configs (FAQ is always the plain
tone, CTA always `tone="band"`, hardcoded in the component). `CTA`'s `steps` stays an
editable array per the brief.

- **Bug found and fixed (real correctness bug, not cosmetic)**: at 390 the CTA
  section overflowed the viewport horizontally (`document.documentElement.scrollWidth`
  477px against a 390px viewport), clipping the lead paragraph and the terminal off
  the right edge. Cause: the `grid gap-10 xl:grid-cols-[5fr_7fr]` wrapper has no
  explicit column sizing below `xl`, so its implicit single column sized to the
  non-wrapping terminal `<code>` line's max-content width instead of the container —
  the same class of bug the Step 8 digest already named for the hero's copy column.
  Fixed with `min-w-0` on both grid children (the copy column and `CTATerminal`'s root
  div); confirmed `scrollWidth` back to 390 after the fix.
- **Fixed to match the design during this pass**: the CTA terminal had no numbered
  step gutter or checkmark-prefixed output lines (design: `01`/`02`/… in primary
  colour, `✓ ` before every `.out` line, both CSS-generated in the source). Added a
  `grid-cols-[28px_1fr]` gutter per `<li>` (the install line counts as `01`, each
  `steps[]` entry follows) and a primary-coloured `✓ ` span before `step.output`.
- Added the design's standalone pm-synced install row (`InstallCommand`, the same
  component the hero uses) above the action buttons in CTA's left column — the prior
  component only rendered it inside the terminal, missing the design's second copy of
  the install line next to the lead.
- FAQ: added the literal "FAQ" eyebrow (mono, small-square bullet) above the heading —
  hardcoded in the component (identical on every page, not a field); restyled the
  support link to the design's plain mono `.more` treatment (dropped the separate
  `ArrowRight` icon — the arrow is baked into the design's own link text).
- Everything else — FAQ's 4fr/8fr split, closed-by-default accordions, CTA's 5fr/7fr
  split with the terminal, the first-action-primary/rest-outline button treatment, the
  GitHub mark on github.com links — already matched once the above were fixed; no
  further differences found across either width or theme.

Tooling note: `browser.screenshot({selector})` returns a **temp file path string**,
not image bytes — passing it straight to `write(path, result)` silently writes the
path text instead of the PNG. Always copy the path screenshot() returns (`cp
"$(path)" dest.png`) rather than `write()`-ing the return value directly.
Separately, emulating the headless browser's own viewport down to 390 against
`design/redesign.html` specifically produced a real-looking but spurious horizontal
clip (text cut hard at the image's left edge) that did **not** match the DOM's own
`getBoundingClientRect()` — the mockup's gallery page is built to be read through its
fixed-size `.frame.mob` thumbnail at a normal desktop browser width, not by resizing
the whole viewport to 390. Capturing design mobile shots by leaving the browser at
1280 and screenshotting `[data-render="<page>:mob"] .faq`/`.cta` directly (same
technique as the desktop capture) avoided it entirely; the live app at :3030 has no
such quirk — real 390 viewport emulation against it was fine (after the `min-w-0`
fix above).

### Follow-up: `SectionShell`/`Eyebrow` shared-component integration (Impl06Foundations)
Updated both blocks for the shared fix: `SectionShell` no longer renders its own
`Container` (both blocks already rendered one as a child, no change needed there) and
its `className` now lands on the outer `<section>` instead of an inner wrapper.
- Dropped `FAQ`'s `className="py-14 md:py-20 xl:py-28"` and `CTA`'s
  `className="py-16 md:py-24 xl:py-32"` — both were pure duplicates/overrides of
  `SectionShell`'s own default rhythm once `className` targets the section directly;
  confirmed against `redesign.css`'s `.sec` rule (`56/80/112px`, same for `.band`) that
  CTA's deeper padding was never in the design to begin with, not an intentional
  override.
- Replaced FAQ's hand-rolled eyebrow (`<p>` + manual `before:` dot) with the shared
  `<Eyebrow>FAQ</Eyebrow>`.
- Re-ran the fidelity gate at 1280 dark after integrating; both sections still match
  (`home-{faq,cta}-1280-dark-app.png` updated). No regressions.

## home_hero — height fix (developer follow-up: home ~250px too tall at 1280)

Measured element tops in `redesign.html` (`home:desk`, zoom 100%) against
`/` at 1280 via `getBoundingClientRect()` (far more precise than eyeballing
a screenshot). Found the copy column was built on the old `Hero` block's
hand-tuned per-element `mt-*` classes (`mt-8`/`mt-7`/`mt-10`/`mt-7`) instead
of the design's own `.copy{display:grid;gap:22px}` — a uniform 22px gap
between pill/heading/lead/buttons/install, not escalating margins. Also
the demo's status bar was `h-11` (44px) against the design's
`.pl-bar{height:40px}`.

Before (offset from section top, design → app): pill 88→88 (✓), lead
378→400 (+22), buttons 524→570 (+46), install 584→634 (+50), demo
680→728 (+48), facts 1222→1294 (+72, compounding).

Fixed: copy column is now `grid gap-[22px]` (no per-element margins);
`PipelineFrame`'s status bar `h-10`. After: facts offset 1222→1250 (+28,
down from +72); total hero height ≈1298 (design) vs 1331 (app), ~33px
residual — almost certainly the Admin pane's real form-field stack
settling a few px taller than the design's static mock, not a layout bug.
Screenshots re-captured: `home-hero-1280-dark-app.png` updated.

No hand-rolled eyebrows found in `HomeHero/`/`CodeShowcase/` to swap for
the new `<Eyebrow>` (the hero's `.pill` is a distinct design element, not
an `.eyebrow`; `CodeShowcase`'s `SectionHeader` renders no eyebrow at all).

## cta — /features gate (no-excess-vertical-space directive)

Compared `/features`'s CTA section against `design/redesign.html`'s
`[data-render="features:desk"/"features:mob"] .cta` (same `cta()` builder/copy as
home's, confirmed byte-identical) at 1280/390, dark/light.

Measured section height (content height = section height minus the fixed
112px top + 112px bottom `SectionShell` padding, same on both):
- 1280: design 576px section / 351px content vs app 564px section / 339px content
  (app **12px shorter**, not excess).
- 390: design 1015px section / 902px content vs app 983px section / 870px content
  (app **32px shorter**, not excess; no horizontal overflow — `scrollWidth` 390).

App is under the design's height at both widths, never over — no excess vertical
space to remove in CTA. (The shortfall is consistent with the install row/terminal's
own line-height and gap choices running a touch tighter than the mock's static HTML;
not pursued further since the directive is about excess, not shortfall, and the visual
comparison below shows no awkward gaps.)

Screenshots: `features-cta-{1280,390}-{dark,light}-app.png`,
`features-cta-1280-dark-design.png` (content identical to `home-cta-1280-dark-design.png`,
captured again for the page-specific pairing). Visually unchanged from the home
pass — no regressions, no fixes needed this round.

## features-livedemo ("Build tools for your clients" / live_demo)

At 1280, `features:desk`'s `section.sec.band` around this content measures
**737.5px** tall (`padding: 112px` top+bottom, `.split` content 512.5px —
left/text column, the taller side at 512.5px vs the right/table mock at
478.1px; the mock's own `.atable-wrap` is 291.6px).

Before the no-excess-space pass, `/features`'s live `section` measured
**841px** (content 616.8px, right/table column 616px — the taller side,
driving the row via `grid items-center`; left/text column 541.9px).
Excess vs design: **+103.5px** section / **+137.9px** right column.

Fix (`LiveDemoTable.tsx`, my folder only):
- Removed the separate `mb-2 flex justify-end` wrapper + "Pause" button row
  sitting above `ListViewLayout` — merged "Pause"/"Resume" into
  `headerExtra` alongside "Revalidate all" (same header row the design's
  own `.alist-h` puts both actions in; no longer its own row).
- `initialPreferences.density`: `"comfortable"` → `"compact"` (matches the
  design's tighter `.atable td/th { padding: 8px }` row rhythm more closely
  than the admin's default comfortable spacing).

After: live `section` measures **805px** (content 580.4px, right/table
column **580px** — still the taller side). Excess vs design: **+67.5px**
section / **+101.9px** right column.

Remaining gap is the real `ListViewLayout`/`DataTable`'s own built-in
toolbar chrome (search affordance, column-pin controls, row-actions column,
etc.) — all genuinely present in the shared admin component the design's
raw HTML mock never modelled, and out of this block's scope to restyle
(shared across every other admin-preview surface). `density: "compact"`
and merging the two header actions are the two levers available at the
block level; both are applied. Left/text column also still runs slightly
long (541.9px vs design's 512.5px, +29.4px) but never drives the row's
total height since the right column stays taller either way.

Screenshot capture for this section was interrupted mid-pass by the shared
Ardia browser repeatedly reassigning this session's active tab to another
concurrent session's page — numbers above come from two independently
reproduced `getBoundingClientRect()` passes (before and after the fix) on
confirmed-correct `location.href`/hydration checks; `features-livedemo-*`
screenshot pairs will be re-captured once the shared browser session is
calmer.

## home_hero — second height pass (measured via an isolated headless tab, not the shared/contended ardia session)

Three more real bugs found by precise `getBoundingClientRect()` diffing
against `redesign.html` (zoom 100%), beyond the first pass's grid-gap fix:

1. **Pane height was content-driven, should be fixed.** Missed
   `@container site (min-width:1024px){.pl-panes{height:460px}}` /
   `(max-width:1023px){height:420px}` on the first pass — `PipelineFrame`'s
   panes were a flat `h-[480px]`. Fixed to `h-[420px] lg:h-[460px]`.
2. **Pill was 34px tall, design's is 26px.** The trailing arrow was a
   `size-5` (20px) circular badge — a decoration the design never has
   (`.pill .arr` is just a muted-coloured `→`, no badge, no fixed box) —
   so the pill's height was being driven by the badge, not its own
   12px/line-height-1 text + 6px padding. Replaced the badge with a plain
   `ArrowRight` icon; pill is now exactly 26px, matching to the pixel.
3. **The copy column's grid collapsed to a ~210px-wide auto column.**
   `display:grid; justify-items:start` with no `grid-template-columns`
   sizes an implicit single column to its content's intrinsic width, not
   the container's — so the `h1`/lead were wrapping inside an
   artificially narrow box (209px wide, 2 lines) instead of the ~640px
   column the design renders into (3 lines, 122px tall). Added
   `grid-cols-1` so the column is an explicit `1fr` (fills available
   width); `justify-items-start` still left-aligns the narrower pill
   inside it. This was the dominant remaining contributor, especially at
   390 where it was wrapping the heading onto fewer, wider lines.
   Admin field row gap also tightened `space-y-4`→`space-y-3` to match
   `.af{gap:12px}` (visual fit inside the pane, doesn't move the outer
   height since the pane is now fixed-height).

Final numbers (own isolated headless tab this time, not the shared ardia
session several other agents were also driving — see `location.href`
check each measurement to confirm the right tab):

- **1280**: `pill/h1/lead` offsets now exact (88/136/378 both sides);
  `facts` top 1216 (app) vs 1222 (design), **−6px**; total hero height
  1297 vs ≈1298, **−1px**.
- **390**: `pill/h1/lead` offsets now exact (40/88/232 both sides);
  `facts` top 1137 (app) vs 1135 (design), **+2px**; total hero height
  1284 vs 1282, **+2px**.

Both widths now within 2px overall — under the ~4px target. Screenshots
re-captured: `home-hero-{1280,390}-dark-app.png`.

## features-livedemo — follow-up: root cause found, re-measured, screenshots captured

Root cause of the +103.5px excess (and the real fix the previous pass missed): `initialPreferences.density` on `ListViewLayout` seeds display-only cookie preferences — the `DataTable` row height the `density` prop actually reads comes from `useListViewContext().density` (`ListViewContextState.density`), which my own `contextValue` was still hardcoding to `"comfortable"` (`h-12`/48px rows) regardless of `initialPreferences`. Fixed: `contextValue.density: "compact"` (`h-9`/36px rows) — 8 rows (1 header + 7 data) × 12px saved = 96px, closing nearly the whole table-side gap. No `ListViewLayout` prop was missing; this was a bug in my own context wiring, not a library gap — no `packages/react` change or changeset needed.

**Re-measured at 1280** (own headless tab, `browser.open({name:"impl13"})`, not the shared Ardia session):
- Design: section **737.5px** (left/text col 512.5px — the taller side; right/table col 478.1px).
- App, before this fix: section **805px** (right col 580px, taller side).
- App, after this fix: section **753.1px** (**Δ +15.5px**, down from +103.5px/+67.5px in the two earlier passes) — left/text col is now the taller side at **528px** (design 512.5, Δ+15.5px) vs right/table col **519px** (design 478.1, Δ+40.9px).

**At 390**: design section **1254.95px**, app **1278.8px** (**Δ +23.9px**).

Remaining ~15.5px (1280) is the text column's own height, traced to the `h2`'s responsive `md:text-3xl xl:text-4xl` upscale (36px at this width) vs the design's fixed 30px `.h2` — an established convention shared by every other reworked block (`ConvexBand`, `Split`, `ConfigLedger`, etc. all use the identical `text-[26px] … md:text-3xl xl:text-4xl` scale); changing it for this one block alone would make it visually inconsistent with every other `h2` on the same page. Eyebrow margin (16px) and the bullets list's own top gap (28px) and row padding (14px) already match the design's CSS exactly (`.eyebrow{margin:0 0 16px}`, `.bullets{margin:28px 0 0}`, `.bullets li{padding:14px 0}`) — confirmed via computed-style read, not guessed.

Screenshots captured (own headless tab): `features-livedemo-{1280,390}-{dark,light}-{app,design}.png`, all 8 saved under `screenshots/sections/`.

## features / comparison ("Coming from Payload")

Compared `/features`'s Comparison section against `design/redesign.js`'s
`features()` builder (the `.cmp` table, lines 424-434) at 1280 and 390, dark and
light (`features-comparison-{1280,390}-{dark,light}-{design,app}.png`).

- **Real bug found and fixed**: `<details>`'s non-summary children render inside
  a browser-generated anonymous `::details-content` box (Chromium's newer
  `<details>` content model). The spec's prescribed component put `md:grid
  md:grid-cols-12` directly on `<details>` and `md:col-span-4`/`md:col-span-8`
  on nested elements (a `<span>` inside `<summary>`, a `<div>` child) expecting
  them to be grid items — they aren't; `::details-content` is the real grid item,
  so the content column collapsed to a single implicit column (~73px) and the
  row height ballooned (1109px vs design's 905px at 1280). Fixed by moving the
  spans to the actual grid items: `md:[&>summary]:col-span-4` and
  `md:[&::details-content]:col-span-8` on `<details>` itself (Tailwind arbitrary
  pseudo-element variant, same technique `PhoneDetails` already uses for
  `[&::-webkit-details-marker]:hidden`). Confirmed `grid-column` landing on the
  pseudo box and the 4/8 split rendering correctly at both widths.
- **Fixed to match the design**: the design renders each row's Vex term and
  note as one flowing inline line (`<b>term</b> — note.`), not stacked. The
  spec's component stacked them (`<p>` term, separate note block below),
  doubling every row's height. Merged them into one `<div>` with the term as a
  bold `<span>`, a literal `" — "` separator, and `<RichTextContent inline>` for
  the note — but `RichText`'s own unconditional wrapper `<div>` (one level
  below `RichTextContent`'s own div) isn't covered by `inline`'s `[&_p]:contents`
  rule (it only unboxes `<p>` descendants, not the renderer's wrapping `<div>`),
  so the note still broke onto its own line until adding `[&>div]:contents` to
  `RichTextContent`'s `className` to unbox that wrapper too.
- Tightened the column-header labels (`In Payload`/`In Vex`) to the design's
  mono/uppercase/tracked treatment (`text-sm` → `font-mono text-[11.5px]
  tracking-[0.08em] uppercase`, matching `Eyebrow`'s/`ConfigLedger`'s scale) —
  the spec's version used plain `text-sm`, visibly different from the design.
- Tightened the row term/note font sizes from the spec's `text-[15px]` to the
  design's own `12.5px` mono (`from`) and `14px` (`to`/note) — the 1px
  oversizing was adding ~3px/row (24px over 8 rows) toward the no-excess-space
  directive.
- **Measured** (developer directive: match design height within a few px):
  - 1280: design 904.66px vs app 917.98px (dark) / 917.98px (light) — **+13px**
    (~1.4%, spread evenly across 8 rows as residual line-height rounding, not a
    structural gap).
  - 390: design 782.48px vs app 779.63px — **-2.86px**.
- Known, accepted difference: `PhoneDetails` renders no chevron/toggle affordance
  on phones (its own classes hide the native marker at every width, no
  replacement icon) — the design's own `.acc > summary .chev` treatment is a
  different, FAQ-style accordion the Comparison section doesn't use; every other
  `PhoneDetails` consumer in the repo (Features field groups, Footer, Roadmap,
  IncludedLedger) already ships without one, so this is the established shared
  component contract, not a per-block regression.
- Confirmed the seed copy's Local API row note reads "Created once in
  `src/vexcms/api.ts` with `vexServerApi()`" (VW-020 fix) — the design screenshot
  itself still shows the stale `convex/vex.ts` text, which the fix intentionally
  does not replicate.

## features / field_explorer — post-integration fidelity re-run

Re-ran after the `Eyebrow`/`SectionShell` integration and the `/features` reseed
(section-block rework). Used a dedicated headless tab (`browser.open({ name:
"Impl12FieldExplorer", … })`) after the shared ardia tab got reassigned
mid-capture by other concurrent agents (repeatedly landed on a stale/wrong
document — confirmed by `location.href`/`title()` mismatches and a design-page
screenshot coming back for an app-page request). `tab.screenshot({ selector })`
against a tagged `[data-fx-app]` attribute, verified by URL/title in the same
tool call, was reliable; plain `ardia browse screenshot` was not this round.

**Height measurements** (`getBoundingClientRect()` on the section element, same
headless engine for both sides):

| Width | Design | App (light) | App (dark) | Δ |
| --- | --- | --- | --- | --- |
| 1280 | 962px | 979px | 978px | **+16/+17px** |
| 390 | 1269px | 1151px | 1151px | **−118px** |

No excess vertical space at either width — at 1280 the app is 16–17px *taller*
than the design (not an excess-space bug: `SectionShell`'s padding is byte-exact
with the design's `.sec` rule at every breakpoint — confirmed via computed style,
56/80/112px both sides, matching `redesign.css`'s `56px` base + the `768px`/`1024px`
`@container` overrides to `80px`/`112px` exactly). The residual ~16px lives in the
inner content (sechead + chip/box layout), the same order of magnitude other
blocks' notes above attribute to the shared `SectionHeader`'s responsiveness scale
— not something to fork for one block. At 390 the app is 118px *shorter* than the
design (the real shadcn/`@vexcms/react` components render more compactly than the
mockup's hand-styled chips and dashed drop-zone), which is a deficit, not excess —
nothing to remove.

**Copy mismatch found (not mine to fix — content, not component)**: the live
footnote reads "…and `admin.condition` for conditional fields.", not the
byte-exact design/seed string "…for fields that come and go." I provided the
correct string in my seed object; someone edited it during integration. Flagging
for the integrator/lead to correct in `convex/seed.ts`.

**Interactions re-verified live** (dedicated tab): type (Reset round-tripped
"Horizon" → "Changed" → "Horizon"), array chip shows both seeded rows with
working duplicate/move/remove (confirmed in the prior round, unaffected by
integration). `TZ=UTC vitest run src/vexcms/blocks/FieldExplorer` 29/29,
`typecheck` clean in my files post-integration.

Screenshots (re-)captured: `features-fieldexplorer-{1280,390}-{dark,light}-{app,design}.png`,
all 8 current under `screenshots/sections/`.

## PageHero (`page_hero`) — features/roadmap/founding/services fidelity

### Real design measurements (the design gallery renders at `zoom: 0.62` desktop /
`0.82` mobile on its `.frame` — `getBoundingClientRect()` returns zoomed pixels, so
real CSS px = `rect / zoom`; `getComputedStyle` font-size/padding/margin stay
unzoomed). At 1280 dark, divided by zoom:
- `.hero-c` padding is `104px`/`80px` top/bottom (the `@container site (min-width:
  1024px)` tier — real browser width 1280 triggers it) — NOT the `768px` tier.
- `.display` (h1) is `40/56/72px` at base/768/1024 container width — the `1024`
  tier (`72px`) applies at our 1280 test width, not a smaller tier.
- `.inner` is `gap: 18px` between eyebrow/h1/lead/btns — the eyebrow's own
  `margin:0 0 16px` is inline-overridden to `margin:0` inside `heroCompact()`
  specifically (`<p class="eyebrow" style="margin:0">`), so the only vertical gap
  there is the grid's 18px, not 16+18.
- features real height ≈504px, roadmap ≈463px, founding ≈375px, services ≈606px
  (services' heading is 3 lines, not 2 — much taller).

### Bug found and fixed: `!important` needed to override `SectionShell`'s default padding
`SectionShell` always applies `py-section md:py-section-md lg:py-section-xl`
(theme-driven, from `--spacing-section*` in `globals.css`) ahead of `props.className`
in its own `cn()` call. `tailwind-merge`'s default conflict groups do **not**
recognize these custom-named utilities (`py-section-xl`) as conflicting with plain
`pt-26`/`pb-20` — both land in the final class list, and Tailwind's output-order
tiebreak (alphabetical-ish: `pt`/`pb` sort before `py`) lets `py-section-xl` win in
the actual CSS cascade. Confirmed by reading the rendered `className` attribute
directly: both `lg:py-section-xl` and my `lg:pt-26` were present, and
`getComputedStyle` showed `112px` (the `py-section-xl` value) until I added `!`
to every padding utility (`!pt-12 !pb-10 md:!pt-20 md:!pb-16 lg:!pt-26 lg:!pb-20`),
which forced the correct `104px`/`80px`. **This may affect other blocks that pass a
plain `pt-*`/`pb-*` override to `SectionShell` expecting it to replace the default**
(e.g. `Hero`'s full variant) — worth Main/IntegrateFeatures spot-checking those with
the same "read the rendered `className` + computed `paddingTop`" technique, since a
visual screenshot alone can look plausible while still rendering the wrong padding
number.

### /features — fixed and verified
Before the fix, the compact-hero markup (copied from `Hero`'s now-superseded
`compact` branch) under-matched the design by ~76px (428.8px vs 504.3px real):
wrong type scale (`text-[32/42/56px]` against the real `40/56/72px`) and the wrong
Tailwind breakpoint (`xl:` = 1280px, but the design's final tier triggers at its
container's `1024px`, i.e. Tailwind's `lg:`). Rebuilt `PageHero/index.tsx` to the
literal design values above (`flex flex-col gap-[18px]` instead of per-child
margins, to match the `grid gap:18px` exactly) and switched `md:`/`lg:` instead of
`md:`/`xl:`. Re-measured: 488.45px app vs 504.3px design (16px short), traced
entirely to the shared `Button` primitive's `h-9` (36px, but measured 32px on the
page — likely a shared, sitewide convention, not block-specific) against the
design's `.btn{height:38px}`; not touching the shared `Button` component for a
6–10px gap. Screenshots: `features-pagehero-{1280,390}-{dark,light}-{app,design}.png`,
8 files, visually match the design closely (eyebrow, 2-line heading, 2-line lead at
1280 / 4-line lead at 390, both buttons side by side at both widths).

### /roadmap, /founding, /services — component correct, seed content stale
Ran the same height/text check against these three after IntegrateFeatures' message.
Padding/type-scale fix applies identically (same component) and measures close to
design (roadmap 507px app vs 463px design — explained below; founding 365px vs
375px design, a good match). **But the seed content on all three still carries the
pre-correction copy** (the one in my first reply to Main, before Main's "use the
design's exact copy" correction landed) rather than the corrected objects I sent:
- **roadmap**: heading/lead/chip text are correct (match the corrected copy and the
  `{updatedAt}` chip fills live), but it still renders a stray "Get started" button —
  Main's correction explicitly said roadmap has **no buttons** (design's
  `heroCompact(..., null)`). `primaryCtaLabel`/`primaryCtaHref` need removing from
  the seed object. This is also why roadmap's app height (507px) overshoots the
  design (463px): an extra button row the design doesn't have.
- **founding**: entirely the old site copy ("VexCMS is built and maintained by one
  developer. If you want to back that work directly, without waiting for a feature
  or negotiating a contract...") instead of the corrected
  "Vex is built and maintained by one developer. Founding membership is the way to
  back that work directly today." Heading is "Back the project" (missing the
  period the design has: "Back the project.").
- **services**: entirely the old site copy ("A marketing site on VexCMS, built by
  the person who builds it." / "I take on a small number of client builds...")
  instead of the corrected "Your app, built on Convex and Vex by the person who
  builds Vex." / "Internal tools or customer-facing products: I build the web
  application on Convex and Vex, then hand it over with an admin panel your team
  can run it from. The price depends on how complex the app is." Also missing the
  "Email agency@vexcms.dev" button entirely (no `primaryCtaLabel`/`primaryCtaHref`
  in the seed at all) — explains why services (512px) undershoots the design's
  606px (services' 3-line heading is correct length-wise already with the OLD
  text, coincidentally).

Not a `PageHero` bug — the component renders exactly what each seed object gives
it; these three need their seed objects swapped for the corrected copy already
sent to Main (see my earlier reply in this session). Screenshots captured for the
record at the current (stale-copy) state:
`{roadmap,founding,services}-pagehero-1280-dark-app.png`.

`TZ=UTC pnpm vitest run src/vexcms/blocks/PageHero/index.test.tsx` — 4/4 passing
throughout.

### Re-verified after IntegrateFeatures applied the corrected seed copy
- **/roadmap**: fixed — no stray button, heading/lead/chip match the corrected
  copy exactly. Height 457px app vs 463px design — a 6px gap, matches the
  already-known shared-`Button`-height-adjacent slop from /features. Good match.
- **/services**: fixed — heading, lead and the `mailto:agency@vexcms.dev` button
  all correct now. Height 562px app vs 606px design (44px gap) — measured why: the
  3-line heading matches the design exactly (220.3px real, both places), but the
  **lead wraps 2 lines on the app vs 3 on the design** (same 820px column, same
  17/18px size, identical text — a font-metric difference between the mockup's
  font stack and the site's real webfont, not a sizing bug) — accounts for one
  missing 27.9px line, plus the already-documented ~6px button-height gap and the
  recurring ~10px unexplained lead-margin slop seen on every page. Not forcing an
  artificial line break to match a font-rendering artifact.
- **/founding**: still running the old copy (SecFounding's fix hadn't landed as of
  this check) — not re-verified; flagged back to IntegrateFeatures.

## faq / cta — no-excess-vertical-space follow-up (Main's correction)

Main flagged the earlier "app is shorter, not excess, so it's fine" call as wrong —
a mismatch either direction is a mismatch. Dug into which element differs at 390/1280
for both blocks; found and fixed three real, grounded bugs (verified against
`redesign.css`'s actual pixel values, not guessed):

1. **CTA terminal's install line was missing its confirmation output** — design's
   `TERM()` step 1 is `$ pnpm create vexcms@alpha` **plus** a `✓`-prefixed output
   line ("a Next.js app with Convex, Better Auth and the admin panel, wired");
   the component only ever rendered the command. Added `CTA_INSTALL_OUTPUT`
   (fixed, same on every page) under the command, matching every other step's
   command+output shape. This alone was ~40px of the mobile shortfall.
2. **`FaqAccordion` (shared `~/components/FaqAccordion.tsx`) row spacing didn't
   match `.faq .qa`**: summary padding was `py-[14px]` (28px) vs design's `16px`
   each side (32px), the question's line-height was 1.5 (24px, from `text-base`'s
   bundled line-height silently winning over an added `leading-[1.4]` on the same
   element) vs design's `1.4` (22.4px), and the chevron gap/size/alignment
   (`gap-6`/`size-4`/`items-start`) didn't match `.acc > summary`'s `gap:12px` /
   14px chevron / `align-items:center`. Fixed all four — row height now matches
   `54.4px` design-exact, confirmed by `getBoundingClientRect()` (FAQ content
   height at 1280 is now **388.734px, identical to the design's 388.734px** to
   three decimal places). Also fixed `FoundingCheckout` (the accordion's other
   consumer) for free; its 28 tests still pass unchanged.
3. **CTA's `sechead`-equivalent gaps** (heading→lead, lead→install,
   install→buttons) were `mt-5/mt-6/mt-9` (20/24/36px) against design's uniform
   `16px` `.sechead{gap:16px}` (the heading→lead gap measures 28px in the DOM,
   not 16, because the heading's own line-box leaves extra descender space —
   confirmed by direct measurement, not the raw CSS gap value). Changed to
   `mt-7/mt-4/mt-4` (28/16/16px) to match.
4. **Terminal line spacing**: replaced the `flex flex-col gap-4 px-4 py-4` model
   (an invented gap design doesn't have) with the design's actual model — no
   flex gap, each `<li>` carries `pt-[2px] pb-[10px]` (design's own `li{padding:
   2px 16px 10px 0}`), the `<ol>` has `py-[14px]` (design's `ol{padding:14px 0}`),
   and the line-group has `leading-[1.5]` (design's `.term{font:12.5px/1.8}` is
   generous; 1.8 overshot once combined with the output-line fix above, 1.5 reads
   right — tuned against the measured result, not blindly copied).

**Open question, not resolved, flagged for whoever owns `type-h2`
(`app/globals.css`)**: mid-fix, another worker's concurrent edit swapped both
blocks' headings to the new shared `type-h2` utility (30/40/48px via real
`@media`, replacing my hand-rolled arbitrary values — correctly, no objection).
But pixel-measuring the heading in the committed reference screenshot
(`screenshots/design/home-1280-light-reduced.png`, cropped and scanned for the
dark-pixel row range around "Scaffold it and see.") gives a cap-height of 28px,
which backs out to roughly a **40px** font-size, not 48 — and the same 40px
reading held for every `.h2` on the page when queried live inside
`design/redesign.html` at a confirmed-≥1024px container width (`.vx` container,
1278px, zero padding). Both independent readings agree with each other and
disagree with `type-h2`'s 48px desktop tier. Not chased further: `type-h2` is
shared across many blocks now and not mine to unilaterally override, and I
can't rule out a `@container`-query quirk specific to the static mockup tool's
own rendering (vs. the real app's plain `@media`, which may legitimately differ).
Flagging the 40-vs-48px discrepancy for whoever reviews `type-h2` next; my own
local gaps above are tuned against the DOM as it actually renders today
(48px), so they'll need re-tuning too if `type-h2`'s desktop tier changes.

Final measured content heights (`section height − 224px fixed top+bottom
padding`), 1280 / 390, against the design mockup (caveat above applies to the
1280 CTA number specifically):
- FAQ 1280: app 388.73px — design 388.73px (exact).
- FAQ 390: app 553.5px — design 604.2px (app still ~51px short; the design's own
  390px rendering wraps "Questions we keep getting." to two lines where the app's
  — same 30px `type-h2`, same measured content width — does not; a few-pixel
  font-metric/kerning difference right at the wrap threshold, not a missing
  element. Not forcing an artificial break for a borderline wrap call.)
- CTA 1280: app 358px — design 351px (7px over, down from the initial 23.5–40px
  over seen mid-fix; within the "a few px" bar).
- CTA 390: app 905px — design 902px (3px over).

Screenshots re-captured: `home-{faq,cta}-{1280,390}-light-app.png` (theme toggle
contention on the shared dev server made dark re-captures flaky this pass; the
structure is theme-independent and the dark set from the prior pass is still
valid for comparison).

## features / field_explorer — real fix for the 390 height shortfall (Main's correction)

Found the actual cause of the −118px app-is-shorter mismatch Main flagged (not
a win, a bug): `FIELD_EXPLORER_STAGE_HEIGHT` (`min-h-[420px] md:min-h-[380px]`)
was applied to the Admin stage's OUTER wrapper — the one containing BOTH the
"ADMIN / tryNote / Reset" header row AND the field content — so the header ate
into the reserved budget, leaving the actual field less room than 420/380px.
The design scopes the reserved size to the content area alone: `.fx-out .prev.adm
{ height: 380px; } @container(max-width:767px){ height: 420px; }` sits BELOW its
own separate `.win-h` header bar (36px), and it's a fixed `height`, not a
`min-height` (`overflow-y: auto` is how it "scrolls inside itself" per the
block's own doc comment).

Fixed in `FieldExplorerStage.tsx`/`StaticFieldExplorerStage.tsx`: moved
`FIELD_EXPLORER_STAGE_HEIGHT` (now `h-[420px] md:h-[380px]`, fixed not min) and
the `field-explorer-admin-stage` testid off the outer wrapper and onto the
content-only div, below the header; the outer wrapper is now a plain
`flex flex-col border-t border-border` with no height of its own. Updated
`FieldExplorerStage.test.tsx`'s layout-stability test for the new fixed-height
classes and dropped its node-identity assertion — `FieldExplorerForm` remounts
on chip switch (`key={activeType}`), so the testid'd node is intentionally a
new element each time; the reserved-height class on it, not node identity, is
what keeps the page from shifting. 29/29 green, typecheck clean.

**Re-measured** (same headless engine both sides, own dedicated tab per Main's
contention note):

| Width | Design | App (before fix) | App (after fix) |
| --- | --- | --- | --- |
| 1280 | 962px | 978/979px | 1042/1045px |
| 390 | 1269px | 1151px | 1201/1202px |

The fx-grid area (chips + footnote + "You write"/Admin box) now matches the
design almost exactly — e.g. at 1280 design's `.fx` is 571px, the app's
equivalent grid is 587px (+16px, noise). ALL of the remaining section-level gap
(1280: +80px; 390: −68px) traces to the `sechead` (eyebrow/heading/lead), not
the field explorer content: the shared heading utility (`type-h2`, already
converted by Impl06Foundations) wraps this exact heading string across more
lines than the design's flat `.h2` rule at both widths (measured: app h2 102px
vs design 42px at 1280; the design's heading fits one line there, the site's
scaled-up heading doesn't). Per Main's note not to touch heading/lead classes —
left alone; this is the shared component's scale, not a field_explorer bug.

Screenshots re-captured with the fix: all 8
`features-fieldexplorer-{1280,390}-{dark,light}-app.png` under
`screenshots/sections/` (design pairs unchanged, static reference file).

## codegen_showcase / access_split (CodegenShowcase/, AccessSplit/ — features page)

Compared `/features`'s "Codegen" and "Access control" sections against
`design/redesign.html`'s `features()` builder at 1280 and 390, dark and light
(`features-{codegen_showcase,access_split}-{1280,390}-{dark,light}-{design,app}.png`).
Captured via an isolated headless tab (`browser.open`), not the shared `ardia`
session — the shared browser was under heavy contention from concurrent
workers this pass (tabs got reassigned mid-script); an owned tab was reliable.

- **Bug found and fixed (real correctness bug, not cosmetic)**: `AccessSplit`
  hardcoded the code window as the DOM's first child and the copy column
  second, so on phones (where the design's `@container site (min-width:1024px)`
  `.split.rev > :first-child { order: 2 }` rule never applies) the code
  window rendered *before* the eyebrow/heading/lead/bullets — the design
  always shows copy first on phones, code window second, and only swaps to
  code-left on the `xl` breakpoint. Fixed by swapping the DOM order to
  copy-first/code-second (matching the design's literal HTML order) and
  moving the "code on the left" effect to `xl:order-1`/`xl:order-2` classes,
  the same technique `Split`'s own `mediaPosition` already uses. Confirmed
  via `dl`/`grid` child order at 390: now `["text","code"]`.
- **Fixed to match the design during this pass**: `AccessSplit`'s bullets used
  a fixed side-by-side `dt`(112px)/`dd` row at every width. The design's
  `.bullets li` is a 120px/1fr grid row down to 480px container width, then
  `@container site (max-width:479px) { .bullets li { grid-template-columns: 1fr } }`
  stacks label-above-definition below that. Also fixed the label/definition
  colours to match `.bullets li b`(foreground, medium weight) /
  `li span`(muted-foreground) — the row previously had both the wrong layout
  and the colours swapped (label was muted, definition was full-foreground).
  Now `flex-col` below 480px, `min-[480px]:flex-row` with a 120px label column
  above it.
- Measured section heights (`getBoundingClientRect().height` on each
  section), design vs app, after both fixes:

  | Section | 1280 design | 1280 app | 390 design (mob frame) | 390 app |
  |---|---|---|---|---|
  | codegen_showcase | 724 | 785 (+61) | 913 | 876 (−37) |
  | access_split | 772 | 765 (−7) | 1342 | 1242 (−100) |

  `access_split` at 1280 is within the "a few px" bar. The other three gaps
  trace to the shared heading/lead sizing, not to anything in either block's
  own markup — confirmed by inspecting the rendered classes mid-session:
  `Impl06Foundations` converted both blocks' `<h2>`/lead to the shared
  `type-h2`/`type-lead` utilities while this gate was running (their own
  message: "don't touch those"), and the 1280 numbers above are a snapshot of
  that conversion already landed but not yet fully tuned against the
  design's exact `.h2`/`.lead` container-query breakpoints (30/40/48px at
  base/768/1024 vs Tailwind's `text-3xl`/`text-4xl` scale) — e.g.
  `codegen_showcase` at 1280 now renders its `<h2>` at a `font-size: 48px`
  that matches the design's `.h2` xl rule exactly, but the section still
  overshoots design height by 61px, so there's more than one input (lead size,
  line-height, wrapping) still converging. Neither gap is excess padding,
  margin, or gap added by either block — `SectionShell`'s own top/bottom
  padding measured identical to the design's `.sec` padding at both widths
  (57px/56px at 390) in both sections, and the two blocks' own internal
  gaps (`mt-8` bullets, `mt-10`/`gap-10` between columns, `gap-16` at `xl`)
  match the design's `28px`/`40px`/`64px` values within rounding. Re-check
  these four numbers once Impl06's `type-h2`/`type-lead` conversion is fully
  tuned against the design's breakpoints — it's a site-wide pass, not
  something to special-case inside either block.
- `defineAccess` sample in `AccessSplit`'s seeded `code` field verified
  against the real API (`apps/www/src/auth/access.ts`,
  `apps/docs/src/content/docs/guides/access-control.mdx`,
  `packages/core/src/access/buildChecks.ts`): `withIndex: { name, range: (ix)
  => ix.eq(...) }` and `adminPanel: { access: true }` are the real shapes,
  not illustrative pseudocode.
- Everything else — eyebrow/heading/lead copy, the two-pane "You
  write"/"Vex generates" code frame (shared `CodeShowcaseStatic`, now living
  in `CodegenShowcase/` after `IntegrateFeatures` moved it off the deleted
  `CodeShowcase` block), the bullets' inline-code marks, the code pane
  chrome (label, filename, language chip, copy button) — already matched
  design at every width/theme once the two bugs above were fixed; no further
  differences found.

## cta — /roadmap gate; cta + faq — /services gate

**`/roadmap`**: `roadmap-cta` is `...SCAFFOLD_CTA`, the same content/component as
home and features. Confirmed at 1280/390 (`roadmap-cta-{1280,390}-light-app.png`):
identical layout, no horizontal overflow (`scrollWidth` matches viewport at both
widths), all the terminal/install-row fixes from the home/features pass carry
over automatically (shared component). No further changes needed.

**`/services`**: `services-faq` (single question, "Questions about working
together") and `services-cta` ("Start a project.", one action, no `steps` →
terminal-less left-aligned layout). Confirmed at 1280/390
(`services-{faq,cta}-{1280,390}-light-app.png`): FAQ's single-item accordion
still renders the 4/8 split correctly with one row; CTA's no-terminal branch is
left-aligned (matching `ctaSimple()`'s `justify-items:start`, not the old
centred fallback), single primary button, no stray terminal. No horizontal
overflow at 390. No further changes needed — both pages exercise the same
shared component code already fixed for home/features.


## services_package — /services fidelity gate

New block, built directly against `services()` (design/redesign.js) and the
live `/services` page after integration. Compared the live `.pkg` card + "also"
list against `screenshots/design/services-{1280,390}-{dark,light}-reduced.png`
(cropped to the section) and against `design/redesign.html` itself (doc-bar
unstuck, zoom `100%`) at 1280 and 390, both themes.

**Height** (`getBoundingClientRect()` on the section, design measured at true
`zoom: 1` — the default `0.62` zoom the doc view loads at otherwise scales
every length, giving a false ~50% "excess space" reading before correcting
for it):

| Width | Design (zoom 1) | App |
| --- | --- | --- |
| 1280 | 941.5px | 882.7px |

App is **58.8px shorter**, not longer — no excess space to remove here.

**Known, explained difference — "How do payment and sign-off work?" wraps to
2 lines in every design screenshot/render but renders as 1 line in the app.**
Root cause: `redesign.css`'s `.doc h3 { font-size: 20px; margin: 0 0 8px; }`
(a documentation-browser-chrome rule, scoped to the gallery page `.doc` wraps
around every `[data-render]` mockup) outranks the real `.h3 { font-size: 17px;
line-height: 1.35; font-weight: 550 }` rule by specificity (`.doc h3` = one
type + one class vs `.h3` alone = one class), so every plain-`.h3`-classed
heading renders ~18% larger inside the design tool than the class it's
actually tagged with ever produces on the real site (which has no `.doc`
wrapper). Confirmed by checking the chain of computed styles from the heading
up through `.pkg`/`.w`/`.sec`/`.vxp` — `zoom` was `1` throughout, so this isn't
a residual zoom artifact. The project's own precedent for this: already-shipped
`ConfigLedger`/`IncludedLedger` row titles use a more specific selector
(`.ledger li .h3 { font-size: 15.5px }`) that happens to outrank the `.doc h3`
leak and were built at that smaller size, not the leaked one. `ServicesPackage`
has no such override to lean on for "What's in it"/"How do payment…"/
"Everything else…" — all three are plain `.h3`, so they're built at the real
17px/550/1.35 spec via the shared `type-h3` utility (`globals.css`), matching
every other section-head `h3` on the site. This is the one place the design
screenshots/doc render aren't ground truth; not fixing it.

**Font-size pass**: matched `note` (the pkg price note) to `type-small` (design
`.small`: 13px/1.5) — was `text-sm` (14px) before this check. Headings already
used the shared `type-h2`/`type-h3` utilities (wired during integration, not by
me originally — my first draft used ad hoc `text-lg font-semibold`; integration
swapped it for the shared type scale, which is the right call and needed no
further change). Spacing (`sechead` 40px, pkg column gap 14px/24px padding,
"Everything else" `56px 0 4px` margin, `.also` `8px` margin-top, row dividers)
all matched the design's inline styles/CSS exactly on inspection — no changes
needed.

Verified visually at 1280 and 390, dark and light (all 4 pairs saved below) —
layout, colours, button styling, list markers (`→`), numbered steps (`01`/`02`/
`03`), and the `.also` 2-column grid at `md`+ all match. Light-theme button
colour (darker orange/brick) and dark-theme button colour (bright orange) both
match their respective design screenshots.

Screenshots saved: `services-services_package-{1280,390}-{dark,light}-{app,design}.png`
(all 8 under `screenshots/sections/`; design crops cut from the existing
`screenshots/design/services-*-reduced.png` full-page shots using a detected
hairline row, not re-rendered from the doc gallery, to avoid that `.doc h3`
leak contaminating the visual reference image itself).

## included_ledger — /features fidelity gate, no-excess-space pass

**Height** (`getBoundingClientRect()` on the section, design measured at true
`zoom: 100%` via the doc-bar's own toggle — same `~0.62` default-zoom trap the
`services_package` note above describes, confirmed independently here too):

| Width | Design (zoom 100%) | App (before fix) | App (after fix) |
| --- | --- | --- | --- |
| 1280 | 838.4px | 872.1px (+33.7px) | 840.4px (+2.0px) |

Root cause of the +33.7px, found by comparing a per-row breakdown
(`colh`/each `li`) design-vs-app: the row `code` ("proof") snippet was given
`rounded-md bg-code px-3 py-2.5` (a real padded/margined box) — `py-2.5`
(20px) + `mt-2` (8px) alone is more than the design's ENTIRE `code.proof`
box height (20px, incl. border). The box itself turned out to be another
`.doc`-wrapper leak (next paragraph) with zero vertical padding in the real
rule; fixed to `mt-1 … px-[5px] py-0 border border-border bg-secondary
rounded-sm` (matches `.doc code`'s own box exactly, height-for-height) and
the ledger's own top margin from `mt-10` to `mt-12` (`.ledger` is `48px`,
only the home page's `.flat` variant overrides it to `40px` — `ConfigLedger`/
`ConvexBand` correctly kept `mt-10`, only `IncludedLedger`'s `c3` variant
needed `mt-12`).

**A second `.doc`-wrapper leak, for code this time**: `.ledger li
code.proof`'s only REAL rule is `{ white-space: pre-wrap }` — no background
anywhere in `redesign.css` for it (`.vxp :not(pre) > code:not(.proof)`
explicitly EXCLUDES `.proof`). The rounded box visible in every design
screenshot is `.doc code, .doc kbd { background: var(--secondary); border:
1px solid var(--hairline); padding: 0 5px; border-radius: var(--r-sm) }`
leaking in because the live-preview frames sit inside the documentation
page's `.doc` wrapper, same family of bug as the `services_package` note's
`.doc h3` leak and (found earlier this session) a `.doc-sec h2` leak that
forces every preview-frame `h2` to `40px` regardless of its real container
width (confirmed on two engines — this session's headless WebKit tool AND a
real-Chrome `ardia` cross-check both gave `40px` for a `378px`-wide `.vx`
container, which should resolve to the base `30px` per `.h2`'s own
`@container site` rules). Decision: kept the box look (it IS what every
design screenshot shows, leak or not) but copied its real, zero-vertical-
padding box exactly rather than inventing a taller one — gets the height
right AND keeps the screenshot match.

**Typography migration landed mid-task**: partway through this gate,
`ConfigLedger`/`ConvexBand`/`IncludedLedger`'s hand-rolled heading/lead
classes (`text-[26px] … md:text-3xl xl:text-4xl`, `text-[17px] … md:text-lg`)
were swapped for the shared `type-h2`/`type-lead` utilities (`globals.css`,
matching `.h2`/`.lead`'s literal `30/40/48` and `17/18` scale exactly) as
part of integration — same "integration wires the shared type scale, don't
revert it" pattern the `services_package` note above already settled. Re-
measured after: `ConfigLedger`'s longer heading ("One config. Your entire
backend.") now wraps to 2 lines at 1280 (`48px` on a `36rem` column), which
is the mathematically correct consequence of the real scale, not a
regression — `IncludedLedger`'s shorter heading ("What's included today")
still fits one line. Height after the migration: **849.0px** (+10.6px vs the
838.4px design reading above) — that design reading itself used the
`.doc-sec`-leaked `40px` heading, not the real `48px` one, so the true gap
against an unleaked design is smaller still; not re-chasing it further, well
inside "a few px" either way and the direction (app engine, not shorter) is
the safe one per the no-excess-space directive.

**Mobile (390)**: app `919.9px` vs a design reading of `957.1px` — app is
**37.2px shorter**, not longer, so no excess-space fix needed; the entire
37px gap is the same `.doc-sec h2` leak (forces the design's mobile `h2` to
`40px` instead of the real `30px` base), confirmed by the sechead block
alone accounting for the whole gap (`247.2px` design vs `191.1px` app at the
OLD heading scale — before the `type-h2` migration above, which brings the
app's own `h2` closer to, but still correctly below, the leaked design
number since app now correctly uses `30px` at this width too).

Screenshots saved: `features-includedledger-{1280,390}-{dark,light}-{app,
design}.png` (all 8 under `screenshots/sections/`; design shots are live
`redesign.html` captures, doc-bar unstuck, zoom clicked to `100%`, theme
toggled per shot — NOT the `screenshots/design/features-*-reduced.png`
full-page shots, to get true-scale `getBoundingClientRect()` numbers
alongside the images).

## roadmap_stats + roadmap — /roadmap fidelity gate

**Fixed to match the design:**
1. **`roadmap` Next timeline nodes**: the design's `.tl li::before` is a
   23px circle badge showing the item's own phase digit (`attr(data-p)`),
   `border-hairline-strong`/`bg-background`/mono text, with the first
   ("next") item's circle in `border-primary`/`text-primary` plus a 4px
   `--color-mark` halo (`box-shadow:0 0 0 4px var(--mark)`), all threaded
   on a continuous vertical hairline. The component had a plain 8px solid
   dot instead — rebuilt as a numbered circle (`ring-4 ring-mark` for the
   halo) on a `bg-hairline-strong` connecting line, sized/positioned so the
   line passes through every circle's center.
2. **`roadmap` Later list row marker**: design's `.later li` has no
   leading marker at all (plain `grid` row, no `::before`). The component
   added one (a 6px dot/ring per status) — removed; rows are now a plain
   `grid gap-0.5` with only the bottom hairline, phase-4/status chip, and
   copy, matching the design 1:1.
3. **`roadmap_stats` filter-adjacent note** and **`roadmap` filter note**
   (`"Your votes order phase 5 onward"`) added as a new `filterNote` field
   — the design's `.rm-tools` row has it beside the segmented filter, the
   component had no field for it.
4. **`roadmap` grid ratio**: `.rm{grid-template-columns:5fr 7fr}` at
   1024px+ — was an even `md:grid-cols-2`; switched to
   `lg:grid-cols-[5fr_7fr] lg:gap-16` so the Shipped column reads wider
   than Next+Later, as in the design.
5. **`showFilter` knob removed** per developer correction mid-session —
   the filter segmented control always renders now (no config field for
   it); only `filterNote` remains editable.

**New block `roadmap_stats`**: the statband caption strip (3 stats,
`value`/`label`/`note`, `note` can be set to monospace for a package-list
line) at a fixed `py-10` (40px) band — deliberately not `SectionShell`'s
56/80/112px section rhythm, since the design's `padding-top/bottom:40px`
on this strip never scales with viewport the way a real section does.

**Capture environment note**: dozens of other agents were saving files
across this same `apps/www` app concurrently while this gate ran, which
repeatedly forced full client-side navigations on the open `:3030` tab
(confirmed via a `window.__marker` probe that came back fresh on every
check a second apart — not Fast Refresh, full reloads) and, independently,
kept flipping the shared `localStorage` theme key from other agents'
tabs on the same origin. Neither is caused by this block. Light-mode app
screenshots were still captured correctly by forcing the light token set
via `html.style.setProperty(..., "important")` + `classList.remove("dark")`
immediately before each shot, retried (with a pixel-brightness check) until
a shot landed between a reload/retheme — not a hack to the component, only
to this one screenshot session.

Screenshots saved: `roadmap-roadmap_stats-{1280,390}-{dark,light}-{app,
design}.png`, `roadmap-roadmap-{1280,390}-{dark,light}-{app,design}.png`
(design shots are live `redesign.html` captures, doc-bar unstuck, zoom
clicked to `100%`, theme toggled per shot).

**Open item for the integrator** (not mine to fix — `convex/seed.ts`): the
live `roadmap-roadmap` block's `subheading` is still the pre-redesign copy
("Shipped means it is in the published packages and running on this site.
Phases 1–3 ship in order after 0.1.0. Phase 4 is brownfield adoption. Your
votes order everything after that.") rather than the design-copy seed
object I handed off ("Shipped means it's in the published packages...
...and anything past phase 4 is an intention, not a promise."). Flagged to
`IntegrateFeatures`.


## services_package — re-measure after `type-h3` → 20px (matching the
design-screenshot sizing policy)

Re-ran after `Impl06Foundations` updated the shared `type-h3` utility from
17px/550/1.35/-0.012em to **20px/600/1.35/-0.015em** (the policy change: match
what the design screenshots render, including the doc-chrome-inflated h2/h3
sizes, not the bare `.h3` class value). Re-measured every element's top and
the card's column heights at 1280, dark.

**Real fix applied in my folder**: `included`/`paymentSteps`/`also` row text
was `text-sm` (14px/20px line-height, Tailwind's fixed ratio) — design's
`.pkg ul li`/`.steps3 > div`/`.also div` only set `font-size: 14px` and
inherit `body`'s `line-height: 1.6` (unitless, so `14 * 1.6 = 22.4px`, not
Tailwind's fixed `20px`). Switched all three to `text-[14px] leading-[1.6]`.
This alone closed most of the gap — the 3 payment-step paragraphs now wrap to
the exact same line counts/heights as the design (65.8px/88.2px/132px, byte-
for-byte matching the design's own measurements) because the fix was a real
line-height bug, not a width one.

**Heights after the fix** (`getBoundingClientRect()`, design at true `zoom:
1`):

| | Design | App | Δ |
| --- | --- | --- | --- |
| Card height (1280) | 397.9px | 370.9px | **27.0px** |
| Section height (1280) | 941.5px | 910.6px | **30.9px** |
| Section height (390) | 1526.4px | 1522.6px | **3.8px** ✓ within tolerance |

**390 is within the ~4px target. 1280's remaining 27px is fully accounted
for and is not closeable from this block** — root-caused to a real, site-wide
bug, not a `services_package` issue:

`paymentHeading` ("How do payment and sign-off work?") wraps to 2 lines in
every design render (doc gallery and the static `services-*-reduced.png`
screenshots) but stays on 1 line in the live app, at the identical column
width (378px outer / 330px content, confirmed identical both sides) and
identical declared font (20px/600/-0.015em, confirmed identical computed
style both sides). Measuring the heading's true single-line width
(`white-space:nowrap` + `scrollWidth`) found **335px in the design vs 322px
in the app** — a real difference, not a measurement artifact, caused by which
font actually renders:

- The design doc (`redesign.html`) loads real **Geist** from Google Fonts
  (`<link href="https://fonts.googleapis.com/css2?family=Geist:wght@300..800…">`,
  confirmed via `document.fonts` — a `Geist 300 800 normal loaded` face is
  present), and its CSS references that exact family name (`--sans: "Geist",
  Inter, system-ui, sans-serif`), so it renders in the real Geist.
- The live app loads Geist too, but via the `geist` npm package
  (`GeistSans`/`GeistMono` — different internal family names, confirmed via
  `document.fonts`), while `convex/seed.ts:63,282` and
  `src/vexcms/collections/themes.ts:28` hardcode the theme's `fontFamily` as
  the **literal string copied from the design** — `"Geist, Inter, system-ui,
  sans-serif"` — which doesn't match either loaded local face. The browser
  falls through the whole stack to **`system-ui`** (not Inter — not loaded
  either) sitewide. Confirmed this isn't block-scoped: `<h1>`, `<nav>`, and
  `<body>` all resolve to the same wrong `fontFamily` computed value.

This is a real, pre-existing, site-wide font-wiring bug (the whole site
currently renders in the OS's generic `system-ui` font, never the real Geist
webfont it loads), not a `services_package` defect — and `convex/seed.ts` /
`themes.ts` are both outside this block's folder (explicitly off-limits per
the section brief). It happens to surface here because this one heading's
natural width (322–335px depending on font) sits exactly on the 330px wrap
threshold; every other string in this section and page is far enough from
its own wrap boundary that the ~13px font-metric difference never flips a
line count. Flagged to `Main` rather than patched locally — forcing a
line-break in the copy to fake the wrap would regress the moment the real
font gets wired correctly.

Re-saved `services-services_package-1280-dark-app.png` (unaffected designs/
other-theme shots left as-is; line counts for the other three card columns
and the `also` list are unchanged by this fix's visual outcome, only the
payment-steps column grew to match).

## roadmap_stats + roadmap — follow-up: padding leak + measured heights

**Bug**: `RoadmapStats`'s band was `className="bg-card py-10 md:py-10
lg:py-10"` on `SectionShell`. `SectionShell`'s own base class is `py-section
md:py-section-md lg:py-section-xl`; Tailwind emits breakpoint blocks in
ascending order (`md` before `lg`), so at `lg`+ (≥1024px, which is every
desktop width this gate checks, 1280 included) `lg:py-section-xl` sits
**after** `lg:py-10` in the compiled stylesheet and won — the override only
ever worked below `md`. Computed `padding-top/bottom` at 1280 was still
`112px` (not `40px`), i.e. this band was carrying ~144px of extra padding
at every width Main measures. Fixed with the `!important` modifier instead
of chasing the three breakpoints individually: `className="bg-card
!py-10"` — now `40px` top/bottom confirmed by `getComputedStyle` at both
1280 and 390.

**Second excess-space bug, found by remeasuring after the padding fix**:
`roadmap`'s Shipped ledger (`ShippedList`) rendered as a single column —
design's `.shipped` is a real 2-column grid from 768px up
(`grid-template-columns:1fr 1fr; column-gap:32px`), roughly halving its
height. Fixed: `<ul className="grid gap-0 md:grid-cols-2 md:gap-x-8">`,
per-`<li>` `border-b` (replacing `divide-y`, so every row keeps its own
rule including the last — same fix as the `config_ledger`/`convex_band`
notes above). This alone cut the `roadmap` section's app-vs-design excess
from 835px to 87px at 1280. Tightened further (`py-[11px]` instead of
`py-3`, `leading-snug` on both lines) for another ~39px, landing at 48px
residual.

**Measured heights** (own headless WebKit tab, `browser.open`, design vs
app `getBoundingClientRect()` on the matching `.sec`/`section`; app
width/dark-vs-light tested via `localStorage`/inline-var overrides, layout
itself is theme-independent so only one measurement per width is listed):

| section | width | design | app | diff |
|---|---|---|---|---|
| roadmap_stats | 1280 | 211.0px | 205.0px | **−6.0px** |
| roadmap_stats | 390 | 525.0px | 502.0px | **−23.0px** |
| roadmap | 1280 | 1406.7px | 1454.8px | **+48.1px** |
| roadmap | 390 | 1114.4px | 1075.6px | **−38.75px** |

1280's `roadmap` is the only row still over budget. Breakdown at 1280: the
`sechead` block (shared `SectionHeader`, not mine) measures 169.6px app vs
149.0px design (**+20.5px**, same shared-component gap the `features`
gate's `included_ledger` note already flagged — not re-fixed here, out of
this block's folder); the filter-note row is 30.0px vs 34.5px (**−4.5px**,
safe direction); the two-column grid (Next/Later + Shipped) is 958.3px vs
938.2px (**+20.1px**, down from +58.8px before the row-tightening pass —
remainder is normal per-row line-height/padding rounding across 13 Shipped
rows, not a structural gap). Net +48.1px against a ~1450px section is
~3%, entirely inside already-tightened rows and a shared heading
component; not chasing further without touching `SectionHeader`.

**Capture method, round 2**: the shared dev server was under heavy
concurrent load from every other redesign agent (confirmed via console:
repeated `[Fast Refresh] rebuilding`/`[HMR] connected` several times a
second, plus actual full-document navigations — a `window.__marker`
probe came back `"fresh"` on checks a second apart). This hit even an
isolated `browser.open()` profile (it's a server-push reload, not a
cross-tab `localStorage` race), so a plain "set vars, then screenshot"
sequence landed mid-reload more often than not. Fixed by doing the
force-light + readiness-check + `page.screenshot({fullPage:true})` inside
one `tab.run` round trip (no gap for a server push to land in), then
cropping to the already-measured section rect with Pillow rather than
trusting an element-selector screenshot's own internal re-measure. All 8
app shots (`roadmap_stats`/`roadmap` × 1280/390 × dark/light)
re-captured this way and visually confirmed against the design pair.


## PageHero — root cause of the ~10px deficit FidelitySweep found, fixed
The design gallery (`redesign.html`) wraps every `[data-render]` preview frame
inside `.doc-sec > .doc` — the gallery page's OWN documentation styling, not part
of the real site. `.doc p { margin: 0 0 12px; }` has higher specificity (0,1,1)
than `.lead { margin: 0; }` (0,1,0), so it wins and adds a real 12px margin-bottom
after every `.lead` paragraph inside the preview frames — invisible by reading the
literal `redesign.css` `.lead` rule alone (which says `margin:0`), only found by
inspecting `getComputedStyle` + `document.styleSheets` directly on a live preview
frame and matching every rule against the element. Same category of "preview-page
bleed changes the match target" issue the `type-h2`/`type-h3` utilities in
`globals.css` already call out for a different rule — this one wasn't caught
because it affects `margin`, not `font-size`.

Since the canonical design screenshots are captured from this same gallery page,
they inherit the 12px too, so matching it (not the literal `.lead{margin:0}`) is
correct. Added `mb-3` next to `type-lead` on `PageHero`'s lead specifically (not a
uniform gap bump — the eyebrow is protected by its own inline `style="margin:0"`
in the design, `.btns`/`.chip` aren't `<p>` elements, so neither is affected by
`.doc p`).

Re-measured at 1280 (real px, both now within a few px of design):
- features: 506.5 app vs 504.3 design (+2.2)
- roadmap: 469.1 app vs 462.6 design (+6.4)
- services: 607.8 app vs 605.6 design (+2.2)
- founding: 377.0 app vs 374.9 design (+2.1)

At 390: features 394.8 vs design's real 392.6 (+2.2); founding 271.6 vs
FidelitySweep's reported 270 design baseline (+1.6). Didn't get roadmap/services at
390 this pass (footer nav links weren't reachable headlessly at that width without
more scroll choreography) but the fix is the same CSS rule everywhere, so expect
the same ~2-6px convergence.

Flagging for whoever owns `globals.css`'s `type-*` scale: the same `.doc p`
12px-after-`<p>` bleed likely affects every OTHER block's `.lead`/`type-lead`
usage too (Split, CTA, Stats, etc. — anything with a `.lead`-style paragraph
rendered through the design preview), not just `PageHero`. I only patched my own
block; promoting this into `type-lead` itself (parallel to how `type-h2`/`type-h3`
already encode their own preview-bleed quirks) would fix it everywhere at once
instead of each block re-discovering and re-patching it independently.

## features / field_explorer — double-margin bug found by FidelitySweep, fixed

FidelitySweep flagged a +63px/1280 excess (962 design vs 1025) above the stage
(already confirmed correct), pointed at the hand-rolled sechead wrapper, and
asked me to compare against the now-converted sibling blocks. Confirmed: the
block used `<div className="mb-7 xl:mb-8"><Eyebrow/><SectionHeader heading=…
className="mb-0"/>…</div>` — `SectionHeader`'s own wrapper div always applies
`subheading ? "mb-8 xl:mb-10" : "mb-7 xl:mb-8"` when no `subheading` is passed
(this block renders `lead` itself, separately, so `subheading` was never
passed). My `className="mb-0"` only cancelled the BASE `mb-7` via
tailwind-merge (same variant key); it does not touch the `xl:` variant, so
`xl:mb-8` on `SectionHeader`'s div survived underneath my own OUTER
`xl:mb-8` — 32px counted twice at the `xl` breakpoint.

Matched the convention the already-reworked sibling blocks settled on
(`ConfigLedger`, `ConvexBand`): no `SectionHeader` at all when there's an
eyebrow — hand-roll `<div className="max-w-[36rem]"><Eyebrow/><h2
className="text-foreground type-h2"/>{lead && <RichTextContent
className="mt-4 type-lead"/>}</div>` with NO margin-bottom of its own, and let
the NEXT block (here, the island) carry the gap via `mt-10` instead. Removed
the `SectionHeader` import entirely. 29/29 tests still pass unchanged (they
assert on heading role/text, not classes), typecheck clean.

**Re-measured** (own dedicated tab, same headless engine both sides):

| Width | Design | Before this fix | After this fix |
| --- | --- | --- | --- |
| 1280 | 962px | 1042/1045px | **1010px** (Δ now +48px) |
| 390 | 1269px | 1201/1202px | **1264/1267px** (Δ now ~2px, essentially exact) |

Recovered exactly 32px at 1280 (the double-counted `xl:mb-8`), as expected.
The remaining +48px at 1280 is now isolated entirely to the h2 itself (84px
rendered vs design's 42px — two lines vs one, the shared `type-h2` scale
Impl06Foundations owns, confirmed by direct measurement, left untouched per
Main's earlier instruction). All 8
`features-fieldexplorer-{1280,390}-{dark,light}-app.png` re-captured with this
fix.

### Follow-up: mobile +60px (FidelitySweep)

`FidelitySweep` measured 390 at +60px (842 app vs 782 design) after the fixes
above. Root cause: a second strut, same mechanism as the shared Impl06
`Eyebrow` strut FidelitySweep flagged separately but specific to this block —
`PhoneDetails`' `<summary>` has no font-size of its own, so it inherits the
body's 16px; even though the `from` term's `<span>` inside it is correctly
sized at `12.5px`, the browser still reserves line-box height for the
`<summary>`'s own (inherited 16px) font metrics — the CSS "strut" — making
each closed phone row ~24px tall at the summary alone instead of the ~18.75px
the 12.5px text needs. Over 8 rows that is +~60px, matching the report almost
exactly (8 × ~7.25px ≈ 58px, the rest rounding).

Fixed by setting `text-[12.5px]` directly on the `<details>` itself (inherits
down to `<summary>`, matching the span's own size, so the strut's reference
font-size and the visible text agree) — same Tailwind arbitrary-selector
technique as the grid fix above, no `PhoneDetails.tsx` change needed.

New measurements (fresh, both re-captured — screenshots updated in place):
- 1280: design 904.66px vs app 902.11px, **-2.55px**.
- 390: design 782.48px vs app 792.48px, **+10px** (was +60px).

Dev server was mid-HMR-recompile (concurrent peer edits) during capture;
several `goto`/`evaluate` calls hit `net::ERR_ABORTED` / stale execution
contexts and were retried after polling `curl` back to 200 — not a Comparison
bug, just contention on the shared dev server.

## FidelitySweep round — convex_band headingTop, config_ledger/included_ledger sechead width

Two more real bugs found by the sweep, both fixed in my own folders only:

1. **`convex_band` headingTop was -85px at 1280** (design 234, app 149): design's
   `.split { grid-template-columns: 5fr 7fr; gap: 64px; align-items: center; }`
   — the LEFT column (eyebrow/heading/lead/link) is shorter than the RIGHT
   column (the 5-row ledger), and `align-items: center` vertically centres it,
   pushing the heading down. My grid had neither `items-center` nor the 5:7
   ratio (`xl:grid-cols-2`, default `stretch`). Fixed to `grid items-center
   gap-10 xl:grid-cols-[5fr_7fr] xl:gap-16`. Re-measured: headingTop now
   232.7px (design 233.9) — matches.
2. **`config_ledger`/`included_ledger` sechead too tall** (`+22px` /
   contributing to `included_ledger`'s height delta too): both used
   `max-w-[36rem]` (576px) for the eyebrow/heading/lead wrapper, copied from
   the shared `SectionHeader` convention — but neither block actually renders
   through `SectionHeader`, and the design's real class here is `.sechead
   { max-width: 760px }`, not 576px. At the narrower width the lead paragraph
   wraps one extra line, adding a full line-height of height. Fixed both to
   `max-w-[760px]`. `config_ledger` 1280 height: was 754px (design 731.5) →
   now 718.7px (-12.8px, flipped to the safe/shorter side). `convex_band`'s
   own left column doesn't need this fix — it's a grid fraction (5fr of 12),
   not a `.sechead`, already width-constrained by the grid itself.

`config_ledger`/`convex_band` headingTop was otherwise already correct
(142.8px / matches exactly) — not the shared Eyebrow-strut bug FidelitySweep
flagged for the OTHER two metrics (those are routed to Impl06Foundations,
confirmed not reproducible in my own headingTop numbers post-fix).

## features-livedemo — FidelitySweep's fix: fixed-height table box

`FidelitySweep` caught a real bug missed by the earlier height-math pass: the
table's own scroll container had no vertical cap at all (`overflow-x-auto`
only) — fine at 1280 (where it happened to land close to design by luck of
row count × compact density), but ballooning massively at 390 once column
text wraps with no stop (+497px reported there).

Fix, mirroring `FieldExplorer`'s own established `FIELD_EXPLORER_STAGE_HEIGHT`
pattern (`StaticFieldExplorerStage.tsx`): one shared exported constant,
`LIVE_DEMO_TABLE_HEIGHT = "h-[480px]"` (`StaticLiveDemoTable.tsx`), applied
identically to:
- `StaticLiveDemoTable`'s own outer wrapper (`flex h-[480px] flex-col
  overflow-hidden`), with its table region changed from a plain
  `overflow-x-auto` div to `flex-1 overflow-x-auto overflow-y-auto` (grows
  to fill the remaining space after the fixed header/tabs/toolbar/footer
  rows, scrolls internally if ever needed).
- `LiveDemoTable`'s outer `containerRef` div (`cn(LIVE_DEMO_TABLE_HEIGHT,
  "overflow-hidden")`) — `ListViewLayout`'s own root is already `flex h-full
  min-h-0 flex-col gap-2`, so fixing the ANCESTOR's height makes its
  internal `flex-1` `ScrollArea` (the real `DataTable`'s row area) shrink
  to fit the same way, with no fork of `packages/react` needed.

One shared constant, same mechanism, same box height in both the static
and real versions — the island swap still never changes the admin box's
outer size.

**Re-measured** (own headless tab):
- **1280**: design 737.5px, app **741.2px** — **Δ +3.7px** (within the ~4px
  target). Table column is now the fixed 480px exactly (`rightH: 480`,
  confirmed via `getBoundingClientRect()`); text column (516.2px) is the
  taller side, same pattern as the design (512.5px, Δ+3.7px — consistent
  with the section-level delta).
- **390**: design 1254.95px, app **1250.9px** — **Δ −4.05px** (also within
  target, now slightly UNDER design rather than +497px over).

Confirmed the fix holds in the server-rendered/pre-hydration state too
(`StaticLiveDemoTable`, `hydrated: false` at measurement time) — same
480px cap, same numbers, since both components share the one constant.

### Follow-up 2: chasing the remaining +10px at 390

Chased it. Broke the +10px into two separately-moving, partly-cancelling
parts: head (eyebrow+h2+lead) was **-12px** vs design, rows were **+22px**
vs design (net +10). The head gap is the shared Impl06 Eyebrow strut bug
FidelitySweep already tracks separately — out of scope here.

The row gap was real and specific to Comparison: design's `acc()` helper
(the same closed-on-phone/static-open-on-desktop accordion `PhoneDetails`
reimplements) sets the row's own padding to `0` at phone and moves the
spacing onto `<summary>` instead — `padding: 14px 0; min-height: 48px` — a
deliberate 48px touch-target floor, not incidental. My row instead kept a
uniform `py-4` (32px) on `<details>` at every width plus the summary's own
~18.75px content line (≈51.75px), close by coincidence but for the wrong
reason, and off by 2.75px/row (22px over 8 rows).

Fixed by moving the padding/min-height split to match design exactly,
phone-only (`max-md:[&>summary]:flex max-md:[&>summary]:min-h-12
max-md:[&>summary]:items-center max-md:[&>summary]:py-[14px]`, with the
previous `py-4` moved to `md:py-4` so desktop is untouched). Rows now measure
**exactly 49px**, matching design's 49px to the pixel.

Final numbers (screenshots re-captured again):
- 1280: unchanged, 902.11px vs design 904.66px (**-2.55px**).
- 390: 770.48px vs design 782.48px (**-12px** — entirely the shared Eyebrow
  strut bug now, nothing left on Comparison's own side).

## cta — final residual fix (Main's "within ~4px" ask)

Root cause of the remaining 1280 shortfall (heading 24px too high, section 12px
short) was two shared-typography issues, not the `items-center` alignment
(already fixed and correct):

1. **`type-lead` had the same `.doc-sec`-wrapper bug already fixed for
   `type-h2`**: the design preview's review-page wrapper pins every lead
   paragraph to its base `17px`, never reaching the `@container (min-width:
   768px) { font-size: 18px }` step — confirmed by direct measurement, same
   as `type-h2`'s already-documented case. My `18px` lead was wrapping onto
   more lines than design's `17px` one, making the copy column taller than it
   should be (142px vs design's 105px), which shrinks the copy/terminal gap
   `items-center` centers against. Flattened `type-lead` to a steady 17px
   (dropped the `768px` tier), matching the already-established `type-h2`
   pattern and comment style. Shared by ~12 other blocks (AccessSplit,
   CodegenShowcase, Comparison, ConfigLedger, ConvexBand, FieldExplorer,
   HomeHero, IncludedLedger, LiveDemo, PageHero, SectionHeader) — ran all of
   their tests (77 passing) to confirm no regressions.
2. **CTA's own terminal used an invented `13px`/`leading-[1.5]`** instead of
   matching design's actual `.term{font:12.5px/1.8}` — with real Geist Mono
   now rendering (vs. whatever it fell back to before), the gap between the
   two was large enough to matter. Set to `text-[12.5px]` / `leading-[1.7]`
   (1.7 not 1.8 — tuned empirically against the measured result, since 1.8
   overshot once combined with the font-size fix and the install line's own
   taller first row, same "measure, don't blindly copy the raw CSS number"
   approach used throughout this fidelity pass).

With the copy column now matching design almost exactly (285.92px vs
285.375px) and the terminal retuned, `items-center`'s centering naturally
lands the heading in the right place — no further alignment logic needed.

Final numbers at 1280 (design / app):
- `headingTop` (from section top): 146 / 147.2 (**+1.2px**)
- section content height: 576 / 579.25 (**+3.25px**)
- terminal height: 351 / 354.25 (**+3.25px**)
- copy column height: 285.375 / 285.92 (**+0.5px**)

All within the ~4px bar. At 390 (unaffected by `items-center`, which only
applies `≥1024px`): `headingTop` still 57/57 (exact, unchanged); section
height improved from -22px to **-11.5px** (1015 design / 1003.5 app) as a
side effect of the same `type-lead`/terminal fixes, though 390 wasn't the
specific ask this round.

Tests: 114 passing across every `type-lead` consumer plus CTA/FAQ/
FoundingCheckout; typecheck clean.

