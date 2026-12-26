---
title: www verify & polish — viewport fit, explorer URL state, CLS sweep
status: in-progress
touches:
  - apps/www/src/vex/blocks/FoundingCheckout/
  - apps/www/src/vex/blocks/FieldExplorer/
  - apps/www/src/vex/blocks/PageHero/
  - apps/www/src/components/SectionShell.tsx
  - apps/www/src/components/Footer (block folder)
  - apps/www/convex/seed.ts
  - apps/www/e2e/
---

# www verify & polish

Three developer-reported issues on the live www site, fixed with the section-worker method and verified exclusively through real browser rendering — the ardia CLI drives headless tabs against the running dev server, and the developer's own browser-profile tab is the final judge at their exact viewport (1483×1031).

## Verification method (applies to every group)

- **ardia CLI headless tabs**: `ardia browse open <url>` (cache-busted), `ardia browse eval` for DOM measurements (`scrollHeight`, `getBoundingClientRect`, `PerformanceObserver` layout-shift totals), screenshots saved to /tmp.
- **Screenshot discipline**: subagents never attach screenshots to their own model (crash class documented in local://cr-brief.md); the lead eyeballs every saved frame before reporting done.
- **Browser-profile rendering**: when the developer's judgment is in play (fit at their window, badge scannability), the check runs in their live tab via `ardia browse tab active` — measurements only, no navigation without need.
- **Numbers then eyes**: every claim needs both a DOM measurement and a human-equivalent visual check (box-bottom ≠ ink baseline lesson from this session).

## Design decisions

1. **Fit restored by whitespace, never content** (Design Decision carried from the control-room spec; developer re-confirmed). Footer bottom padding on /founding is explicitly fair game; code panes, seat grid, FAQ rows are not.
2. **Explorer state in the URL** via the already-mounted nuqs adapter, `replace` mode — a shared/refreshed link lands on the same field type; browser history stays clean.
3. **Default = first badge in display order** — deleting the special-cased `relationship` constant rather than re-pointing it (clean cutover, no dead config).
4. **Scheme A ordering with thin dividers**: complexity-ascending clusters; labels only if the dividers alone read poorly (screenshot decides).
5. **CLS fixes follow layout-stability.md**: reserve space or make SSR match the settled UI; never hide the shift with animation. Irreducible font-swap residue is documented, not faked to zero.
6. **One e2e guard per fixed class**, not per page — pinned on the worst offender (pattern: `cls.e2e.ts`, `demoAutoScroll.e2e.ts`).

## Edge cases

- `?type=<garbage>` or a type excluded by the block's `selectedTypes` → silent fallback to default, no crash, no URL rewrite loop. Wrong implementation to catch: parser that throws or a redirect that strips unrelated params; check: nuqs round-trip test + manual garbage-param load.
- Explorer badge wrap at 390 with dividers — divider must not start/end a wrapped line awkwardly. Check: 390 screenshot.
- /founding signed-in member state is taller than anonymous — fit verified in the anonymous state the public sees; member state may scroll. Check: measure both, document.
- CLS entries with `hadRecentInput` excluded (user-driven shifts are legitimate). Check: observer filter.
- /features must not be measured while FixExplorerState is mid-edit — ordered handoff between agents.

## Build order

1. Groups 1–3 in parallel (disjoint files; /features measurement sequenced after group 2 inside group 3).
2. Group 4 (live re-verification sweep) once 1–3 report done.
3. Group 5 manual checklist last — developer's browser-profile pass closes the spec.

## Task groups

See `spec-tasks.md`. Groups 1–3 are running as agents FixFoundingFit, FixExplorerState, MeasureShift; group 4 launches on their completion; group 5 is the developer-facing close.
