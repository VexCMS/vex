# VexCMS brand, v2: Control Room

This is the source of truth for how Vex looks, sounds and moves from round 6 on. The marketing site, the admin panel, the docs, the scaffolded templates, release posts and the agent harness all read from it. If something here conflicts with an older doc, this one wins.

Visual reference: the **Brand v2** and **Control Room** pages in the design canvas (`brand.html`, `mission-control.html`, vendored read-only under `.agent/docs/specs/2026-12-16-control-room/design/`).

## 1. Essence

**Mission control for your content.**

Vex puts the developer at the controls. The content model is code in their repo. It runs inside their own backend, and the admin panel is a route on their own domain. When a project is ready to scale, nothing about it is rented or hidden: every part has a readout and a switch the developer owns.

The look is a well-run control room: calm, exact, and everything visible is live. It is an operations manual laid out as a console wall.

### Principles

1. **You hold the controls.** Copy and visuals point back to the developer's own system (their config, backend, domain and auth), never to a service they depend on.
2. **Everything has a readout.** Show state instead of describing it: "regenerated in 38 ms", "7 rows · live", a lit LED. Numbers beat adjectives.
3. **Calm under load.** Motion explains a step or reports a change, then stops. Loops hold long enough to read. A busy table never flashes a whole row.

## 2. Name and voice

- "Vex" in prose. "VexCMS" only in the logo, titles and metadata, the first mention on a page, legal text and package names.
- Say "the Local API", and "your app" or "your project".
- Convex is a **backend**, never "a database". Other content systems need a **separate backend**, never "a second database".
- Verbs are operational and literal: write, save, generate, deploy, run, hand over. Say what happens on screen.
- No hype and no superlatives. Prefer a measured value to praise.
- No not-X-but-Y contrasts, and no sentences chained with dashes.
- Headings say what the section contains. No staged questions or teasers.
- The theme lives in the design, not in puns. Don't write "Houston", "blast off", "T-minus", "mission-critical", "launch your rocket" or similar.
- Uppercase is only for chrome labels: PROC numbers, CH tags, status words, table headers. Never use it for sentences.
- Legal strings and strings marked `LAWYER REVIEW` are never rewritten for voice.

### Hero line

- **Chosen: "Mission control for your content."** Use it as the home hero heading, the footer tagline and the first sentence of the site description. It works for any backend. The lead under it keeps naming Convex for as long as Convex is the only backend.
- The previous line, "The content backend for everything Convex.", is retired.

## 3. Symbol and wordmark

**Final: the Trace and the Key with a flat tip, and the Trace wordmark.** The files, exact geometry, colour rules, and favicon and roll-out steps are in the `vexcms-brand-assets` folder (its README). Earlier versions, including the round-tipped Trace and the live-text header/footer lockup, are retired.

- **Trace** (main symbol): the V drawn as one circuit trace, flat in, down into the V, flat out, with the bottom cut flat. No curves. It goes in the wordmark, the collapsed admin sidebar and the docs.
- **Key** (favicon, app icon, avatar): the same trace cut through a square tile, like a lit console key.
- **Wordmark:** the Trace is the V of "VexCMS", and the largest letter. "ex" (Archivo 875, width 112.5, outlined) sits on the V's baseline and tucks under its shoulder. "CMS" is raised like an exponent: top-aligned with the V, with its baseline on the top of "ex". "ex" takes the text colour; the V and "CMS" are ember. It's an outlined SVG, not live text, so it renders identically everywhere; it replaces the mark-plus-text lockup in the header and footer. Only on light and dark backgrounds, never on an ember fill.
- **Colour:** ember only (`--primary`, or the fixed `#D35413`, `#BD3E00` on light, `#F07040` on dark), plus the text colour for "ex". No gradients, outlines, shadows, rotation or stretching.
- **Motion:** the Trace may reveal itself once, left to right (a clip-path wipe, 1.2 s), on splash or loading screens. It's a filled shape now, so no stroke-dashoffset.
- **Before it ships:** trademark-search the marks and the wordmark.

## 4. Colour: Control × Ember

- Ember stays exactly as it is:
  - light: `oklch(54% 0.175 42)`
  - dark: `oklch(72% 0.175 50)`
- The neutrals take a faint cool tint (hue 255, chroma under 0.013), so the ember reads like a lamp on a console.
- It ships as a new theme preset, **"Control × Ember"** (`design/brand/theme-preset.ts`), and becomes the default. "Stark × Ember" stays available.
- The full token values are in `design/brand/globals.css` (`:root` and `.dark`).
- Ember is for state only: LEDs, the typing caret, focus rings and primary buttons. It is never used to highlight words in prose and never fills a section.
- Computed console tokens are never stored in a theme record:
  - `--color-led-off`
  - `--color-led-on`
  - `--color-panel`
  - `--color-rail`

## 5. Type

| Face | Role | Settings |
|---|---|---|
| **Archivo** | Headlines (h1, h2), big readout numbers, the wordmark, admin list and edit titles | wdth 108, wght 650–700, tracking −0.03 to −0.035em |
| **Martian Mono** | Chrome labels (PROC, CH tags, status, table headers, field-group legends, sidebar group titles), the telemetry rail, live readouts | wdth 87.5, wght 500, uppercase, +0.08em, 9.5–10.5 px; ligatures off |
| **Geist** | Body, buttons, inputs, every admin value | unchanged |
| **Geist Mono** | Code panes and code fields | unchanged; Martian is too wide for code |

- All four fonts are OFL-1.1.
- Archivo and Martian Mono are vendored and loaded with `next/font/local` (`design/brand/fonts.ts` explains why and where the files come from).
- Archivo's tabular figures aren't documented, so keep live numbers in Martian Mono.

## 6. The console parts

| Part | What it is | Rule |
|---|---|---|
| Procedure header | `PROC 01 · YOUR CONFIG` followed by a rule to the edge | Replaces the eyebrow. Numbered in page order. The launch block uses `PROC ∎`. |
| Channel tag | `CH 04` in a 1 px box | Numbers each panel on a page, in order. |
| LED | A 7 px square: off is `--color-led-off`, on is ember with a 3 px ring | Always paired with a word. Never round. |
| Telemetry rail | A 38 px strip under the header | Home: live demo state, last save, schema time, then the facts. Other pages: a procedure index. Fixed widths; values in tabular figures. |
| Readout | A label in Martian Mono over a big number in Archivo | Counts only things that are true (lines written vs generated). |
| Reel | A panel of code that types itself | The first paint is the finished file. Plays when 40% of it is visible. Pause is the only control. Settles under reduced motion. Fixed height; scrolls inside. |
| Checklist | A list of points, each with its own Lucide icon | No ticked boxes. |
| Status board | Grid cells with an LED and a state word ("on by default", "shipped") | The label carries the meaning; the colour doesn't. |

## 7. Motion

- **Demos loop with a hold.** They play, hold the finished state for 6.5 s, rewind, and play again. Using a demo's form stops its loop.
- **Rewinds never cut.** Added lines fade (320 ms), then close up (420 ms) so the brackets come back together.
- **Telemetry may flash.** Rail values and readouts swap instantly with a short flash. Prose and panels never flash.
- **Typing** is a clip reveal at 22–24 ms per character, one whole line at a time, so the code is valid at every frame.
- **Change pulses are per cell**, never per row (an admin backlog item, opt-in).
- **Reduced motion** shows the finished state, with no loops, typing or pulses.
- Everything that moves has Pause (WCAG 2.2.2). There is no layout shift: only opacity, clip-path and max-height change, inside fixed boxes.

## 8. Admin panel

The full pass is screen by screen in `design/reference/admin.html` (vendored); the round-6 prompt (Part E) lists every change. In short:

The admin keeps its layout, and the brand reaches it through tokens and label styles:

1. The connection status becomes a square LED plus a Martian Mono label: CONNECTED (lit), RECONNECTING (blinks at 1 Hz, steady under reduced motion), OFFLINE (unlit).
2. Table headers, field-group legends and sidebar group titles use `type-label`. Field labels and values stay in Geist.
3. List and edit titles use Archivo. The list count becomes a tag: "7 rows · live".
4. Numeric and date cells use tabular figures.
5. "Control × Ember" is the default theme.
6. A per-cell change pulse is on the backlog: opt-in and off by default (see the round-6 prompt).

## 9. Accessibility

- WCAG 2.2 AA, plus the AAA focus indicator (2.4.13) everywhere.
- Ember on the new neutrals keeps the same contrast as today, because ember is unchanged and the neutrals moved by under 1% lightness. Re-run axe and Lighthouse on every page after the switch anyway.
- LEDs never carry meaning alone; there is always a word.
- Every loop and animation has Pause and respects reduced motion.

Part E (the admin implementation pass) is a separate, later spec (backlog: "Control Room admin pass").
