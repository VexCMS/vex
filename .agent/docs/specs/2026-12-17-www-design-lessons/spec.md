---
status: done
spec_id: 2026-12-17-www-design-lessons
touches: [".agent/skills/design-to-code/**", ".agent/skills/dev-spec/SKILL.md", ".agent/skills/dev-spec/references/interview.md", ".agent/skills/implement/SKILL.md", ".agent/docs/product/backlog.md"]
prompt_version: 1
---

# 2026-12-17-www-design-lessons — Spec

## Overview

Two design-to-code passes (`2026-12-15-www-redesign`, `2026-12-16-control-room`) plus this
session's additional developer corrections surfaced the same handful of failure modes: field
ownership decided too late, fidelity measured by the wrong method, animation/loading behavior
skipped by a layout-only gate, block typing left half-converted, and process gaps (shared-tab
noise, foundation-vs-per-block ordering). This spec captures those lessons, generalized past any
one project, as a standalone agent skill the dev-spec and implement skills load whenever the work
is a design port — so the next port starts from the method instead of re-discovering it.

## Design Decisions

1. **Standalone skill, not a lessons doc.** Lessons live in a new `.agent/skills/design-to-code/`
   skill (SKILL.md + `references/`), not a backlog doc or an addendum inside dev-spec/implement —
   it is released publicly post-0.1.0 and needs to stand alone. dev-spec and implement each get a
   small pointer edit that loads it on design-port work, mirroring how they already point at
   `shared-references/cascade-checks.md` and other cross-skill references.
2. **Rules-first field-ownership interview, not a blank table.** The agent proposes an owner
   (field / computed / component-owned) per data item from the skill's heuristics; the developer
   only corrects exceptions. This replaces the originally-sketched "one row per data item, blank
   owner column" interview style from `2026-12-16-control-room`'s Design Decision 4 — it was
   accurate for that pass but slower than necessary; proposing first and asking for exceptions is
   faster for both sides and still catches the real risk (an ownership knob slipping through
   unchallenged).
3. **All five scope areas in one skill.** Field ownership, fidelity method, animation/interaction,
   block typing, and process are split into separate reference files under one skill rather than
   five standalone skills — they are read together on most design ports and share the same
   trigger condition.
4. **Generic-only content rule.** Every lesson in the skill is phrased so it applies to any user
   project: no vexcms.dev section/page names, no actual copy, no specific pixel values stated as
   requirements, no ticker/hero-specific rules. Anonymized illustrations ("a hero demo pane", "a
   seat-count line") are allowed as examples of a category, never as a prescription. This was
   checked against the full backlog seed list and this session's additions; items that were
   irreducibly project-specific (e.g. a named component's exact prop) were generalized or dropped
   — see the spec presentation's excluded-lessons list.
5. **Spec then implement in the same run.** This is a docs-only change (no app code, no git
   commands, no dev servers) — low risk to batch into one pass.

## Out of Scope

- Any change to `apps/www`, `apps/test`, admin package code, or `create-vexcms` templates.
- Retroactively rewriting `2026-12-15-www-redesign` or `2026-12-16-control-room`'s own spec files.
- A fifth standalone skill per scope area (Design Decision 3).
- Git operations of any kind.

## Edge cases

- **Developer reads the field-ownership heuristics and finds them too strict (a legitimate
  author-switchable variant exists).** Wrong implementation: the skill bans all `mode`/`variant`
  fields outright. Check: `field-ownership.md`'s heuristic explicitly carves out "unless the
  design itself gives the author a real choice between rendered alternatives" — a true
  author-facing variant stays a field.
- **A design port has no animation at all.** Wrong implementation: the loader always reads
  `animation.md` regardless. Check: SKILL.md's "When to load which reference" table gates
  `animation.md` on "the design includes motion, loops, typing effects, or live/coupled panels" —
  a static port skips it.
- **A reference file accidentally cites a www-specific detail (section name, copy, a literal px
  value as a rule).** Wrong implementation: nobody re-reads the five reference files against the
  generic-only rule before presenting. Check: Implementation Step 1 and the manual checklist both
  require an explicit generic-only pass over every reference file; the result's file list reports
  any lesson judged too www-specific and excluded, so the developer can double-check the filter.
- **dev-spec's existing Phase 2 question style conflicts with the new rules-first protocol for
  non-design-port specs.** Wrong implementation: the rules-first step runs on every spec, not only
  design ports. Check: the Phase 2 addition is gated behind "Design port (porting a mockup/design
  reference into blocks or components)?" — ordinary specs skip it entirely.
- **implement's pointer to fidelity-gates/animation fires even on non-design-port groups**, adding
  noise to every implementation run. Check: the implement SKILL.md edit gates the load behind "The
  group implements a design port" — a backend-only or non-visual group does not load it.

## Implementation

### Step 1 — Author the design-to-code skill [agent]

#### .agent/skills/design-to-code/SKILL.md
Frontmatter `name: design-to-code`; description carries the trigger phrases ("design port", "turn
this design into blocks", "design-to-code", "implement this mockup"); body has an overview of the
three recurring failure categories (field ownership decided too late, wrong verification method,
behavior/feel skipped by layout-only gates) and a "When to load which reference" table routing to
each of the five reference files by phase of work. Full content as written to the repository in
this run (see the file itself — reproduced below for the spec record):

```markdown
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
```

#### .agent/skills/design-to-code/references/field-ownership.md
Heuristics table (editable copy → field; demo/sample/illustrative data → component-owned, never a
field; never a mode/variant/show*/tone knob unless the design itself gives a real
author-switchable alternative; computed/derived display values are never fields; reorder/selection
state must flow from the field value's own order) plus the rules-first interview protocol (propose
owner per item from the heuristics, batch proposals, developer corrects only exceptions, record
final decisions in spec.md's Design Decisions). Full content as written to the repository in this
run.

#### .agent/skills/design-to-code/references/fidelity-gates.md
Per-section screenshot gate (both-direction height/offset comparison); ink gap vs. box gap
(equalize visible ink, not CSS margin, compensate with em-scaled adjustment); eyeball-the-real-
screenshot rule; isolated measurement tabs; verify at the developer's real window size plus
content-driven layout over fixed breakpoints; loading/SSR/skeleton parity (common-case default,
reserved settled height, legitimate real-data exception); design-truth-vs-code-truth; shared-
component-first diagnosis. Full content as written to the repository in this run.

#### .agent/skills/design-to-code/references/animation.md
CLS via FLIP not box collapse; fades that read as instant despite "working" computed style
(sample the curve over time); rewind/reset must fade every element uniformly; caret/typing effects
track the text not the container; coupled panels verified over a full loop; pacing must be
readable; interactive demos need loading/skeleton parity too (real field behavior, disabled dead
controls, reserved tallest-state height); "compact" means whitespace, not content. Full content as
written to the repository in this run.

#### .agent/skills/design-to-code/references/typing.md
`BlockComponentProps<T>`-against-own-interface rule (no `as XBlock` casts); registry typed against
the project's full block union (`BlockComponents<PageBlock>` or equivalent, not
`Record<string, ComponentType<BlockComponentProps>>`); grep-the-whole-repo protocol for stragglers
after a conversion pass. Full content as written to the repository in this run.

#### .agent/skills/design-to-code/references/process.md
One block per section / one integrator for shared registry+seed files; fix shared foundations
before chasing per-block pixels; shared-component-first debugging; explicit UTC for all seed/test
dates; content-driven sizing over fixed breakpoints; "compact" means whitespace. Full content as
written to the repository in this run.

Done when: every reference file reads as a generic rule usable on any project — no vexcms.dev
section names, no literal copy, no pixel value stated as a requirement (anonymized illustrations
like "a hero demo pane" are fine). The most plausible wrong implementation is copying a backlog
bullet verbatim, which would carry a www-specific noun or number straight into the skill; the
check is a literal re-read of each file against that filter before presenting (also covered by the
manual checklist).
Verify: `grep -riE "vexcms\.dev|CH01|field explorer|hero|roadmap" .agent/skills/design-to-code` —
every match is either a generic common-noun use (e.g. "hero demo pane" as an anonymized example)
or absent.

### Step 2 — Wire pointers + close the backlog entry [agent]

#### .agent/skills/dev-spec/SKILL.md
1 edit — step 1 (Interview). Add, after the existing interview-load sentence: a check for
design-port work that also loads `.agent/skills/design-to-code/SKILL.md` and its
`field-ownership.md` + `fidelity-gates.md` references as part of the same step (not a separate
pass).

#### .agent/skills/dev-spec/references/interview.md
1 edit — Phase 2 (Shape). Add a bullet gated on "design port (porting a mockup/design reference
into blocks or components)?" that runs the rules-first field-ownership protocol from
`.agent/skills/design-to-code/references/field-ownership.md` and records the resulting decisions
in spec.md's Design Decisions.

#### .agent/skills/implement/SKILL.md
1 edit — step 2b (Explore). Add a check for design-port groups that loads
`.agent/skills/design-to-code/references/fidelity-gates.md`, and `animation.md` when the group
animates or loops, before building — these become the gates the group's own verification step
must satisfy.

#### .agent/docs/product/backlog.md
1 edit — the `## Lessons: design-to-code + block-field ownership` entry (~line 2396). Add a
**Shipped.** paragraph immediately under the heading, before the existing **What.** paragraph,
pointing at `.agent/skills/design-to-code/` and this spec. The existing Detail block, What/Why/
Lift/Blocked-by text stays — it's the record of why the work was done, not something to delete.

Done when: the pointer edits actually gate on design-port work rather than firing unconditionally
on every spec/implementation run (see Edge cases), and the backlog entry still contains its
original Detail block.
Verify: `grep -n "design-to-code" .agent/skills/dev-spec/SKILL.md .agent/skills/dev-spec/references/interview.md .agent/skills/implement/SKILL.md .agent/docs/product/backlog.md`
— one match in each of the first three files inside a conditional sentence, plus the backlog's new
Shipped. line.

### Step 3 — Manual checklist [agent]

#### .agent/docs/specs/2026-12-17-www-design-lessons/manual-checklist.md
Written at the end of implementation per `.agent/skills/dev-spec/references/manual-checklist.md`:
setup (none — docs-only, no servers), checks covering the SKILL.md frontmatter/trigger wording,
each reference file's generic-only content, the dev-spec and implement pointer edits firing only
on design-port work, and `harness doctor` reporting 0 errors; a Not covered section noting the
skill's real trigger accuracy can only be confirmed on the next actual design-port task, not in
this docs-only spec.

## Verification

Docs-only change: no build/test suite applies. `harness doctor` must report 0 errors after every
file lands. The spec's own `manual-checklist.md` (Step 3) is the developer's acceptance pass.
