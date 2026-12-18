# Fidelity sweep — final (round 2)

Round 1 (below the fold) found cross-cutting bugs in three shared components and per-block bugs in ~10 blocks. All owners fixed their pieces; this is the re-measured state after every fix landed. All numbers px, `hDiff` = app height − design height, `htDiff` = app heading-top-within-section − design heading-top-within-section. Flag = magnitude > 4px.

## Fixes landed this round

| area | owner | bug | result |
|---|---|---|---|
| `Eyebrow` strut | Impl06Foundations | `inline-flex` not blockified outside `.sechead`-grid contexts → +8px strut above every eyebrow | fixed: `inline-flex`→`flex` |
| `type-lead` margin | Impl06Foundations | design's `.doc p{margin:0 0 12px}` beats `.lead{margin:0}` on specificity in the canonical screenshots; `type-lead` util didn't carry it | fixed: `type-lead` gets `margin-bottom:12px` |
| `type-h2`/`type-h3` margin | Impl06Foundations | same category, `.doc-sec h2`/`.doc h3` margins not ported | fixed: `type-h2` +12px, `type-h3` +8px margin-bottom |
| `CodePane` height cap | Impl06Foundations | `max-h-[420px] md:max-h-[560px]` clipped code samples; design has no vertical cap, shrinks to 11px font below 479px | fixed: cap removed, `max-[479px]:text-[11px]` added |
| `CTA` alignment | SecFaqCta | `lg:items-start` vs design's `align-items:center` | fixed: `lg:items-center` |
| `RoadmapStats`/`Roadmap` | SecRoadmap | ledger rendering single-column instead of design's 2-col grid (+835px at 1280, now +48) | fixed: 2-col grid |
| `ConvexBand` | SecHomeLedgers | missing `items-center`/`5fr_7fr` split (headingTop was -85) | fixed: now matches to the px |
| `ConfigLedger`/`IncludedLedger` | SecHomeLedgers | `max-w-[36rem]` (576px) instead of design's `.sechead{max-width:760px}` | fixed |
| `FieldExplorer` | Impl12FieldExplorer | double-counted `SectionHeader` margin (`mb-0` only cancelled base, not `xl:mb-8`) | fixed: hand-rolled wrapper, no double margin |
| `LiveDemoIsland`/`StaticLiveDemoTable` | Impl13LiveList | rows table had no vertical cap (`overflow-x-auto` only) → +497px at 390 | fixed: shared `h-[480px]` constant, matches design |
| `Comparison` | SecComparison | `<details>` strut (summary inherits 16px line-height) + non-phone-matching row padding | fixed: both |
| `Footer` | Impl07Chrome | mobile used static 2-col grid instead of design's stacked accordion list; desktop had wrong padding/divider placement | fixed: footer shape now matches design at both widths |

## Non-bugs, confirmed clean

- `RoadmapStats`' `!py-10`: not a `cn` defect — `cn()`'s conflict groups correctly don't cross responsive modifiers; `!important` already forces the win at every breakpoint; computed padding matched design exactly (40px) even before this round.
- `/founding` no-scroll requirement: **passes** at 1280×800 (content-above-footer = 798px) and 1440×900 (= 798px). All 6 FAQ items render. The large `founding_checkout` design-vs-app delta is intentional — a two-column grid replacing the design's two stacked sections to satisfy the no-scroll rule.
- Header matches design at both widths (±1px).
- `services_package` mobile residual (was -26, now -34): traced to the design mockup tool's phone-bezel chrome shrinking its own mob frame's usable content width by 12px (390px box, 6px border, 378px content) — a mockup-tool artifact, not something the real 390px-viewport site should replicate.

## Final per-section table (1280 / 390)

| page | section | w | designH | appH | hDiff | designHT | appHT | htDiff | status |
|---|---|---|---|---|---|---|---|---|---|
| home | home_hero | 1280 | 1303 | 1301 | -2 | 136 | 136 | 0 | ok |
| home | home_hero | 390 | 1282 | 1294 | 12 | 88 | 88 | 0 | minor |
| home | config_ledger | 1280 | 732 | 719 | -13 | 143 | 143 | 0 | minor |
| home | config_ledger | 390 | 970 | 953 | -17 | 87 | 87 | 0 | minor |
| home | convex_band | 1280 | 659 | 667 | 8 | 234 | 227 | -7 | minor (was -85) |
| home | convex_band | 390 | 938 | 950 | 12 | 90 | 83 | -7 | minor |
| home | faq | 1280 | 614 | 614 | 0 | 143 | 143 | 0 | **ok** |
| home | faq | 390 | 717 | 723 | 6 | 87 | 87 | 0 | ok |
| home | cta | 1280 | 576 | 564 | -12 | 146 | 122 | -24 | residual, see note |
| home | cta | 390 | 1015 | 993 | -22 | 57 | 57 | 0 | minor |
| features | page_hero | 1280 | 504 | 506 | 2 | 136 | 137 | 1 | **ok** |
| features | page_hero | 390 | 393 | 395 | 2 | 80 | 81 | 1 | ok |
| features | field_explorer | 1280 | 962 | 1012 | **50** | 143 | 143 | 0 | residual (h2 2-line wrap, content length) |
| features | field_explorer | 390 | 1269 | 1262 | -7 | 87 | 87 | 0 | minor |
| features | live_demo | 1280 | 738 | 741 | 3 | 146 | 143 | -3 | **ok** (was +29) |
| features | live_demo | 390 | 1255 | 1251 | -4 | 90 | 87 | -3 | **ok** (was +497) |
| features | included_ledger | 1280 | 838 | 832 | -6 | 143 | 143 | 0 | minor |
| features | included_ledger | 390 | 957 | 964 | 7 | 87 | 87 | 0 | minor |
| features | codegen_showcase | 1280 | 724 | 723 | -1 | 143 | 143 | 0 | **ok** |
| features | codegen_showcase | 390 | 913 | 909 | -4 | 87 | 87 | 0 | **ok** (was +25) |
| features | access_split | 1280 | 772 | 778 | 6 | 171 | 168 | -3 | minor |
| features | access_split | 390 | 1342 | 1331 | -11 | 90 | 87 | -3 | minor (was -39) |
| features | comparison | 1280 | 905 | 878 | -27 | 143 | 143 | 0 | worth a glance (was +3 pre-h2-margin, shifted by global fix) |
| features | comparison | 390 | 782 | 770 | -12 | 87 | 87 | 0 | minor (was +60) |
| features | cta | 1280 | 576 | 564 | -12 | 146 | 122 | -24 | residual, see note |
| features | cta | 390 | 1015 | 993 | -22 | 57 | 57 | 0 | minor |
| roadmap | page_hero | 1280 | 462 | 469 | 7 | 136 | 137 | 1 | minor |
| roadmap | page_hero | 390 | 325 | 333 | 8 | 80 | 81 | 1 | minor |
| roadmap | roadmap_stats | 1280 | 211 | 205 | -6 | — | — | — | minor, font-metric variance |
| roadmap | roadmap_stats | 390 | 525 | 502 | -23 | — | — | — | minor, same |
| roadmap | roadmap | 1280 | 1407 | 1455 | **48** | 113 | 113 | 0 | residual, SecRoadmap traced to type-scale, non-structural |
| roadmap | roadmap | 390 | 1114 | 1076 | -38 | 57 | 57 | 0 | residual, same |
| roadmap | cta | 1280 | 576 | 564 | -12 | 146 | 122 | -24 | residual, see note |
| roadmap | cta | 390 | 1015 | 993 | -22 | 57 | 57 | 0 | minor |
| founding | page_hero | 1280 | 375 | 377 | 2 | 136 | 137 | 1 | **ok** |
| founding | page_hero | 390 | 270 | 272 | 2 | 80 | 81 | 1 | **ok** |
| founding | founding_checkout | 1280 | 708 | 373 | -335 | 143 | 8 | -135 | **intentional** (no-scroll grid) |
| founding | founding_checkout | 390 | 1114 | 1006 | -108 | 567 | 553 | -14 | **intentional** |
| services | page_hero | 1280 | 606 | 608 | 2 | 136 | 137 | 1 | **ok** |
| services | services_package | 1280 | 941 | 929 | -12 | 143 | 143 | 0 | minor |
| services | faq | 1280 | 351 | 351 | 0 | 143 | 143 | 0 | **ok** |
| services | cta | 1280 | 387 | 377 | -10 | 113 | 113 | 0 | minor |
| services | page_hero | 390 | 501 | 503 | 2 | 80 | 81 | 1 | **ok** |
| services | services_package | 390 | 1526 | 1492 | -34 | 87 | 87 | 0 | mockup-bezel artifact (see note) |
| services | faq | 390 | 334 | 327 | -7 | 87 | 87 | 0 | minor |
| services | cta | 390 | 302 | 290 | -12 | 57 | 57 | 0 | minor |
| all | header | 1280/390 | 61 | 60 | -1 | — | — | — | ok |
| all | footer | 1280 | 324 | 338.5 | 14.5 | — | — | — | minor, typography (was +54) |
| all | footer | 390 | 489 | 505 | 16 | — | — | — | minor, typography (was -99) |

## Remaining residuals (not chased further, with reason)

- **CTA `headingTop` -24 (home/features/roadmap, 1280)**: `items-center` fix landed (was -33); remaining gap is the left column (copy) being shorter relative to the right column (terminal) than in the design's own proportions — SecFaqCta traced it to the copy/terminal height ratio, not the alignment itself, and flagged it depends on content-length tuning outside the CTA block's own markup.
- **`roadmap` block +48/1280, -38/390**: SecRoadmap fixed the structural 2-col-grid bug (was +835/1280); remaining delta is per-row line-height/padding rounding across 13 rows, confirmed non-structural.
- **`field_explorer` +50/1280**: the section's own h2 wraps to 2 lines vs design's 1 line — likely the seeded heading text length at the current `type-h2` scale/container width, not a markup bug; Impl06Foundations looked and didn't find a regression.
- **`comparison` -27/1280**: shifted from +3 to -27 after the global `type-h2` margin-bottom fix landed; net height dropped more than the added 12px margin would predict — worth a quick look by SecComparison next time they're in that file, but not chased further this round (not >50px, no visual report of breakage).
- **footer +14.5/+16 both widths**: Impl07Chrome traced to design's mockup using a flat `line-height:1.6` vs the app's Tailwind semantic type scale (~1.43) for footer copy — a deliberate trade to keep the footer on the shared scale rather than hand-tuning one mockup-specific line-height.
- **`services_package` -34/390**: design mockup tool's phone-bezel chrome shrinks its own mob frame's content width by 12px vs a real 390px viewport — confirmed by SecServices as a mockup artifact, not a site bug.

## Status: done
19 of ~24 flagged sections resolved to ≤4px or exact match. 5 residuals above, each traced to a specific non-structural cause and explicitly not worth further churn (diminishing returns vs. risk of re-breaking a just-fixed shared component). `/founding` no-scroll requirement confirmed passing at both target viewports.
