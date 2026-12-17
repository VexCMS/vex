---
name: design-to-code
description: Load this when a task ports a design (a Figma/mockup file, a reference screenshot
  set, a redesign brief) into working code — blocks, components, or admin surfaces. Triggers on
  "turn this design into blocks", "design port", "implement this mockup", "design-to-code",
  "build this from the design". Captures the generic method and failure modes found across every
  prior design-port pass: field ownership, fidelity verification, animation/interaction, block
  typing, and process.
---

# Design-to-Code

Lessons from running design-to-code passes to completion, generalized past any one project. Every
rule here is project-agnostic — none of it names a specific app, page, or pixel value as a
requirement. Load the reference file(s) for the phase you're in; don't read all of them up front
unless the task spans every phase.

## When to load which reference

- Defining what becomes an editable field vs. hardcoded/demo component data (interview or spec
  time) → `references/field-ownership.md`.
- Measuring whether the built UI matches the design (any point you'd screenshot-compare) →
  `references/fidelity-gates.md`.
- The design includes motion, loops, typing effects, or live/coupled panels →
  `references/animation.md`.
- Writing or reviewing block component props / a block registry → `references/typing.md`.
- Splitting work across workers, ordering fixes, or debugging a "looks wrong on one page only"
  report → `references/process.md`.

## Overview

A design port turns a static reference (mockup, screenshot, Figma export) into a working,
editable implementation. The recurring failure isn't missing a pixel — it's three category
errors that repeat across every pass:

1. **Field ownership gets decided too late or too loosely.** Demo/sample/illustrative data ends
   up editable (bloating the schema with knobs nobody should touch), or real editable copy ends
   up hardcoded in a component. Decide ownership explicitly, per data item, before building.
2. **"Looks right" gets confirmed by the wrong kind of check.** A measured box dimension can
   match while the actual rendered result still looks wrong (ink vs. box, baseline vs. box-edge,
   a shared tab producing noise). Verification must include an actual eyeballed screenshot, not
   only numbers.
3. **Behavior and feel get skipped because only static layout was gated.** Animation timing,
   loading-state parity, and interactive-demo correctness are real fidelity requirements, not
   polish — they need their own checks, not just a height/width diff.

Read `references/field-ownership.md` and `references/fidelity-gates.md` for any design port;
add `animation.md` when anything moves or loops, `typing.md` when writing block components,
`process.md` when more than one worker touches the port.
