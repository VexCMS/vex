# Field Ownership

Every piece of data a design-port block touches is either a **field** (the author can edit it
through the CMS/admin), **computed** (derived at render time, never stored), or **component-owned**
(hardcoded sample/demo/illustrative data that lives in the component, not the schema). Deciding
this late, or per-block instead of per-data-item, is the single biggest source of rework in a
design port: it shows up as schema bloat (fields nobody edits), as drift (two blocks disagreeing
on whether similar data is a field), and as broken demos (sample data rebuilt from the wrong
source of truth).

## Heuristics (apply per data item, not per block)

- **Editable, author-facing copy → field.** Headings, body copy, labels, CTA text/links the
  author would plausibly change for their own content.
- **Illustrative/sample/demo data that exists only to show the UI working → component-owned,
  never a field.** A demo table's rows, a code sample's text, a catalogue of example items used
  to drive an interactive preview — these are fixtures, not content.
- **Never a `mode`/`variant`/`show*`/tone/layout knob as a field unless the design itself gives
  the author a real choice between rendered alternatives.** A toggle that exists only to satisfy
  "what if we need this later" is scope creep; if the design always renders one way, the component
  decides that, not a field.
- **Computed/derived display values (counts, formatted dates, status badges derived from other
  fields) are never fields** — store the source value, compute the display at render time.
- **Reorder/selection state in a demo or preview must flow from the field value's own order** (the
  documented data contract), never be rebuilt from a static catalogue's order — a demo that
  reorders differently from what the real field returns is itself a bug, independent of which
  category the data falls into.

## Rules-first interview protocol

Don't present a blank per-item table and ask the developer to fill every row. Instead:

1. Walk the design's data items (every piece of text, every list, every toggle-looking control).
2. For each, **propose** an owner using the heuristics above, stated as a claim: "X is author
   copy → field", "Y is demo-only sample data → component-owned, not a field."
3. Batch the proposals; the developer only needs to correct exceptions, not confirm every row.
4. Record the final ownership decisions (including any developer correction) in the spec's
   Design Decisions — this is the frontier-protocol pattern already used for other spec
   decisions, applied specifically to field ownership instead of left implicit.

This is faster for both sides than a blank table and catches the real risk (a knob slipping
through as "field" because nobody challenged it) better than an open-ended question.
