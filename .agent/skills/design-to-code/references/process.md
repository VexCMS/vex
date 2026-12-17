# Process

How to split, sequence, and debug a multi-worker design port.

## One block per section, one integrator for shared files

Split the design into sections (one block per design section), one worker per block/section
folder. A single integrator owns the shared registry/config/index wiring and any shared seed
data — never a section worker, since two workers touching the same shared file in parallel is
exactly how registries and seeds get corrupted mid-run.

## Fix foundations before chasing per-block pixels

Most visual drift traces back to a small number of shared foundations, not the individual blocks:
a shared wrapper double-rendering a layout primitive, a CSS utility system not applying a custom
rule across all the responsive variants it should, a measured type scale not actually carrying the
design's own heading/paragraph margins, a loaded custom font/token not wired into the component
meant to consume it. Find and fix these once, centrally, before re-measuring every individual
block — fixing blocks first means redoing the same per-block pixel chase once the foundation fix
lands anyway.

## Shared-component-first debugging

See `fidelity-gates.md`'s shared-component-first rule — the same principle applies to process:
when a bug looks page-specific, check the shared component across every page before assuming a
one-off fix is correct.

## Dates/times: always explicit UTC

Any date/time written into seed data, fixtures, or test assertions uses an explicit UTC timezone,
never the host machine's local zone — the suite must pass identically whether run with `TZ=UTC`
set or left unset to the developer's local zone.

## Content-driven sizing over fixed breakpoints

Prefer layout rules driven by actual content (a group's width = its content's width; stack only
when labels genuinely don't fit) over hardcoded breakpoint-based rules, especially for "why isn't
this inline" style bugs that only reproduce at specific window widths a fixed breakpoint list
doesn't cover.

## "Compact" means whitespace

Repeated from `animation.md` because it applies beyond animated sections: trimming a section
means trimming its surrounding whitespace, never shrinking the content that's the section's
point.
