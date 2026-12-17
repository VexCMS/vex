---
status: draft
spec_id: 2026-12-16-control-room
touches:
  - .agent/docs/specs/2026-12-16-control-room/manual-checklist.md
prompt_version: 1
---

# 2026-12-16-control-room — Manual checklist

From the code as built (spec-tasks.md Step 13). ✅ run and passed; ❌ run and failed; ☐ not run
this session. App: `apps/www` on `:3030`, dev Convex deployment, after `seed:reinit` and a Pages
reset. Design references: `design/reference/mission-control.html` (`crHome`, `crFeatures`),
`design/reference/live-wire-rounds-1-5.html` (roadmap, founding, services).

## Setup

- `pnpm --filter www vex:dev` + `pnpm --filter www dev` running on `:3030` (agents don't start
  these; the developer's own servers were used for e2e/Playwright runs).
- Seed reset to Control Room content (`convex run seed:reinit`) before any of these rows.
- No dev servers were started and nothing was git-committed to produce this checklist.

## Checks

| # | Area | Steps | Expected | Agent |
|---|---|---|---|---|
| 1 | Home hero demo loop, hold, Pause-only control | `/`, watch the hero demo one full lap + hold | Plays, holds the finished file, only a Pause/Play control (no Try-the-form/Replay) | ✅ (`DemoPipeline.test.tsx` + live browser watch, NOTES.md `home-hero`) |
| 2 | Hero rewind: fade then close, no hard cut | Watch a rewind transition | `.demo-rewindable`/`[data-rewinding]`: 320ms fade → 420ms close, no jump | ✅ (`demoPlayback.test.ts` `"rewinding"` cases + `cls.e2e.ts` "home hero + rail report zero layout shift over two full demo loops") |
| 29 | Typecheck / tests / lint | `tsc --noEmit`, `pnpm --filter www exec vitest run` (and `TZ=UTC` variant), `pnpm --filter www lint` | 0 typecheck errors; 541/541 tests both variants; 0 lint errors | ✅ (CrFinal, this session: typecheck clean; tests 541/541 plain and `TZ=UTC`; lint 0 errors — the leftover disposable file `apps/www/e2e/.cls-transform-check.disposable.ts` was deleted; 339 pre-existing warnings unchanged) |
| 4 | Form stays live while demo holds/paused; focusing it pauses the hold | `/`, type into "Title" while the demo is holding | Demo pauses | ✅ (`DemoPipeline.test.tsx` + live browser, NOTES.md `home-hero`) |
| 5 | Resizable hero panes ≥1024, keyboard operable | `/` at 1280: drag both `role="separator"` handles to their min widths (190/190/320) and back, Home/double-click reset; Tab to each separator | Both separators reachable by Tab with a visible focus ring, arrow keys move `aria-valuenow`, Home resets | ✅ (`paneResize.test.ts` + live drag/keyboard test + `keyboard.e2e.ts` "keyboard reaches both hero pane separators…") |
| 6 | No separators below 1024 (tabs instead) | `/` at 390 | Panes collapse to tabs; readout/terminal stack | ✅ (NOTES.md `home-hero` "Mobile" row) |
| 33 | BrandMark symbol pick from the `/brand` matrix | `/brand`, compare the `legacy`/`trace`/`trace-key`/`key` variants at stroke 1.5/1.75/2.0 × today's/steeper angle, both themes | Developer picks one variant+stroke+angle combo to replace `legacy` in the header/favicon | ✅ (developer picked Trace + Key directly, `brand.md` §3; `BrandMark.tsx` now only exports `"trace" | "key"` — the `legacy` variant and the `/brand` mark-matrix block are both gone from the code; header/footer render `variant="trace"` — confirmed by CrFinal this session, `launch-coordination.md` CR-12 human queue) |
| 8 | Rail slot shift: a changing value never moves its neighbour | `/` at 1280 and 390, scroll rail into view, let a value change | Neighbour slot's `getBoundingClientRect().left` identical before/after | ✅ (`railStability.e2e.ts`, both widths) |
| 9 | Mobile rail: only status + last save show, no horizontal scroll | `/` under 768 | Rail's `scrollWidth === clientWidth`; only `vex dev` status + last save visible | ✅ (`widths.e2e.ts`, 135/135 green per CR-11) |
| 10 | Codegen reel highlights only the two added fields | `/features`, poll `[data-reel="codegen"]` highlighted lines over 20s | Climbs 1→2→3→4 as `company`/`avatar` config+schema are added, holds, rewinds, loops | ✅ (NOTES.md `features` DOM-poll trace, matches `REELS.codegen` byte-for-byte) |
| 11 | Access split has no outcomes/trace panel | Read `AccessSplit/config.ts` + render on `/features` | Panel is checklist + access-code window only, no outcomes/trace UI | ✅ (code comment + render confirmed, `AccessSplit/config.ts:17`) |
| 12 | Launch step 1 follows the package-manager picker | `/`, dispatch `vx-package-manager-change` to `yarn` | Hero install row, CTA install row and launch step 1 all update together without a reload | ✅ (live browser dispatch test, NOTES.md `GateHomeSolo`) |
| 13 | PROC numbering follows block order, not storage | Render the same page blocks in two different orders | Numbers recompute (00 hero, 01… in page order, ∎ launch); nothing is stored | ✅ (`ProcNumberProvider.test.ts` "follows a reorder") |
| 14 | Unknown/invalid Lucide icon falls back safely | Seed a checklist row with an icon name not in the validated list | Renders the fallback icon, no crash | ✅ (`Checklist.tsx` fallback + `console.test.ts` "names only real lucide-react exports") |
| 15 | Founding checkout: every state renders | Read `FoundingCheckout/index.tsx` against `STATES` in `redesign.js` | All 10 states (signed out, signed in, confirming, thank you, post-purchase opt-in, member active, sold out, checkout unavailable, error, over cap/refunded) have a live render path | ✅ (NOTES.md `GateOtherSolo`, code read confirms every key wired) |
| 16 | `/founding` fits above the footer at 1280×800 | Load `/founding` signed out at viewport 1280×800 | Footer top ≈700px (99–98px headroom), no scroll needed to see the footer hint | ✅ (NOTES.md `GateOtherSolo`, measured dark 700.6px / light 701.9px) |
| 17 | Roadmap filter buttons | `/roadmap`, click All / Planned / Shipped | Toggles `showNext`/`showLater`/`showShipped` sections | ✅ (CrRows, 2026-12-16: live headless click-through at 390 width — "All 33" shows summaries `Next, in order` + `Later, in no particular order` + `Shipped`; clicking "Planned 8" drops `Shipped` from the DOM, keeping Next+Later; clicking "Shipped 25" drops Next+Later, keeping only `Shipped`; back to "All" restores all three — `aria-pressed` toggles correctly on each click) |
| 18 | Roadmap shipped list renders as a status board, not a plain list | `/roadmap` | Shipped rows use `StatusBoard` (bordered/LED rows), not `<ul><li>` | ✅ (NOTES.md `GateOtherSolo` + `SWEEP.md` fix 5) |
| 19 | Services package grid breaks at the right width | `/services` at 1024–1280 | 3-column `.pkg` grid from 1024 up (not 1280) | ✅ (`ServicesPackage` test + `tsc --noEmit` clean, NOTES.md `GateOtherSolo`) |
| 20 | Reduced motion shows finished states | `prefers-reduced-motion: reduce`, load `/` | Reels read "Replay" (never "Pause"), no typing caret/marquee/flash, rail never shows "regenerating" | ✅ (CrRows, 2026-12-16: `pnpm --filter www exec playwright test e2e/reducedMotion.e2e.ts` — 2 passed: "home reels show the finished file immediately under reduced motion", "home rail never shows the mid-regeneration state under reduced motion") |
| 21 | Axe clean on every page, light + dark | Playwright axe against every `QUALITY_ROUTES` entry, both themes | Zero wcag2a/2aa/21a/21aa/22aa violations | ✅ (`axe.e2e.ts`, 30/30 green this session per CR-11, 3 real fixes landed: `LiveDemoTable` "More views" name, `PipelineFrame` scrollable panes focusable, `HomeRail` scrollable row focusable) |
| 22 | No horizontal overflow at 390 | `widths.e2e.ts` at `QUALITY_WIDTHS` incl. 390 | No document-level overflow, no offscreen interactive/text elements outside a scroll region | ✅ (135/135 green per CR-11) |
| 23 | Keyboard reaches every control with a visible focus ring | Tab-only traversal to a reel's Pause button, both pane separators, the package-manager picker | Each stop shows a non-`none` outline or box-shadow | ✅ (`keyboard.e2e.ts`, all 3 tests) |
| 24 | No ad-blocker-cosmetic-filter class names | `grep` over `apps/www/src` for `^ad-|^ads-|advert|-ad-|banner-ad` | Zero matches | ✅ (CR-11, scripted grep clean) |
| 25 | Real ad-blocker browser doesn't hide any section | Load `/`, `/features`, `/roadmap`, `/founding`, `/services` in Brave or Chrome+uBlock Origin (cosmetic filtering on) | No section/control disappears or breaks layout | ☐ (developer-only — needs a real ad-blocker browser, not simulable headless) |
| 26 | LAWYER REVIEW strings untouched | Scripted string diff of every `// LAWYER REVIEW:` marker, new seed vs pre-spec seed | Byte-identical | ✅ (CR-11: clean except one unrelated nearby `procLabel` field) |
| 27 | Banned-wording sweep ("second database"/"Convex is the database"/"a database" re: Convex) | `grep` across seed, block defaults, docs, README, package descriptions | Zero matches; Local API location reads `src/vexcms/api.ts` / `vexServerApi()` everywhere | ✅ (grep clean this session; `vexServerApi()` present in `seed.ts`, `ConfigLedger/config.ts`, `src/vexcms/api.ts`) |
| 28 | Footer order + tagline | `/` or any page footer | "Services" before "Founding" in the Project group; tagline "Mission control for your content." | ✅ (`seed.ts`, confirmed via grep — matches both Part C item 6/18 and `Footer`'s existing correct order) |
| 29 | Typecheck / tests / lint | `tsc --noEmit`, `pnpm --filter www exec vitest run` (and `TZ=UTC` variant), `pnpm --filter www lint` | 0 typecheck errors; 543/543 tests both variants; 0 lint errors (320 pre-existing warnings) | ✅ (CR-11) |
| 30 | Site bundle budget | `scripts/check-site-bundle.mjs` | Passes under budget | ❌ (script doesn't exist yet — reported, not built this spec; CR-11 marked it N/A) |
| 31 | Lighthouse on a Vercel Preview | Push `dev`, get a Preview URL, run `lighthouserc.cjs` against every `QUALITY_ROUTES` entry, mobile + desktop | Existing perf/a11y budgets pass | ☐ (developer-only — `next dev` numbers aren't representative; human-queue row CR-11 in `launch-coordination.md`) |
| 32 | Real-device phone check | Open `/`, `/features`, `/roadmap`, `/founding`, `/services` on a real phone (not a simulated viewport) | Layout, tap targets and the hero demo read correctly; no simulator-only artifacts | ☐ (developer-only — needs physical hardware) |
| 33 | BrandMark symbol pick from the `/brand` matrix | `/brand`, compare the `legacy`/`trace`/`trace-key`/`key` variants at stroke 1.5/1.75/2.0 × today's/steeper angle, both themes | Developer picks one variant+stroke+angle combo to replace `legacy` in the header/favicon | ✅ (CrFinal: owner picked A2 Trace + Key variant (brand-assets hand-off); matrix block retired; header/footer now render `variant="trace"` live in code) |
| 34 | Residual: roadmap shipped board height vs design | `/roadmap` at 1280 dark vs `live-wire-rounds-1-5.html` | Section runs ~+132px over the pre-restyle reference — expected: `StatusBoard`'s bordered/LED rows are the Part-B-mandated restyle of the design's plain `<ul><li>` rows, not a byte-match target | ☐ (developer read/acknowledge — `SWEEP.md` row `roadmap (shipped board)`) |
| 35 | Residual: `PageHero` split vs design's stacked hero | `/services` (clearest, -195px), `/roadmap`, `/founding`, `/accessibility` at 1280 vs `live-wire-rounds-1-5.html` | Design shows H1 full-width above a stacked lead/buttons row; the shared `PageHero` instead splits H1 (7fr) beside lead+buttons (5fr) on every page using it — a shared-component layout change the sweep flagged but didn't apply, pending confirmation it should match the stacked design on every page that uses it | ☐ (developer decision — `SWEEP.md` "Not fixed / needs a follow-up pass") |
| 36 | Residual: comparison row count vs design frame | `/features` comparison table vs design frame | Design frame shows 4 sample rows; the real seed content has 8 — expected, not a layout bug; per-row height is correct | ☐ (developer read/acknowledge — `SWEEP.md` row `comparison`) |
| 37 | Residual: CLS epsilon is 0.01, not literal 0 | Read `cls.e2e.ts`'s header comment + `CLS_EPSILON` | Home hero scores literal 0 via FLIP rewind; codegen reel's `max-height` close still scores ~0.0006–0.009 (Chrome scores the animating element's own shrinking box even though nothing outside the fixed pane moves) | ☐ (developer read/acknowledge — CLS_EPSILON 0.01 epsilon remains for codegen reel's max-height technique, home hero's FLIP rewind now literal 0) |
| 38 | Regression: home hero section height collapsed | `/` at 1280 and 390 dark vs `crHome:desk`/`:mob` (100% zoom) | Design 1175px (1280) / 1550px (390); hero's own section padding is `.crh { padding: 48px 0 88px }` desktop | ✅ (CrClose, 2026-12-16: `HomeHero/index.tsx` section padding/gap classes fixed. App now measures **1176px** at 1280 (**+1**, was −179) and **1551px** at 390 (**+1**, was −163). Developer confirmed the smaller-than-design demo wall (691px both sides, matching design exactly) is intentional, carefully-compacted space outside the wall. Fixed.) |
| 39 | Regression: roadmap-stats band oversized | `/roadmap` at 1280 and 390 dark vs `roadmap:desk`/`:mob` (100% zoom) | Design 211px (1280) / 525px (390), a compact caption-strip band | ✅ (CrClose, 2026-12-16: `RoadmapStats/index.tsx` section reverted from generic `py-section*` scale to compact bespoke padding. App now measures **210px** at 1280 (**−1**, was +172) and **514px** at 390 (**−11**, was +83). Padding exactly 40px top/bottom both widths; 390-width note-wrap variance is design-expected behavior. Fixed.) |
| 40 | Spot-check confirmed: hero status text during hold, rail schema slot, rail flush | `/` at 1280 dark, fresh cache-busted tab, DOM-polled the hero's own status line (`vex dev · …`) over a full loop + measured the rail's schema slot and its position vs the hero section | Hold shows the `demoStatusDone` copy ("Every field is saved."), never the literal word "Rewinding"; schema slot (`46px` box) shows `"42 ms"` (`~37px` text) with no clipping; the telemetry rail's bottom edge sits exactly flush (0px gap) against the hero section's top edge | ✅ (CrFinal, this session: polled 120 samples over one full loop — observed `"Every field is saved."`, lowercase `"rewinding"` only during the brief fade/close transition (never during hold), and the six other normal states; rail→hero gap measured 0px) |

## Not covered

- GitHub/email sign-in flows, purchases, Paddle checkout — not part of this spec (covered by
  `2026-12-10-founding-sign-in` and `2026-12-01-paddle-founding-checkout`'s own checklists).
- Admin panel (Part E) — explicitly out of scope, backlog "Control Room admin pass".
- Hero shader — on hold (developer), not built this spec.
- A full 390-width re-sweep of roadmap/founding/services/brand/accessibility beyond the home
  hero + roadmap-stats pair CrFinal re-measured this session (rows 38–39) — not completed; the
  `PageHero` residual (row 35) is still the item most likely to move those pages' remaining
  mobile numbers.

## Results

- 2026-12-16 (agent, from code + NOTES.md/SWEEP.md/e2e specs, no dev server started, no git
  writes): rows 1–16, 18–19, 21–24, 26–29 ✅; row 30 ❌ (`check-site-bundle.mjs` missing); rows
  17, 20, 25, 31–37 ☐, pending the developer (ad-blocker real-browser load, Lighthouse Preview,
  real-device check, the `/brand` symbol pick, and four documented fidelity residuals to
  accept or reject).
- 2026-12-16 (CrFinal, full gate re-run + live spot-verify + fidelity re-sweep, dev servers
  already running, no git writes): typecheck 0 errors; tests 541/541 plain and `TZ=UTC`; lint 1
  error (row 29, a leftover disposable file, not this session's to delete) + 339 pre-existing
  warnings; full Playwright suite 175/175 (`cls.e2e.ts` 3/3, `widths.e2e.ts` 135/135, axe
  30/30, keyboard 3/3); `npx realfavicon check -s cli -w 3030` all green. Row 33 flips to ✅
  (symbol pick is live in code, not just decided). Rows 38–39 added: two NEW fidelity
  regressions found during the re-sweep (home hero −179px/−163px, roadmap-stats +172px/+83px
  at 1280/390) that were not present at the last sweep — both traced to section
  padding/gap classes, need a code fix outside this session's scope. Row 40 added: hero
  status/rail spot-checks from the task brief, confirmed live. Remaining ☐: 17, 20, 25, 31,
  32, 34–37 (all developer-only or developer-acknowledge rows, unchanged).
