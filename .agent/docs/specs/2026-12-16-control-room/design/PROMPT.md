# Round 6: Control Room becomes the brand

You're working in the VexCMS monorepo (`apps/www` is the marketing site and the admin it hosts; `packages/*` are the published packages). The owner has picked the **Control Room** design as the direction for the site and for the brand as a whole. This round has five parts:

- the brand system
- the site rebuild
- the copy and order edits
- the demo behaviour
- the admin panel pass

It ends with two investigations and a backlog item. This file collects every direction given so far in round 6, including the follow-ups after the first package: the hero line, the Trace symbol refinements, the ticker, the pane scrollbars and minimum widths, and the full admin pass.

Before you start, read these, in this order:

1. `brand/BRAND.md`: the brand. It's the source of truth from now on, and other parts of the harness (docs, templates, skills, release posts) should read from it as well.
2. `reference/mission-control.html` + `mission-control.css` + `redesign.js` (`crHome()`, `crFeatures()`, `reel()`, `launchSeq()`, and the `Pipeline`, `Reel`, `Launch` and `Rail` engines). This is the reference implementation of the site. Open it in a browser and watch it run. Its "For the build" section has a "Behaviour the blocks must keep" table: every row there is a requirement.
3. `reference/brand.html`: the brand page (essence, voice, symbol candidates, Trace refinements, type, colour, console parts, motion, hero line, admin summary).
4. `reference/admin.html`: the admin pass, screen by screen, with the changes listed under each (Part E).
5. `brand/globals.css`, `brand/fonts.ts`, `brand/theme-preset.ts`: drop-in files. `brand/symbols/`: the symbol files.
6. `FIELD-RENDERS.md`, `admin-reference/` (screenshots of the live admin) and `history/README-rounds-1-5.md`. The rules from earlier rounds below still hold; the "Carried over" section after this list says which earlier decisions stand and which are replaced:
   - zero layout shift
   - axe + Lighthouse CI pass
   - light and dark from tokens
   - mobile first
   - Pause on anything that moves
   - reduced motion shows the finished state
   - all copy editable in the admin

Where the reference and the live code disagree about how the product works (field renders, CLI output, file paths), the code wins: fix the design to match, and list each case in your report.

## Carried over from rounds 1–5

These earlier decisions still stand. `history/README-rounds-1-5.md` has the detail.

- **Plain headings.** No ribbons, no highlighted words in headings, no inverse (dark-on-light flipped) sections.
- **The hero demo is the home hero media** (config → schema → admin). There is no recorded video and no live-preview demo.
- **No collaborative-editing UI anywhere:** no presence avatars, cursors or "X is editing". It isn't shipped and may become a paid tier.
- **Install row.**
  - It is the live site's dropdown: npm, pnpm, yarn, bun, deno, with every command stacked in one grid cell so nothing resizes.
  - The hero and the CTA share one choice, restored from `localStorage` after hydration.
- **The hero demo's code is valid at every frame.**
  - The file starts complete.
  - Each field is typed as one whole line and then saved.
  - The schema pane uses the CLI's exact header.
  - The schema and the form change only after a save.
  - There are no drafts in the demo header (⋮ · Save · Cancel · Delete).
- **The field explorer renders the real `@vexcms/react` inputs and is fully interactive.**
  - It uses bundled sample data.
  - It has a Reset button and the note "Try it. Nothing here is saved."
  - Popovers and dialogs sit in an overlay layer above a stage with a reserved height.
  - On phones, dialogs are full screen and popovers are bottom sheets.
  - Nothing it does is written anywhere.
- **The Features live list** uses the real list components fed sample rows, with no write path.
- **FAQs are closed accordions at every width** (Home, Founding, Services).
  - This replaces the round-3 rule that kept them open and static on desktop.
  - The roadmap groups and multi-group ledgers stay phone-only accordions.
- **Roadmap.**
  - Heading: "What's shipped, and what's coming".
  - Phases 1–3 under "Next, in order"; the rest under "Later, in no particular order", with the Discussions link to vote.
  - Lead and chip as written in the seed.
- **Founding.**
  - Every state of the checkout is drawn in `reference/live-wire-rounds-1-5.html` (section 04, founding states), from signed out ("Sign in to buy") to member active ("You're a founding member. Thank you.").
  - Legal and `LAWYER REVIEW` strings are word for word.
- **Services.**
  - The hero covers any web app on Convex and Vex, priced by complexity, with only a contact button.
  - The fixed-price marketing-site package stays below it.
  - The payment and sign-off text is word for word.
- **Hard constraints:**
  - zero layout shift;
  - the LCP heading never animates;
  - animate only `transform`, `opacity`, `clip-path` and (for rewinds) `max-height` inside fixed boxes;
  - axe at 1.0;
  - mobile-first breakpoints 480 · 768 · 1024 · 1280;
  - light and dark from tokens;
  - every editable string is a block field.

**Replaced in round 6.** Where an earlier round says otherwise, this file wins:

- The "Live Wire" skin is replaced by Control Room.
- The hero demo plays once and offers "Try the form" + Replay → it loops with a 6.5 s hold, and Pause/Play is its only control.
- Code samples import from `"./vex"` → the real Local API location (Part C, item 13).
- "second database" → "separate backend"; Convex is never "a database".
- The hero line → "Mission control for your content."
- Footer Project group order → Services before Founding.
- **The quiet hero shader.** The rounds 2–4 shader (React Three Fiber, "Reactive field") isn't part of the Control Room design. Ask the owner whether it stays behind the hero. Until then, don't build it.

---

## Part A: brand system

1. **Tokens.** Replace `apps/www/src/app/globals.css` with `brand/globals.css`, merging anything that changed on main since 2026-12-16 (every round-6 edit is marked `R6`). Tailwind v4 is configured in CSS, so this file *is* the Tailwind config; there is no `tailwind.config.*` to add.
   - It adds:
     - the Control × Ember neutrals
     - `--font-display` and `--font-label`
     - `--color-led-off`, `--color-led-on`, `--color-panel`, `--color-rail`
     - the utilities `type-label`, `type-readout`, `led`, `led-on`
     - `type-display`/`type-h2` in Archivo
     - the `.demo-rewindable` rewind and the opt-in `[data-cell-pulse]`
   - Update `viewport.themeColor` in `layout.tsx` to `#F2F3F5` (light) and `#08090C` (dark).
2. **Fonts.** Follow `brand/fonts.ts`:
   - vendor the Archivo and Martian Mono woff2 files (with their `OFL.txt`) into `apps/www/src/fonts/`;
   - load them with `next/font/local`;
   - add their `.variable` classes to `<html>` next to Geist.
   - Don't use `next/font/google`; `layout.tsx` explains why.
   - The admin package should read `--font-display` and `--font-label` with Geist fallbacks, so a project that doesn't load the brand fonts still renders correctly.
3. **Theme preset.** Add `CONTROL_EMBER` from `brand/theme-preset.ts` to the front of `THEME_PRESETS` in `apps/www/convex/seed.ts` and make it the active theme. Keep "Stark × Ember". Do the same for the theme presets that `create-vexcms` scaffolds.
4. **Symbol.** The owner likes the Trace and the Key, and wants the Trace inside the Key too. At today's angle and weight the Trace can read as a longhorn skull, so the Brand page tests a steeper angle and a thinner stroke separately (`brand/symbols/trace/`, preview in `preview.png`). The current suggestion, pending the owner's pick:
   - **T2** (`trace/t2-1-75.svg`: today's angle, 1.75 stroke) for the header lockup, the wordmark and the docs. If it still reads as horns, **C1** (`trace/c1-a1-1-75.svg`: slightly steeper, 1.75).
   - **K4** (`trace/k4-through-today-s-angle-1-75.svg`: the same trace cutting through a key tile) for the favicon, apple-touch icon, app icon and GitHub avatar.
   - The plain Key (`round-1/cand-06.svg`) stays available as an alternate. `round-1/` holds the first seven candidates and their notes.

   Build `BrandMark` so it takes a `variant` (`"trace" | "trace-key" | "key" | "legacy"`). Leave the default on `"legacy"` until the owner confirms the pick in the PR, then switch it. The key SVGs cut the trace out with a mask: give each inlined copy a unique mask id. Generate the PNG and ICO sizes from the chosen SVGs. Once the pick is confirmed, the Brand page's downloads list gets the new files. Note in the PR that the chosen marks need a trademark search.
5. **Harness.** Find every place in the repo and agent harness that encodes the old brand, and point it at `brand/BRAND.md`:
   - docs theme
   - scaffold templates
   - OG image generator
   - README badges and header
   - CLAUDE.md or skills that describe the design or voice

   List what you changed.

## Part B: rebuild the site in the Control Room design

- **Home and Features:** match `crHome()` and `crFeatures()`.
- **Roadmap, Founding, Services, Brand and Accessibility:** their content and layout are drawn in `reference/live-wire-rounds-1-5.html`; restyle them with the same parts (`BRAND.md` §6):
  - PROC headers in place of eyebrows
  - CH tags on panels
  - checklist icons
  - status boards for shipped lists
  - the launch sequence for every page that ends on the Scaffold CTA
- Keep the blocks. New or changed block fields:

| Piece | Block and fields |
|---|---|
| Telemetry rail | New `rail` block: `mode` (`demo` · `index`), `items[].label · value`. In `demo` mode it listens to the hero demo's save events; in `index` mode it links the page's procedures. |
| Procedure header | Shared `procNumber` · `procLabel` on every section block (replaces `eyebrow`; migrate the existing eyebrows into `procLabel`). |
| Channel tag | Shared `channel` (e.g. "CH 04") on blocks that render panels. |
| Hero extras | `code_showcase` gains `showTerminal` · `showReadout` (the `vex dev` terminal prints the CLI's real `[vex]` lines; the readout counts lines written vs generated). |
| Checklist | Existing row arrays gain `icon` (a Lucide icon name, validated against `lucide-react`). |
| Status board | Existing rows rendered with `variant: "board"` and a `stateLabel` ("on by default", "shipped"). |
| Reel | New `codeReel` block for codegen-style demos: `panes[].label · file · height`, `steps[]` (`pane · code · typed · insertAt · replaceAt · wait`), `loop`, `caption`. |
| Launch sequence | `cta.steps[]` gains `label`, plus a first step for the scaffold command that follows the package-manager picker. |

## Part C: copy and order edits

Apply these in `apps/www/convex/seed.ts` and anywhere the same strings are hard-coded. Run `seed:reinit` on the preview deployment afterwards. Don't touch `LAWYER REVIEW` strings, legal text or code samples, except where a code sample's path is wrong (item 13).

1. Home hero lead: "No API layer. No second database." → "No API layer. No separate backend."
2. FAQ "How is this different…" answer, replaced in full: "If you're building on Convex, every other option requires a separate backend to hold your content, forcing that content to give up Convex's real-time and scaling benefits. Vex keeps your content with your application data. Convex is the backend and your schema is code. Every read is a live subscription, not a request."
3. FAQ "I already use Payload…": "…Collections, globals, blocks and access rules carry over, and the comparison on /features maps each one." → "…Collections, globals, blocks and access rules carry over; see [the comparison](/features#comparison) for more."
4. FAQ "Is it production ready?": replace "The roadmap has what's left." with a link: [Roadmap](/roadmap).
5. FAQ "Which frameworks…": "Vote for it in the GitHub feature discussion to move it up the list." with the whole phrase linked → "Vote for it in [the feature discussion](https://github.com/VexCMS/vex/discussions/97) to move it up the list."
6. Footer: in the Project group, Services before Founding. Same order in the flat `links` list.
7. Features, field explorer heading: "Twenty field types, one helper each."
8. Features, live demo heading: "A panel you can hand to clients."
9. Features, live demo bullets:
   - Themes: "Themes live in Convex, so you can rebrand from the UI."
   - "One route" becomes label "Your routes", text "Mounted from a page and a layout in your app.", with both paths as code: `app/(vexcms)/admin/layout.tsx` and `app/(vexcms)/admin/[[...path]]/page.tsx`. Check the real file list in a fresh scaffold and use it.
10. Features, included ledger:
    - procedure label "Ready today" (was eyebrow "Everything else");
    - the Globals description: "`defineGlobal` singletons for site settings, headers, and footers. They use the same fields, forms, and access rules as a collection.";
    - the title "Database-driven themes" becomes "Themes in Convex".
11. Features, codegen lead: "Add fields to a collection and save. `vex dev` writes the columns, and an index when a field names one."
12. Features, comparison:
    - heading "A Payload-level DX";
    - `fromLabel` "Payload", `toLabel` "Vex";
    - the "Database adapter" note "Convex is the backend, the adapter and the cache."
13. The Local API location is inconsistent in the seed. The config ledger row says "created once in `convex/vex.ts`", while its code sample imports from `~/vexcms/api` and the comparison says "`src/vexcms/api.ts` with `vexServerApi()`". Check the code and make all three say the same true thing.
14. Features, access lead: "the narrowing happens in the database too" → "the narrowing happens inside Convex too".
15. Scaffold CTA lead: "Or explore the admin panel running this site." → "Or explore [/admin](/admin) running this site."
16. Roadmap, Live preview description still has a dash and a not-X-but-Y contrast. Make it: "Unsaved form state, streamed onto your real route, so the preview is your production page."
17. Brand page lead: "Use them unmodified — don't recolor, stretch, or add effects." → "Use them unmodified. Don't recolor, stretch, or add effects."
18. Hero line: the owner chose "Mission control for your content." Use it as the home hero heading, the footer tagline and `siteSettings.description`'s first sentence. The hero lead under it is unchanged and keeps naming Convex.
19. Search the whole repo (site, docs, README, package descriptions) for "second database", "a database" used about Convex, and "Convex is the database". Fix each one, and list them in your report.

## Part D: demo behaviour

1. **Hero CodeShowcase:**
   - **Looping.** It loops: plays, holds the finished state for 6.5 s, rewinds, plays again. The rail and terminal update with it.
   - **Rewind.** Added lines fade (320 ms), then close up (420 ms, `.demo-rewindable`), so the braces come back together. Admin form fields fade. There's no hard cut.
   - **Controls.** Remove the Try-the-form button and the replay button: **Pause/Play is the only control.** While the demo holds or is paused, the form is live. Focusing the form during the hold stops the loop.
   - **Rail values** may swap with a flash; that's telemetry.
2. **Resizable panes (≥1024 px).** Two `role="separator"` handles between the three panes, with `aria-valuenow`:
   - Drag them, or use the arrow keys (Shift for bigger steps).
   - Double-click or Home resets.
   - Minimum pane widths are config 190 px, schema 190 px and admin 320 px (see item 9).
   - Code panes scroll sideways when narrow.
   - No resize on phones (tabs stay).
3. **Codegen reel.**
   - It loops with the same hold and rewind.
   - Only the two added fields are highlighted in the schema pane; the `.index(...)` line changes but isn't highlighted.
4. **Access section.** The outcomes/trace panel is removed; that feature is a later paid tier, so don't draw attention to it. `access.ts` fills the column's height beside the copy.
5. **Checklists.** Replace the tick boxes with a Lucide icon per point:

   | Point | Icon |
   |---|---|
   | The Local API | `Braces` |
   | Pages from typed blocks | `Blocks` |
   | An admin you can hand over | `KeyRound` |
   | Drafts & live preview | `GitBranch` |
   | Live lists | `Activity` |
   | Roles | `Users` |
   | Themes | `Palette` |
   | Your routes | `Route` |
   | Granular | `Layers` |
   | Deny by default | `ShieldX` |
   | Anonymous role | `UserRound` |
   | Read-only admin | `Eye` |

6. **Launch sequence.** Each step sits on the same row as its command and output, with the step label lined up with the row's first command line. The lines are laid out from first paint, and playback only reveals them.
7. **Install command (phones).** No visible scrollbar; it still scrolls on touch.
8. **Telemetry rail.**
   - **Fixed slots.** Every live value sits in a fixed-width slot (state 13ch, last save 20ch, schema 6ch, in Martian Mono), so a changing value never shifts its neighbours.
   - **Flash.** A new value flashes once (600 ms ember tint).
   - **Long values.** A value longer than its slot scrolls back and forth inside it: a marquee that holds at each end, about 12 px/s, with the full text in `title`. Nothing is cut off and nothing wraps.
   - **Reduced motion.** No flash and no marquee.
   - **Phones (under 768 px).**
     - Show only the `vex dev` status and the last save.
     - The status keeps its natural width and the last save fills the rest, using the marquee when it's long.
     - The rail never scrolls sideways.
9. **Hero code panes.**
   - Each pane is a fixed-height flex column and the code block fills it (`flex: 1; min-height: 0; overflow: auto`). The horizontal scrollbar sits on the pane's bottom edge from first paint and doesn't move while lines are typed.
   - Minimum widths when resizing: config 190 px, schema 190 px, admin 320 px. The admin pane always has the largest minimum.

## Part E: admin panel, the Control Room pass

`reference/admin.html` redraws every admin screen reachable at vexcms.dev/admin without signing in. The changes are listed under each screen. The admin keeps its structure, layout, sharp radii and density; the brand arrives through tokens, type, status indicators and channel-style numbering. In order:

1. **Shell.**
   - Sidebar header: the Trace lockup, then "VexCMS" in Archivo, then an ADMIN tag.
   - Group titles (Collections, Globals, Media) in `type-label` with a count.
   - The active item keeps its fill and gains a 2 px ember bar on its edge.
2. **Connection status.** A square LED plus a `type-label` word replaces today's green, grey or red dot:
   - CONNECTED: lit;
   - CONNECTING: blinks at 1 Hz, steady under reduced motion;
   - OFFLINE: the LED in `--destructive`, the only red in the shell.
3. **Dashboard.** The centred section titles become procedure rows (01 Collections, 02 Media, 03 Globals) with a rule to the edge. Each card gains its collection slug as a mono tag, in the slug's real case.
4. **List views.**
   - The title is in Archivo, with the count as a tag beside it ("7 rows · live") instead of "Showing 7 of 7".
   - Column headers in `type-label`. Values stay in Geist. Numbers and dates use tabular figures.
   - Status becomes an indicator instead of a filled ember pill: lit LED + PUBLISHED or ACTIVE; unlit LED + DRAFT; unlit and struck through for ARCHIVED.
   - Category values (e.g. a testimonial's Source) become neutral mono chips, not ember.
   - Yes/No columns become an LED plus the word.
   - The active saved-view tab gets the ember underline.
   - Footer in mono: "7 of 7 · that's everything", with a LIVE label while the subscription is open.
5. **Filter builder and row menu.**
   - Filter builder: same Or/And structure, with the operator and the Or/And labels in mono.
   - Row menu: Edit, Inspect, Copy ID, with Inspect showing its shortcut (double-click).
6. **Peek** (double-click a row, or Inspect).
   - Header: the title in Archivo, with "Page · 1 of 7" as a mono label under it.
   - Fields | JSON becomes a segmented control.
   - IDs and timestamps in mono; relative time as a mono label.
   - Blocks numbered like the edit view (01, 02…).
   - The "hidden by your permissions" notice becomes a dashed panel with a lock icon.
7. **Edit views.**
   - Title: "Edit Page · Services" in Archivo, with the document name in ember. The status is an indicator, not a pill.
   - The actions keep their order. Preview gets an ember border while it's open.
   - Blocks and array items show their position as a channel tag (01), the block type as a mono chip, then the name.
   - The meta column (Created, Updated) becomes one readout panel with mono labels and tabular figures.
   - Counters and units in mono. An empty upload or relationship becomes a dashed empty slot with the field's icon and a mono label.
   - The preview bar reads PREVIEW, with a lit LED and "Live · unsaved changes stream in", and Full width on the right.
8. **Globals and the relationship picker.**
   - Title: "Edit Global · Site Settings". This fixes a bug: today it reads "Edit Global -Site Settings".
   - The picker dialog gets square selection markers in ember, the selected count as a mono label, and Select | + Create as a segmented control.
   - Control × Ember is listed first, marked as the new default.
9. **Media library.**
   - The empty state becomes a drop zone, with the accepted formats as a mono label.
   - The count is a tag beside the title.
   - Grid tiles show the file name in mono, with dimensions and size as a mono label.
10. **States.**
    - Empty collections get a create button inside the empty state.
    - The not-found page names the slug in a mono tag.
    - The theme menu is unchanged apart from tokens.
11. **Phones.** Marked [ASSUMED] in the reference, because the admin couldn't be viewed at phone width:
    - list rows become stacked cards;
    - the edit view uses a Fields | Preview | Meta segmented control;
    - blocks start collapsed;
    - the document actions move to a bottom bar.

    Correct these from what the live admin actually does at 390 px.
12. **Per-cell change pulse:** backlog only; see Part F.

**Screens to capture first.** These need a sign-in, so the reference doesn't draw them yet. Take screenshots of each, in light and dark, at 1280 and 390 px, and include them in your report so they can be redesigned in the same way:
- creating a document
- the block picker and the add-block flow
- the richtext editor in use
- version history and restore
- upload and crop dialogs
- account and user management
- every admin screen at 390 px

**Bugs found while surveying.**
- The Site Settings title spacing (item 8).
- Users appears in the sidebar but opens "Collection not found" (`/admin/collections/users`). Find out whether it's hidden by permissions (then hide the link for that viewer) or missing (then fix the route).

**Class names.** Never give a class a name starting with `ad-`, `ads-` or `advert`, or containing `-ad-` or `banner-ad`. Browsers with built-in ad blocking hide those elements, which left the first admin mockups blank for the owner. Prefix the admin's own classes `vex-`, as `@vexcms/react` does.

Run the admin test suites (`@vexcms/react/testing` included) and the responsive pass at its seven widths afterwards.

## Part F: investigations and backlog

Answer these in your report. Back each answer with code references or Convex docs links; don't guess.

1. **Do list views animate changed values today?** From a 2026-12-10 snapshot of `packages/react/src/collections/listView/` and `ui/data-table/`, it looked like rows update in place with no change animation. Confirm on current main, and say exactly what happens visually when a subscribed row changes, including the row's position when it re-sorts.
2. **How do rapid updates reach the client?** When one document or many documents change many times in a short window, what does a `useQuery` subscriber actually receive? Specifically:
   - Is every committed mutation delivered as its own result?
   - Can several commits arrive in one update?
   - Is there any server- or client-side coalescing?

   Then list the options for keeping a busy table calm, with trade-offs. For example:
   - client-side coalescing (one paint per animation frame, or throttled per cell);
   - batching writes into fewer mutations;
   - an aggregate or "last changed" table;
   - pagination limits.
3. **Backlog item: opt-in per-cell change pulse.** Write the issue (don't build it this round):
   - **Scope.**
     - Off by default, toggled per collection (`admin.list.changePulse`) and per user.
     - Pulses only the changed cell, never a row: `[data-cell-pulse]` in `globals.css`, 900 ms.
     - At most once per cell per second.
     - Coalesced per animation frame.
     - Skipped for the current user's own edits.
     - Skipped under reduced motion.
     - Skipped when more than N cells changed in one update (then just update values).
   - **Include:** what you found in 1 and 2, the API shape, and a test plan.

## Checks before you report

- Load every page with a browser that blocks ads (Brave, Arc or Dia, or uBlock Origin): nothing may disappear.

- axe and Lighthouse CI pass on every page, light and dark.
- CLS is 0 on every page, including while the demos loop and rewind, and while the panes resize.
- Reduced motion: no loops, typing or pulses; finished states only.
- 390 px phones: no horizontal overflow outside scrolling panes, and dropdowns still work.
- Keyboard: every demo control, separator and form field is reachable, with a visible focus ring.
- `seed:reinit` on the preview deployment shows the new copy, and nothing marked `LAWYER REVIEW` changed.

## Your report

- What changed, by part.
- Every place where the code disagreed with the reference, and which way you went.
- The answers to Part F (1) and (2), and the backlog issue for (3).
- The harness files you updated for the brand.
- The admin screenshots listed in Part E ("Screens to capture first").
- Open questions for the owner. At least:
  - the symbol pick (T2 or C1 for the symbol, K4 or the plain Key for the favicon);
  - whether Archivo and Martian Mono also load in projects scaffolded by `create-vexcms`, or only on vexcms.dev.
