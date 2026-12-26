# www verify & polish — Manual checklist

As built; agent-run rows marked from actual runs. Developer rows (☐) close the spec.

| # | Behaviour | Status |
|---|---|---|
| 1 | /founding fits 1483×1031 with zero scrollbar, dark + light | ✅ measured 1031=1031 both themes; eyeballed |
| 2 | /accessibility fits 1483×1031, dark + light | ✅ measured, ~40px slack |
| 3 | 390×844: both pages scroll normally, padding values unchanged vs pre-fix | ✅ computed paddings identical |
| 4 | No horizontal overflow on any public page, 28 combos | ✅ scrollWidth === innerWidth everywhere |
| 5 | /features?type=json refresh → json active | ✅ aria-pressed verified |
| 6 | Garbage/absent ?type → text (first badge), silent | ✅ |
| 7 | Badge click updates URL without history spam (replace) | ✅ history.length constant |
| 8 | Scheme A order + 9 group dividers, clean wrap at 390 | ✅ DOM + eyeball |
| 9 | No hydration warnings on /features | ✅ console clean |
| 10 | CLS = 0: 7 pages × 2 viewports × 2 themes (deep dives: founding queries, island swaps, forced FOUT, hero loops) | ✅ full matrix measured |
| 11 | e2e guards green (cls.e2e 4/4 incl. new founding seat-meter; demoAutoScroll 2/2) | ✅ |
| 12 | www vitest 528/528 (TZ=UTC), typecheck 0, lint 0 errors | ✅ |
| 13 | Developer browser-profile pass at own window: founding/accessibility fit, explorer URL round-trip, no visible pop-in on hard refresh | ☐ developer |
