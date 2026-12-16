# Humanizer — vexcms overrides

`SKILL.md` here is vendored unchanged from https://github.com/blader/humanizer (v5.0.0, MIT, see
`LICENSE`). Re-pull it from upstream rather than editing it. This file adapts it to vexcms and
**wins wherever the two disagree**.

## Precedence

1. `.agent/docs/standards/docs/voice-and-wording.md` (the VW log) is the house style guide. Humanizer
   §"Voice" says a writer's style overrides its patterns; the VW log is that style.
2. `public-copy.md` (`.agent/docs/specs/2026-11-06-public-presence/`) holds verbatim strings. A
   humanizer edit to one lands in `public-copy.md` first, then in every surface quoting it (VW-001).
3. Then `SKILL.md`.

## Never run on

- Launch posts and anything the developer writes for HN/PH (`launch-kit.md`,
  `launch-post-examples.md`, post drafts): lint only, never rewrite.
- The VW log, `anti-patterns.md`, `preferences.md`, specs, checklists and other `.agent/` files:
  format guides keep their exact shape.
- JSDoc / code comments in `packages/*/src` (follow `jsdoc-conventions.md`).
- Code blocks, inline code, commands, identifiers, paths, frontmatter keys, link targets, test
  fixtures.

## Patterns switched off or narrowed

- **§8 dashes and §19 bold labels:** keep the VW-010 shapes — a spaced em dash for a definition
  or aside, and `**Term** — Sentence.` list items. Only fix a dash that chains three or more
  clauses in one sentence, or bold used inside running prose for emphasis.
- **§20 headings:** sentence case per VW-006; reference headings (field names, option names,
  API signatures) stay as written.
- **§11 passive / compact labels:** UI-style labels in www blocks ("No API layer.") are fine.
- **§2 one-line closers:** www hero/section subtext may keep a short fragment the developer wrote.

## Vex-specific tells to fix

- Product name: "Vex" in prose; "VexCMS" only where the official name is needed (first mention on
  a page, titles, metadata, package/legal names) — VW-017.
- The user's app is "your project/app", not "your CMS" — VW-019.
- Server functions bound by `vexServerApi()` are the **Local API** — VW-020.
- Hype words (VW-004) and claims without a link (VW-008) count as §12/§13/§16 hits.

## Output

Per file: sections reviewed, sections skipped and why. No file touched when nothing needs changing.
