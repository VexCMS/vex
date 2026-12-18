---
status: done
spec_id: 2026-12-17-www-design-lessons
touches: []
prompt_version: 1
---

# 2026-12-17-www-design-lessons — Tasks

## Step 1 — Author the design-to-code skill [agent]
Why: The lessons from both design-to-code passes (`2026-12-15-www-redesign`,
`2026-12-16-control-room`) plus this session's additional corrections are scattered across
backlog notes and session memory; a standalone skill makes them loadable on the next design port
instead of re-discovered.
Verify: every reference file passes a generic-only read (no vexcms.dev section/page names, no
copy, no prescriptive px values) and `field-ownership.md` states the rules-first protocol
(propose owner per item, developer corrects exceptions).
- [x] `.agent/skills/design-to-code/SKILL.md`
- [x] `.agent/skills/design-to-code/references/field-ownership.md`
- [x] `.agent/skills/design-to-code/references/fidelity-gates.md`
- [x] `.agent/skills/design-to-code/references/animation.md`
- [x] `.agent/skills/design-to-code/references/typing.md`
- [x] `.agent/skills/design-to-code/references/process.md`

## Step 2 — Wire pointers + close the backlog entry [agent]
Why: Without a hook in dev-spec/implement the new skill never loads on the next design port, and
the backlog's open lessons entry would otherwise look unaddressed.
Verify: `grep -rn design-to-code .agent/skills/dev-spec .agent/skills/implement` shows the new
pointers; backlog entry carries a "Shipped." line pointing at the new skill without deleting its
Detail block.
- [x] `.agent/skills/dev-spec/SKILL.md` (step 1 — load design-to-code on design-port work)
- [x] `.agent/skills/dev-spec/references/interview.md` (Phase 2 — rules-first field-ownership
      step)
- [x] `.agent/skills/implement/SKILL.md` (step 2b — load fidelity-gates/animation on design-port
      groups)
- [x] `.agent/docs/product/backlog.md` (`## Lessons: design-to-code + block-field ownership`
      entry)

## Step 3 — Manual checklist [agent]
Why: Confirms the skill reads correctly end to end and the pointers actually fire before this
spec is marked done.
Verify: `manual-checklist.md` exists with rows covering: SKILL.md frontmatter triggers a design
port correctly, each reference loads from its pointed-to skill step, the rules-first
field-ownership wording matches the developer's chosen interview style, and `harness doctor`
still reports 0 errors.
- [x] `.agent/docs/specs/2026-12-17-www-design-lessons/manual-checklist.md`
