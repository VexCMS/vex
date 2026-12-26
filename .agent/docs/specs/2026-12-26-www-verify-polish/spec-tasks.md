# www verify & polish — Tasks

> Spec: `.agent/docs/specs/2026-12-26-www-verify-polish/spec.md`
> Method: every task verified live through the ardia CLI (headless background tabs against the running `next dev :3030`, or the developer's own browser profile tab when judging their exact viewport). No task closes on code reasoning alone.

## Task groups

### 1. Founding/accessibility viewport fit — [agent] — DONE (FixFoundingFit)
- [x] Regression located: control-room spacing rewrite (`b8deb8ec`) + Stripe/seat-meter card growth (`39a97283`/`a44c01da`) outgrew the old overrides.
- [x] Excess removed desktop-scoped (`lg:`/`xl:`): FoundingCheckout+FAQ section padding stages, opt-in `procHeaderClassName` on SectionShell, PageHero tightened only for founding/accessibility hero ids, approved sitewide desktop footer trim. 1290→1031; whitespace only.
- [x] `/accessibility` fits with ~40px slack; `/` and `/features` rhythm measured unchanged (104/104, hero 24/24).
- Why: the page fit exactly at the developer's 1483×1031 a few sessions ago; a later shared-component round regressed it.
- Verify: ardia `browse eval` → `scrollHeight === innerHeight` (no scrollbar) on both pages, both themes; 390×844 unaffected; screenshots to /tmp for lead eyeball; typecheck/lint/vitest (TZ=UTC).

### 2. Field explorer URL state + ordering — [agent] — DONE (FixExplorerState)
- [x] `useQueryState("type", parseAsStringEnum(...).withDefault(...).withOptions({ history: "replace" }))`; garbage falls back silently; refresh restores.
- [x] SSR honors `?type=`; zero hydration warnings at both viewports/themes.
- [x] Default = first badge; `FIELD_EXPLORER_DEFAULT_TYPE` deleted.
- [x] Scheme A in catalog + seed (patch-only reinit applied).
- [x] Thin `aria-hidden` dividers (9 between 10 groups); reads clean without labels (lead-eyeballed).
- Why: selection was unshareable and un-refreshable; relationship-first default contradicted visual order; 20 flat badges scan poorly.
- Verify: ardia round-trip (`?type=json` → json active; garbage → default), console clean of hydration warnings; nuqs round-trip vitest via `NuqsTestingAdapter`; badge-group screenshots 1483 + 390.

### 3. Sitewide CLS measurement + fixes — [agent] — DONE (MeasureShift)
- [x] Full matrix measured: 7 pages × 2 viewports × 2 themes = all 0 (deep dives: founding queries 15s, features island scroll-through, 3s-delayed font stress, hero loop) — no src fixes needed.
- [x] Fonts hold at 0 under forced FOUT; nothing irreducible to document.
- [x] e2e guard added: founding seat-meter resolve at CLS<ε (cls.e2e.ts now 4/4).
- [x] `/features` measured after group 2 landed.
- Why: developer keeps finding refresh-shift bugs by hand; the code-level audit (agent://ScanLayoutShift) left live measurement open.
- Verify: full CLS table (before/after where fixed), e2e guard green, typecheck/lint/vitest green.

### 4. Live re-verification sweep — [agent] — DONE (SweepVerify)
- [x] 28 page×viewport×theme combos: founding+accessibility fit exactly, zero horizontal overflow anywhere, explorer round-trip green, CLS 0 spot-checks, rhythm scoping held; suites 528/528, typecheck/lint clean, e2e 6/6; lead eyeballed founding/accessibility/features frames.
- Why: the three groups touch shared components; the sweep catches cross-regressions.
- Verify: zero scroll on founding/accessibility, explorer URL behavior intact, CLS table reproduced within noise; www suite + e2e green.

### 5. Manual checklist — [agent]
- [ ] /founding fits the developer's real window with no scrollbar; /accessibility too.
- [ ] Badge selection survives refresh and link-sharing; first badge default; groups read scannable.
- [ ] No visible pop-in on any public page on hard refresh (both themes, laptop + phone widths).
- [ ] Developer's own browser-profile pass at their window size confirms all three.
