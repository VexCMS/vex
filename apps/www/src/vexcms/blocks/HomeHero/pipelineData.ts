import type { UploadFieldDocument } from "@vexcms/react/form"

export const DEMO_FIELD_ORDER = ["title", "slug", "featured", "cover", "tags", "minutes"] as const

export type DemoFieldKey = (typeof DEMO_FIELD_ORDER)[number]

interface DemoFieldSource {
  configLines: readonly string[]
  key: DemoFieldKey
  schemaLines: readonly string[]
}

/**
 * The hero demo's one fixed collection, `posts` — six fields, each as the
 * exact lines `defineCollection()`/the generated `vex.schema.ts` would
 * print for it. Only CH 01's field objects are split one option per line
 * (developer review 2026-12-20: CH 01 locks to 27.5% of the demo row at
 * laptop+, too narrow for a single-line field object without horizontal
 * scroll) — CH 02's generated `vex.schema.ts` lines stay single-line like
 * the real generator's output; a long one is allowed to clip/scroll
 * horizontally rather than being reformatted (developer review
 * 2026-12-21: only field CONFIG objects get the per-line treatment).
 * `demoSchema.test.ts` builds this same collection for real and checks
 * `generateVexSchema`'s output (whitespace-insensitively — only CH 01's
 * extra line breaks change, never a token) against
 * {@link buildSchemaLines}, so a line changed here without updating the
 * real field call (or vice versa) still fails that test.
 */
export const DEMO_FIELD_SOURCE: readonly DemoFieldSource[] = [
  {
    configLines: ['    title: text({', '      label: "Title",', "      required: true,", "    }),"],
    key: "title",
    schemaLines: ["  title: v.string(),"],
  },
  {
    configLines: ['    slug: text({', '      label: "Slug",', '      index: "by_slug",', "    }),"],
    key: "slug",
    schemaLines: ["  slug: v.optional(v.string()),"],
  },
  {
    configLines: ['    featured: checkbox({', '      label: "Featured",', "    }),"],
    key: "featured",
    schemaLines: ["  featured: v.optional(v.boolean()),"],
  },
  {
    configLines: ['    cover: upload({', '      label: "Cover",', '      to: "images",', "    }),"],
    key: "cover",
    schemaLines: ['  cover: v.optional(v.array(v.id("images"))),'],
  },
  {
    configLines: ['    tags: array({', '      label: "Tags",', "      items: text(),", "    }),"],
    key: "tags",
    schemaLines: ["  tags: v.optional(v.array(v.string())),"],
  },
  {
    configLines: ['    minutes: number({', '      label: "Reading minutes",', "    }),"],
    key: "minutes",
    schemaLines: ["  minutes: v.optional(v.number()),"],
  },
]

const DEMO_FIELD_BY_KEY = new Map(DEMO_FIELD_SOURCE.map((field) => [field.key, field]))

/** A field's reserved row count in CH 01/CH 02 — its own `configLines`/`schemaLines` length, both always the same for a given field across every tone (pending/typing/saved/fresh), so its reserved height never changes within or across laps. */
function demoFieldRows(key: DemoFieldKey, pane: "config" | "schema"): number {
  const field = DEMO_FIELD_BY_KEY.get(key)!
  return (pane === "config" ? field.configLines : field.schemaLines).length
}

/**
 * Milliseconds the typewriter reveals one character of the line being
 * typed — must match `globals.css`'s `.demo-char`/`.demo-caret` reveal
 * step (`calc(var(--i) * 24ms)`); the two are not wired together (one is
 * CSS, one is this JS timer), so a change here needs the matching change
 * there.
 */
export const DEMO_TYPE_CHAR_MS = 24

/**
 * Extra time `demoPlayback`'s `step()` waits after the last character
 * reveals before "saving" the field. Zero: the file saves the moment the
 * line finishes typing (developer review, 2026-12-16).
 */
export const DEMO_CARET_SETTLE_MS = 0

/**
 * Milliseconds from the start of typing `key`'s line to the moment each
 * of its rows but the first *starts* appearing (its own first character)
 * — one entry per row 1..rows.length-1, in order. The tail's step-down
 * has to land at a row's first character, not its last: stepping on
 * completion left the tail sitting on the same line as the row still
 * typing, for that row's entire duration (developer report, 2026-12-20 —
 * a regression of the row-by-row fix below it, which had cured the two
 * opposite bugs first: a floating gap above the tail for a field's whole
 * typing duration if the tail jumped on typing-start, or the tail
 * overlapping whichever row was still typing if it only jumped on save).
 * Row 0 doesn't get an entry here — it starts the instant typing itself
 * starts, so `demoPlayback` counts it from its own first frame, before
 * any of these fire.
 */
export function demoFieldRowStepMs(key: DemoFieldKey): number[] {
  const lines = DEMO_FIELD_BY_KEY.get(key)!.configLines
  const steps: number[] = []
  let charsSoFar = 0
  for (let row = 0; row < lines.length - 1; row++) {
    charsSoFar += lines[row].length
    charsSoFar += 1 // the "\n" joining this row to the next
    steps.push(charsSoFar * DEMO_TYPE_CHAR_MS) // the next row's first character
  }
  return steps
}

/**
 * How long `demoPlayback` waits after starting to type `key`'s line
 * before "saving" it — the line's own character count (what the
 * typewriter CSS actually reveals, including its indentation) times
 * {@link DEMO_TYPE_CHAR_MS}, plus {@link DEMO_CARET_SETTLE_MS}. Deriving
 * this from the line itself (not a flat per-field delay) is what keeps
 * the save from ever landing mid-character.
 */
export function demoFieldTypingDurationMs(key: DemoFieldKey): number {
  return DEMO_FIELD_BY_KEY.get(key)!.configLines.join("\n").length * DEMO_TYPE_CHAR_MS + DEMO_CARET_SETTLE_MS
}

// CH 01's own file header — the real scaffold's import, bringing in
// `defineCollection` and every field-type helper the config below calls
// (`collections/posts.ts`'s own convention: one `@vexcms/core` import, name
// per helper used). Always present from the first frame, like a real
// file's header, never typed — developer review 2026-12-21.
const DEMO_CONFIG_HEAD = [
  'import { array, checkbox, defineCollection, number, text, upload } from "@vexcms/core"',
  "",
  "export const posts = defineCollection({",
  '  slug: "posts",',
  '  admin: { useAsTitle: "title" },',
  "  fields: {",
]
const DEMO_CONFIG_TAIL = ["  },", "})"]

const DEMO_SCHEMA_HEAD = [
  "// ⚠️ AUTO-GENERATED BY VEX CMS — DO NOT EDIT ⚠️",
  "// Run 'vex dev' or 'vex generate' to update this file.",
  "",
  'import { defineTable } from "convex/server"',
  'import { v } from "convex/values"',
  "",
  "export const posts = defineTable({",
]

// `updatedAt` is `defineCollection()`'s own always-on default field — present
// and indexed from the very first save, never something this demo's author
// types by hand.
const DEMO_SCHEMA_SYSTEM_FIELD = "  updatedAt: v.optional(v.commitTs()),"
const DEMO_SCHEMA_SYSTEM_INDEX = '  .index("by_updatedAt", ["updatedAt"])'

export interface DemoCodeLine {
  /** How many of {@link closeupShift}'s reserved lines are actually revealed (typed/saved) right now — `closeupShift - closeupRevealed` is the live gap still to close, driving `.demo-closeup`'s `transform` every save, not just at rewind. A pure `transform`, never paired with a real box-size change, so stepping the brace down per save still costs no layout shift (confirmed empirically: Layout Instability never scores a transform, instant or transitioned, unless it's paired with an actual box-size change). */
  closeupRevealed?: number
  /** This line sits after a collapsing region (the field/index lines) and should visually sit right under the last revealed line in that region, stepping down by one reserved 1.8em line each time another is revealed — like a real editor's closing brace, not a jump to the full reserved distance. The fixed, total reserved-line count above this line; paired with {@link closeupRevealed} to get how many of those are still pending (CLS fix, developer review 2026-12-16 round 5). */
  closeupShift?: number
  /** A field (or its generated line) slot — gets `.demo-rewindable` on rewind; head/tail/system boilerplate never does. Always present (one per `DEMO_FIELD_ORDER` key, in order) from the first render of a lap, so a save/reveal only ever toggles this line's own tone — it never inserts/removes a sibling, which would shift every line after it (CLS). */
  isField?: boolean
  /** This slot's position among the pane's reserved field/index lines (0-based) — staggers its rewind opacity fade (`--demo-slot`) into a ripple instead of every reserved line fading in the same rendered frame. A visual nicety only: the fade never touches layout height. */
  slotIndex?: number
  text: string
  tone: "fresh" | "pending" | "saved" | "typing"
  /** Only on a `tone: "typing"` line — how many of its own rows count as active right now (the same `typingRowsRevealed` `demoPlayback.ts` tracks, 1-indexed: 1 means row 0, its first character). Lets the per-row typewriter caret (`PipelineFrame.tsx`'s `renderTypewriterLine`) sit on whichever visual row is actually being typed instead of always row 0 — a multi-row field's own rows aren't typed simultaneously (developer report 2026-12-20: the caret had disappeared for every CH 01 field, all of which are multi-row). */
  typingRowsRevealed?: number
}

/**
 * The hero's `vex dev` terminal (CH 04) — the CLI's own real output lines
 * (`packages/cli/src/commands/dev.ts`/`lib/generateSchema.ts`'s
 * `writeVexTypes`), not the reference mock's invented config path: the real
 * default is `src/vex.config.server.ts` (`resolveConfigPath.ts`), and
 * `vex dev` always prefixes every line with its `[vex]` logger tag
 * (`lib/logger.ts`). `ok` highlights the generated/regenerated lines,
 * matching the reference.
 */
export interface DemoTerminalLine {
  ok?: boolean
  text: string
}

/**
 * The hand-authored `posts.ts` as it reads right now: the head, every field
 * slot in declaration order (saved, typing, or still `"pending"` — reserved,
 * laid out, but invisible — for one not yet reached this lap), and the
 * tail. Always the same line count, lap to lap: a field's slot changes tone
 * in place instead of being inserted, so revealing it never shifts the
 * tail (`},`/`})`) — see the CLS fix, developer review 2026-12-16 round 2.
 * The file still reads as syntactically complete at every call (pending
 * lines are present, just invisible).
 */
export function buildConfigLines(props: {
  fields: readonly DemoFieldKey[]
  freshField: DemoFieldKey | null
  typingField: DemoFieldKey | null
  /** How many of `typingField`'s own rows are visible right now (0 if nothing's typing) — {@link demoFieldRowStepMs}'s per-row ticks. */
  typingRowsRevealed?: number
}): DemoCodeLine[] {
  const body: DemoCodeLine[] = DEMO_FIELD_ORDER.map((key, slotIndex): DemoCodeLine => {
    const text = DEMO_FIELD_BY_KEY.get(key)!.configLines.join("\n")
    if (key === props.typingField) {
      return { text, tone: "typing", isField: true, slotIndex, typingRowsRevealed: props.typingRowsRevealed ?? 1 }
    }
    if (props.fields.includes(key)) {return { text, tone: key === props.freshField ? "fresh" : "saved", isField: true, slotIndex }}
    return { text, tone: "pending", isField: true, slotIndex }
  })
  const totalRows = DEMO_FIELD_ORDER.reduce((sum, key) => sum + demoFieldRows(key, "config"), 0)
  // Saved rows pull the tail up by their field's whole row count, and the
  // currently typing field's own rows pull it up one at a time, in step
  // with `demoFieldRowStepMs`'s ticks — never the field's whole height the
  // instant typing starts (that opened a floating gap above the tail
  // before a single character had appeared) and never zero movement until
  // the save (that landed the tail overlapping whichever row was still
  // typing) — developer review 2026-12-21, both regressions of the same
  // per-save-only fix.
  const tailRevealed =
    props.fields.reduce((sum, key) => sum + demoFieldRows(key, "config"), 0) +
    (props.typingField ? (props.typingRowsRevealed ?? 0) : 0)
  return [
    ...DEMO_CONFIG_HEAD.map((text): DemoCodeLine => ({ text, tone: "saved" })),
    ...body,
    ...DEMO_CONFIG_TAIL.map(
      (text): DemoCodeLine => ({ text, tone: "saved", closeupShift: totalRows, closeupRevealed: tailRevealed })
    ),
  ]
}

/**
 * The generated `vex.schema.ts`, field for field identical to what
 * `generateVexSchema` prints for a `posts` collection carrying `fields` —
 * see `demoSchema.test.ts`. Same reserved-slot shape as
 * {@link buildConfigLines} (including the `by_slug` index line, reserved
 * whether or not `slug` has saved yet) so CH 02 never reflows either.
 */
export function buildSchemaLines(props: {
  fields: readonly DemoFieldKey[]
  freshField: DemoFieldKey | null
}): DemoCodeLine[] {
  const body: DemoCodeLine[] = DEMO_FIELD_ORDER.map((key, slotIndex): DemoCodeLine => {
    const text = DEMO_FIELD_BY_KEY.get(key)!.schemaLines.join("\n")
    if (props.fields.includes(key)) {return { text, tone: key === props.freshField ? "fresh" : "saved", isField: true, slotIndex }}
    return { text, tone: "pending", isField: true, slotIndex }
  })
  const slugSaved = props.fields.includes("slug")
  const indexLine: DemoCodeLine = {
    text: '  .index("by_slug", ["slug"])',
    tone: slugSaved ? (props.freshField === "slug" ? "fresh" : "saved") : "pending",
    isField: true,
    slotIndex: DEMO_FIELD_ORDER.length,
  }
  const totalRows = DEMO_FIELD_ORDER.reduce((sum, key) => sum + demoFieldRows(key, "schema"), 0)
  const bodyRevealed = props.fields.reduce((sum, key) => sum + demoFieldRows(key, "schema"), 0)
  const indexGroupTotal = totalRows + 1
  const indexGroupRevealed = bodyRevealed + (slugSaved ? 1 : 0)
  return [
    ...DEMO_SCHEMA_HEAD.map((text): DemoCodeLine => ({ text, tone: "saved" })),
    ...body,
    { text: DEMO_SCHEMA_SYSTEM_FIELD, tone: "saved", closeupShift: totalRows, closeupRevealed: bodyRevealed },
    { text: "})", tone: "saved", closeupShift: totalRows, closeupRevealed: bodyRevealed },
    { ...indexLine, closeupShift: totalRows, closeupRevealed: bodyRevealed },
    { text: DEMO_SCHEMA_SYSTEM_INDEX, tone: "saved", closeupShift: indexGroupTotal, closeupRevealed: indexGroupRevealed },
  ]
}

const DEMO_TERMINAL_BOOT: readonly DemoTerminalLine[] = [
  { text: "[vex] Config found: src/vex.config.server.ts" },
  { text: "[vex] Generated vex.types.ts", ok: true },
  { text: "[vex] Generated convex/vex.schema.ts", ok: true },
  { text: "[vex] Watching 8 files for changes..." },
]

/** CH 04 lines present before any field is saved; everything after them is added by the loop and fades on rewind. */
export const DEMO_TERMINAL_BOOT_LINE_COUNT = DEMO_TERMINAL_BOOT.length

export interface DemoAdminValues {
  cover: boolean
  featured: boolean
  minutes: number
  slug: string
  tags: string[]
  title: string
}

export interface DemoReadoutCounts {
  configLineCount: number
  fieldCount: number
  schemaLineCount: number
}

/**
 * The hero's `vex dev` terminal (CH 04), reactive to the loop's own saves —
 * the boot sequence once, then every saved field appends the three real
 * lines `dev.ts`'s watcher prints for a changed `src/vexcms/collections/
 * posts.ts` (the one file this demo ever edits): the file-watcher hit,
 * `writeVexTypes`'s success, then the schema regeneration. Rewinding this
 * demo resets `fields` to `[]`, which resets the terminal back to just the
 * boot sequence.
 */
export function buildTerminalLines(fields: readonly DemoFieldKey[]): DemoTerminalLine[] {
  const lines: DemoTerminalLine[] = [...DEMO_TERMINAL_BOOT]
  for (const _key of fields) {
    lines.push(
      { text: "[vex] Change detected: src/vexcms/collections/posts.ts" },
      { text: "[vex] Generated vex.types.ts", ok: true },
      { text: "[vex] Regenerated convex/vex.schema.ts", ok: true }
    )
  }
  return lines
}

/** CH 05's live counts — the readout's values, recomputed from however many fields the loop has actually saved so far (Decision 4: computed, never a field) — NOT the reserved line count, which stays constant for the whole lap (see the CLS fix above). */
export function demoReadoutCounts(fields: readonly DemoFieldKey[]): DemoReadoutCounts {
  const savedConfigRows = fields.reduce((sum, key) => sum + demoFieldRows(key, "config"), 0)
  const savedSchemaRows = fields.reduce((sum, key) => sum + demoFieldRows(key, "schema"), 0)
  const configLineCount = DEMO_CONFIG_HEAD.length + savedConfigRows + DEMO_CONFIG_TAIL.length
  const schemaLineCount =
    DEMO_SCHEMA_HEAD.length +
    savedSchemaRows +
    DEMO_SCHEMA_SYSTEM_FIELD.length +
    1 + // closing "})"
    (fields.includes("slug") ? 1 : 0) +
    DEMO_SCHEMA_SYSTEM_INDEX.length
  return { configLineCount, fieldCount: fields.length, schemaLineCount }
}

export const DEFAULT_DEMO_ADMIN_VALUES: DemoAdminValues = {
  cover: true,
  featured: true,
  minutes: 6,
  slug: "shipping-the-alpha",
  tags: ["release", "convex"],
  title: "Shipping the alpha",
}

/**
 * Parses the block's `adminSample` keyValue field (plain strings, since
 * every `keyValue()` value is a string) into the hero demo's typed starting
 * document. A missing or blank key falls back to
 * {@link DEFAULT_DEMO_ADMIN_VALUES} field by field, so an editor can
 * override just the title and leave the rest alone.
 */
export function parseDemoAdminSample(sample: null | Record<string, string> | undefined): DemoAdminValues {
  const raw = sample ?? {}
  const tags = raw.tags
    ? raw.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
    : []
  const minutes = raw.minutes ? Number(raw.minutes) : Number.NaN
  return {
    cover: raw.cover === undefined ? DEFAULT_DEMO_ADMIN_VALUES.cover : raw.cover === "true",
    featured: raw.featured === undefined ? DEFAULT_DEMO_ADMIN_VALUES.featured : raw.featured === "true",
    minutes: Number.isFinite(minutes) ? minutes : DEFAULT_DEMO_ADMIN_VALUES.minutes,
    slug: raw.slug?.trim() || DEFAULT_DEMO_ADMIN_VALUES.slug,
    tags: tags.length > 0 ? tags : DEFAULT_DEMO_ADMIN_VALUES.tags,
    title: raw.title?.trim() || DEFAULT_DEMO_ADMIN_VALUES.title,
  }
}

export const DEMO_COVER_DOCUMENT: UploadFieldDocument = {
  alt: "",
  filename: "alpha-cover.png",
  id: "demo-cover",
  mimeType: "image/png",
  size: 248_000,
  thumbnailUrl: null,
}

export const DEFAULT_ADMIN_TITLE = "Post"
export const DEFAULT_ADMIN_PREVIEW = "Live preview"
export const DEFAULT_STATUS_IDLE = "regenerated in 38 ms · 6 fields"
export const DEFAULT_STATUS_DONE = "Every field is saved."
export const DEFAULT_DEMO_CAPTION =
  "Demo: a Posts collection is written one field at a time, on a loop. After each save, vex dev regenerates the Convex schema and the admin form gains that field. It loops with a hold at the end; while it holds or is paused, the form is live and you can type into it. On wide screens the separators between panes resize them."

/** The subset of `CodeShowcaseBlock` (`~/vex.types`) the pipeline needs. */
export interface DemoPipelineBlockData {
  adminPreview?: string
  adminSample?: null | Record<string, string>
  adminTitle?: string
  demoCaption?: string
  statusDone?: string
  statusIdle?: string
}
