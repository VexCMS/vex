# VexCMS marketing site redesign: "Live Wire"

This is a design reference for redesigning `apps/www` (Next.js + Tailwind + shadcn,
pages built from Vex blocks in `src/vexcms/blocks/*`). It is **not** production code.
It is one static page with the direction, the compositions and the block specs, built
from real markup so the layouts, breakpoints and demos can be read straight out of the source.

Open `redesign.html` in a browser. `field-manual.html` is the alternative skin (Field Manual + Live), kept for reference only: Live Wire is the direction. The toolbar at the top switches the theme
(dark/light), motion (on/reduced) and zoom.

## Files

| File | What it holds |
| --- | --- |
| `redesign.html` | The document: 00 Audit, 01 Section order, 02 Direction, 03 Concepts, 04 Pages, 05 Block specs, 06 Field checklist |
| `redesign.css` | Tokens (DB tokens + derived tokens), every component's styles, container-query breakpoints, motion rules |
| `redesign.js` | Every composition (`home()`, `features()`, `roadmap()`, `founding()`, `services()`), the copy, and the demo engines (`Pipeline`, `FieldExplorer`, `Table`) |
| `field-manual.html` · `field-manual.css` | The Field Manual + Live skin (uses the same `redesign.js` builders `fmHome()`, `fmFeatures()`) |
| `assets/` | Screenshots of the live site used in the audit, the logo and favicon SVGs |
| `assets/admin-reference/` | The live admin, for drawing admin UI |
| `FIELD-RENDERS.md` | Every field type's config and admin render, traced to source |

## Decisions so far (from the owner)

Three rounds of feedback are applied. The page's **R3 / Changes** section is current; R2 is kept
for the record, and R3 wins wherever they differ.

1. **No ribbons, no highlighted words, no inverse sections.** Headings are plain (no `<mark>`, no
   `==phrase==` syntax). Bands use the page's own theme (`tone: default | band`).
2. **Background = a quiet shader** behind the hero only, plus a faint static frame on the founding
   offer. The owner builds it as a React Three Fiber component with his own GLSL. Section 02 ›
   *Background: a quiet shader* specifies the look, colours (uniforms read from the computed CSS
   variables), masks, pause rules, still frame and cost. Concepts: **1 Reactive field
   (recommended)**, 2 Molten field, 3 Infinite plane. **Not picked yet.** The home hero runs
   concept 1 as a 2D stand-in (`HeroField` / `drawReactive`) as a motion reference only.
3. **Home hero media = the config → schema → admin demo** (`pipeline()` / `Pipeline`, a live
   CodeShowcase joined under the hero). It fires `vx-demo` while it types; the shader ripples
   0.8 s after it rests, so they take turns. **There is no recorded video and no live-preview demo.**
4. **No collaborative-editing features anywhere on the site** (presence avatars, cursors, "Dana is
   editing", other editors). They aren't shipped and may become a paid tier. The Features live
   table shows a live subscription only.
5. **Install row = the live site's dropdown** (`InstallCommand.tsx`: npm, pnpm, yarn, bun, deno,
   with every command stacked in one grid cell so nothing resizes). Hero and CTA share one choice,
   restored from `localStorage` after hydration (text-only change, page stays prerendered).
6. **Copy rules** (02 › *Voice and copy rules*): "Vex" in prose; "the Local API"; access is
   enforced by the Local API on every call; code samples are `import { find } from "./vex"` /
   `find({ ctx, collection: "posts" })` with no `config`; talk about the user's app, not "a CMS";
   commands and identifiers are inline code (those fields become richtext with only `code` and
   `link` marks). 06 › *Seed copy changes* lists the strings to change in `convex/seed.ts`.
7. **Home**: hero (shader + config demo) → stats → "One config. Your entire backend." (Local API
   rows) → Under the hood (band) → FAQ (the owner's 7) → CTA (explore the admin, install, terminal).
   Each point appears once (01 › *Each point, once*).
8. **Features**: "Everything you get from one config."; field explorer shows the config and the
   admin field it renders for every type; "Build tools for your clients"; "What's included today".
9. **Roadmap**: "What's shipped, and what's coming"; phases 1–3 under "Next, in order"; the rest
   under "Later, in no particular order" with a GitHub Discussions link to vote and suggest.
10. **Phones**: under 768px, FAQs (Home, Founding, Services), the roadmap groups and multi-group
    ledgers ("What's included today") are dropdowns. Each is a `<details>` rendered open, and an
    inline pre-paint script closes it on phones (`data-mob-open` ones stay open), so there is no
    layout shift and answers stay in the HTML. On desktop the summary is inert. The config demo is
    one fixed-height tabbed stage under 1024px.
11. **Services**: the hero is for any web app (internal or external) built on Convex and Vex and
    handed over with an admin panel, priced by complexity, with only a contact button. The
    fixed-price marketing-site package stays below.

## Round 4: match the real product

The page's **R4 / Changes** section records round 4; the open `[ASSUMED]` items are now in **R5 / Changes**, for the owner
to confirm.

- **Sources of truth for anything admin-shaped:** `FIELD-RENDERS.md` (each field type's config
  and render, traced to `packages/core` / `packages/react` source) and
  `assets/admin-reference/*.jpg` (the live admin at vexcms.dev/admin, viewed anonymously
  2026-12-14). The brief's own copies weren't in the upload, so these were rebuilt the same way.
  Where the brief and the source disagreed, the source won (relationship = "Select / Create
  <Label>"; number = native stepper on hover; list Search/sort only on collections that have it).
- **Admin drawings:** the hero demo pane is the real edit form (header row: `Edit Post - <title>` ·
  ⋮ · Draft (outline) · Preview · Save Draft · Publish · Cancel · Delete; red `*`; plain checkbox;
  upload row with ALT; numbered array rows). The Features table is the live Pages list. Field
  explorer entries follow `FIELD-RENDERS.md`.
- **Hero config has labels**: an unlabelled field shows its raw key in the admin
  (`label || name`).
- **Header:** Features · Roadmap · Docs | Sign in · GitHub · Get started · **Admin** (outline,
  gear, read-only `/admin`). No "Live admin", no live dot.
- **Footer:** real links only; the four groups are a NEW `groups` field; GitHub and Sponsor are
  icons from `socialLinks`.
- **Founding:** signed out → "Sign in to buy". All ten states are in `foundingStates()`. Every
  LAWYER REVIEW string is word for word. Don't paraphrase legal copy anywhere.
- **Services:** the payment and sign-off text is word for word (VexCMS LLC, Stripe, Paddle).
- **Phones:** add dropdowns for the Payload comparison rows and the footer groups (same
  `<details>` pattern). "Why Convex →" is a link inside the CTA lead.
- **Concept C is withdrawn.** There is no collaboration UI anywhere.

## Round 5: interactive demos and a copy pass

- **Hero demo validity.** The authored file compiles at every frame: it starts complete
  (`slug`, `admin: { useAsTitle: "title" }`, empty `fields: { }`, closers present). Each field
  is typed as one whole line and then saved ("✓ Saved", `vex dev · regenerated in NN ms`).
  The generated schema and the form only change after a save. The schema pane starts with the
  CLI's exact header and imports; `.index("by_slug", ["slug"])` appears once `slug` exists.
  The form shows only fields that exist, in a fixed-height pane that scrolls inside itself.
  No drafts: the header is ⋮ · Save · Cancel · Delete.
- **Hand-off.** When playback ends or is paused, the admin pane becomes the live form and Pause
  becomes "Try the form". In the app, build that pane from the real `@vexcms/react` form,
  fed `adminSample`. Page state only; the block ships no write path.
- **Field explorer is interactive.** Each type renders the real input and works: date picker
  with time, colour popover, select/radio, array operations, media and relationship pickers on
  bundled sample data, block picker, richtext toolbar, JSON editor, key/value rows. "Reset" and
  "Try it. Nothing here is saved." in the stage header. Focus, open, filled and error states.
  Popovers and dialogs go in an overlay layer over a reserved-height stage; on phones dialogs
  are full screen and popovers are bottom sheets (viewport-fixed in the app). Everything is
  keyboard-reachable, with focus held in dialogs, Esc to close, and focus returned to the trigger.
- **Live list (features).** The real list components, fed sample rows bundled with the block.
  No write path; row menus, Save view and New are inert.
- **Copy.** "Vex" in prose ("VexCMS" in the logo, titles, metadata, first mention, legal text,
  package names). No not-X-but-Y contrasts or dash-chained sentences; headings say what's in the
  section. Owner-approved copy, legal strings and code are untouched. The full list is in
  the R5 section of `redesign.html`.
- **Roadmap and founding.** The lead matches the layout (phases 1–3 next, phase 4 brownfield,
  votes order phase 5 onward). Member-active heading: "You're a founding member. Thank you."
- **Follow-up:** FAQs are closed accordions at every width (the phone design everywhere).
  The footer's "This page is a Vex document" line is gone. The CTA terminal adds the frontend
  deploy (`npx vercel --prod`, or any Next.js host with `CONVEX_DEPLOY_KEY`), since
  `npx convex deploy` alone doesn't put the site or `/admin` on a domain.
- **Still [ASSUMED]:** admin at 390 px; the "Untitled" header before a title exists; the
  "Do I need an account?" answer; the validation messages not found in source (URL, JSON,
  colour, 64 KB); Create Author shown disabled in the demo; overlays drawn inside the stage.

## How to port it

The block architecture stays: each section is one block with a `config.ts` and a renderer,
and every visible string is a field. Section 05 of the HTML maps each block's existing
fields to what they render, with **NEW** marking what to add. Section 06 is the same list
as a checklist.

Suggested order:

1. **Tokens.** Add the derived tokens from `redesign.css` (`--hairline-strong`, `--code`,
   `--live`, `--mark`, `--syn-*`) to `src/app/globals.css` as `@theme` tokens computed with
   `color-mix()` from the existing DB tokens. Never store them in the themes collection, and
   use no literal colours in renderers.
2. **Shared section fields.** Add a `sectionFields()` helper with `tone` (default · band),
   `joinPrevious` and `anchorId`. No heading highlight syntax and no inverse tone.
3. **Restyle the existing blocks** with the field additions in section 06.
4. **New blocks:** `live_demo` (table), `field_explorer`, `comparison`, `offer`. Retire `how_it_works`
   into `cta.steps` with a seed migration.
5. **Re-seed** Home in the proposed order: Hero (shader) → CodeShowcase (live, joined) → Stats (inline,
   joined) → Features "One config" (flat rows) → Under the hood (band) → FAQ (open, 7) → CTA (install + steps).

## Hard constraints to keep

- **Zero layout shift.** Server-render the *settled* state of every demo. Playback rewinds it
  with `clip-path` and `opacity` only, inside boxes that never change size (fixed-height
  panes that scroll inside themselves; overlays in a layer above a reserved-height stage). Reserve width for live numbers (`tabular-nums`, `min-width` in `ch`).
- **The LCP heading never animates.** Drop today's per-word blur (`TextEffect` / `reveal.module.css`).
  `lighthouserc.cjs` already names it as the performance risk on `/`.
- **Motion.** Animate only `transform`, `opacity` and `clip-path`. Start a demo when it is
  35% in view, after 1.2 s; stop it off-screen. Every demo that moves gets a visible Pause (WCAG 2.2.2).
  Under `prefers-reduced-motion`, show the settled state with no autoplay. Load the demos as
  client islands after hydration.
- **axe at 1.0.** Use real `<button>`/`<input>`/`<label>` in demos, one text description per
  demo figure, `aria-live="off"` on status lines, and focus rings on `--ring`.
- **Breakpoints** are mobile-first: 480 · 768 · 1024 · 1280. The reference uses container
  queries on the artboard; in the app these become normal Tailwind breakpoints
  (`sm`/`md`/`lg`/`xl` at those widths).

## What is sample data

The seat count (13 of 30), names and initials (@ianyimi, Sam Rivera), sample images and authors, latencies, revision numbers and the field explorer's preview values are made up for the mockups. All other copy is from
the live site or `apps/www/convex/seed.ts`. The field explorer and the hero form
render the real, interactive inputs from `@vexcms/react` with bundled sample data (images,
authors, blocks), page-only state and no write path, rather than the hand-drawn inputs here.
