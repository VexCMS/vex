# www design lessons — manual checklist

This verifies the `design-to-code` skill and its dev-spec/implement wiring, a docs-only change.
No app, no deployment, no dev server.

## Setup
- None. All checks are file reads; `harness doctor` is the only command run.

## Checks

| #  | Area | Steps | Expected | Agent |
| -- | ---- | ----- | -------- | ----- |
| 1  | Skill frontmatter | Read `.agent/skills/design-to-code/SKILL.md` frontmatter | `name: design-to-code`; description lists trigger phrases ("design port", "turn this design into blocks", "design-to-code") | ✅ |
| 2  | Reference routing | Read SKILL.md's "When to load which reference" table | Each of the 5 reference files is reachable from a stated phase/trigger | ✅ |
| 3  | Generic-only content | `grep -riE "vexcms\.dev\|CH01\|field explorer\|roadmap"` across `.agent/skills/design-to-code/` | No matches (ran this session — none found) | ✅ |
| 4  | Field-ownership protocol | Read `references/field-ownership.md` | States rules-first protocol: agent proposes owner per item, developer corrects exceptions, never a blank per-item table | ✅ |
| 5  | dev-spec pointer gating | Read `.agent/skills/dev-spec/SKILL.md` step 1 and `references/interview.md` Phase 2 | Both pointers are conditioned on "design port" work, not unconditional | ✅ |
| 6  | implement pointer gating | Read `.agent/skills/implement/SKILL.md` step 2b | Pointer conditioned on "The group implements a design port"; animation reference further conditioned on "animates or loops" | ✅ |
| 7  | Backlog entry | Read `.agent/docs/product/backlog.md` `## Lessons: design-to-code + block-field ownership` | Has a new **Shipped.** line pointing at `.agent/skills/design-to-code/`; original What/Why/Lift/Blocked-by/Detail text untouched | ✅ |
| 8  | harness doctor | `harness doctor` | 0 🔴 errors (pre-existing ⚠️/ℹ️ rows unrelated to this spec are fine) | ✅ |

## Not covered
- Whether the skill's trigger phrases actually fire correctly for an agent mid-session — only
  confirmable on the next real design-port task, not in this docs-only spec.
- Whether every lesson is phrased ideally for a project very different from vexcms — reviewed for
  genericness here, but true portability is proven only by a future non-vexcms design port.

## Results
- 2026-12-17, LessonsSpec: all 8 rows ✅. No ❌.
