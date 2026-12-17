# Fidelity Gates

A design port is "done" only once the built UI has been checked against the design by a method
that can actually catch the mismatch in question. Different mismatches need different checks;
relying on one method (usually a measured bounding box) misses the others.

## Per-section screenshot gate

Before a worker reports a section/block done: capture design vs. app screenshots at the project's
real breakpoints, in every theme the design supports (e.g. light/dark), with measured heights and
element-top offsets compared **in both directions** — a shorter app render is a mismatch exactly
like a taller one, not just the direction that happens to look "safe."

## Ink gap vs. box gap

Equal CSS margins between two elements can still look unequal, because a large display typeface
carries extra leading above its cap height that a body-sized face doesn't. When a visual gap
looks wrong despite matching margins, measure the actual visible ink gap (canvas font-metrics
query, or a pixel scan of the rendered output), not the box margin. Compensate with an
em-scaled adjustment (so it survives breakpoint font-size steps), not a fixed pixel value tied to
one breakpoint's font size.

## Eyeball the real screenshot

Numeric measurements ("confirmed" via a bounding-box read) can pass while the rendered result
still looks wrong to a human — box-bottom alignment is not the same claim as text-baseline
alignment, for instance. Any agent making a "this now matches" claim about something visual must
look at an actual rendered screenshot of the result, not only a measured rect. Before reporting
a design port done, re-render and re-look at the final state yourself — don't rely solely on a
subagent's earlier screenshot-based claim.

## Isolated measurement tabs

Every fidelity-gate measurement needs its own isolated browser tab/session, not one shared across
concurrent work. A shared tab can have its active page reassigned mid-measurement by unrelated
concurrent activity, producing numbers that look plausible but describe the wrong page.

## Verify at the real window size

Standard breakpoints (e.g. 1280/390) don't cover every real viewport. When a layout bug is
reported as "why isn't this inline" or similar, verify at the developer's actual window size, not
only the standard breakpoints. Prefer content-driven layout rules over fixed breakpoints for this
class of bug: a group's width should be the content's width, and stacking should trigger only when
labels genuinely don't fit, rather than at an arbitrary fixed pixel cutoff.

## Loading / SSR / skeleton parity

The first paint (server-rendered or skeleton state) must match the settled, fully-loaded UI in
shape exactly:
- A loading state that depends on data not yet available (e.g. an auth state) must default to the
  statistically common case, not the rare one.
- Every element that only appears once data resolves must reserve its settled height from first
  paint (a non-breaking-space placeholder, or a fixed-height box) — audit the whole card/section
  this applies to, not just the one element a bug report named.
- The legitimate exception: a card changing shape because real, resolved account/user data
  differs from the skeleton's assumption is not skeleton drift — it's correct behavior.

## Design truth vs. code truth

The rendered design (mockup/Figma export) is the fidelity target, including its own authoring-tool
quirks (a phone-bezel mockup's shrunk content width, a flat line-height the mockup tool applied
that the app's real type scale wouldn't produce) — match it. The code wins only on code-reality
facts the mockup can't represent (CLI output, real file paths, actual data shapes) — never on the
mockup's own layout choices.

## Shared-component-first diagnosis

When a visual bug looks page/section-specific, measure the same element across every
page/section first before patching the one that was reported. Most drift traces back to a shared
component or foundation rule (e.g. a shared wrapper's `items-end` bottom-aligning a row of
columns, which only looks wrong where one column's content happens to be short) rather than a
truly page-specific issue. Fix the shared rule once; don't add a per-page override that papers
over it.
