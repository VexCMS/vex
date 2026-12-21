/**
 * The field explorer's whole type catalogue: the twenty types it cycles
 * through, the config line each chip shows verbatim in the "You write"
 * pane, and the starting value each chip seeds its "Admin" stage with.
 *
 * Plain data — no `"use client"`, no `@vexcms/core`/`@vexcms/react` runtime
 * import — so both the server shell (`index.tsx`) and the client stages
 * (`FieldExplorerStage.tsx`/`StaticFieldExplorerStage.tsx`/
 * `FieldExplorerForm.tsx`) can read it without crossing a module boundary
 * that would pull `@vexcms/react/form` into a server render.
 *
 * Owned by the component, not the CMS: the block's own `types` field only
 * picks which of these twenty show and in what order — it never edits a
 * config line or a sample value, both of which mirror the design
 * (`design/redesign.js`'s `FXC`/`FX0`) byte-for-byte.
 */

/** The twenty field types the explorer cycles through, in the chip row's default order. */
export const FIELD_EXPLORER_TYPES = [
  "text",
  "textarea",
  "number",
  "checkbox",
  "select",
  "date",
  "url",
  "email",
  "color",
  "upload",
  "relationship",
  "group",
  "array",
  "blocks",
  "richtext",
  "json",
  "keyValue",
  "bytes",
  "variant",
  "commitTs",
] as const

export type FieldExplorerType = (typeof FIELD_EXPLORER_TYPES)[number]

/** The `select` field's options — one per type, label and value identical. */
export const FIELD_EXPLORER_TYPE_OPTIONS = FIELD_EXPLORER_TYPES.map((type) => ({ label: type, value: type }))

/** The chip the stage starts on when it's in the shown set — the design's own `k0`. */
export const FIELD_EXPLORER_DEFAULT_TYPE: FieldExplorerType = "relationship"

/** One block the `blocks` chip's sample content starts with — a `GenericBlockItem`, plus that block type's own example field values (`sampleData.ts`'s `FIELD_EXPLORER_BLOCK_TYPES[].fields`). */
export interface FieldExplorerSampleBlock {
  id: string
  blockType: string
  blockName: string
  fields: Record<string, string>
}

/** One highlight row the `array` chip's sample content starts with. */
export interface FieldExplorerHighlight {
  title: string
  detail: string
}

/** The `group` chip's sample content — `specs: { sku, weightGrams }`. */
export interface FieldExplorerSpecs {
  sku: string
  weightGrams: number
}

/** The `variant` chip's sample content — `channel`, discriminated on `kind`. */
export interface FieldExplorerChannel {
  kind: "email" | "sms"
  address: string
  phoneNumber: string
}

/** A minimal richtext document — this entry never imports `@vexcms/core`'s `RichTextDocument` type to stay plain-data. */
type RichTextSample = Array<{ type: "p"; children: Array<{ text: string; bold?: boolean; italic?: boolean }> }>

/**
 * The starting value shape for each type, keyed the same way a leaf's
 * `defaultValues` entry is stored (plain JSON, so `date` and `commitTs` are
 * epoch ms rather than `Date`, and `bytes` has no file yet).
 */
export interface FieldExplorerSampleByType {
  text: string
  textarea: string
  number: number
  checkbox: boolean
  select: string
  date: number | undefined
  url: string
  email: string
  color: string
  upload: string | undefined
  relationship: string[] | undefined
  group: FieldExplorerSpecs
  array: FieldExplorerHighlight[]
  blocks: FieldExplorerSampleBlock[]
  richtext: RichTextSample
  json: unknown
  keyValue: Record<string, number>
  bytes: undefined
  variant: FieldExplorerChannel
  commitTs: number | undefined
}

/**
 * The `field()` call shown verbatim in each chip's "You write" pane —
 * `design/redesign.js`'s `FXC`, byte-for-byte.
 */
export const FIELD_EXPLORER_CONFIGS: Record<FieldExplorerType, string> = {
  text: `name: text({
  label: "Name",
  required: true,
  description: "Product name.",
})`,
  textarea: `description: textarea({
  label: "Description",
  max: 500,
})`,
  number: `price: number({
  label: "Price",
  description: "Monthly price in USD.",
  min: 1,
  max: 999,
})`,
  checkbox: `archived: checkbox({
  label: "Archived",
  description: "Hidden from the Catalog and Pricing views.",
})`,
  select: `status: select({
  label: "Status",
  required: true,
  options: [
    { label: "Draft", value: "draft" },
    { label: "Active", value: "active" },
    { label: "Archived", value: "archived" },
  ],
})`,
  date: `launchedOn: date({ label: "Launched On" })`,
  url: `website: url({ label: "Website" })`,
  email: `supportEmail: email({ label: "Support Email" })`,
  color: `brandColor: color({ label: "Brand Color" })`,
  upload: `cover: upload({ label: "Cover", to: "images" })`,
  relationship: `authors: relationship({
  label: "Author",
  collection: { slug: "authors" },
  hasMany: true,
})`,
  group: `specs: group({
  label: "Specs",
  fields: {
    sku: text({ label: "SKU" }),
    weightGrams: number({ label: "Weight (g)" }),
  },
})`,
  array: `highlights: array({
  label: "Highlights",
  items: group({
    label: "Highlight",
    fields: {
      title: text({ label: "Title", required: true }),
      detail: text({ label: "Detail" }),
    },
  }),
})`,
  blocks: `content: blocks({
  label: "Content",
  blocks: [heroBlock, faqBlock, ctaBlock],
})`,
  richtext: `body: richtext({ label: "Body" })`,
  json: `metadata: json({ label: "Metadata" })`,
  keyValue: `scores: keyValue({
  label: "Scores",
  value: number({ required: true }),
})`,
  bytes: `payload: bytes({ label: "Payload", maxSize: 65_536 })`,
  variant: `channel: variant({
  label: "Notification channel",
  discriminator: "kind",
  variants: {
    email: {
      label: "Email",
      fields: { address: text({ required: true }) },
    },
    sms: {
      label: "SMS",
      fields: { phoneNumber: text({ required: true }) },
    },
  },
})`,
  commitTs: `publishedCommitTs: commitTs({ on: "publish" })`,
}

/**
 * Each chip's starting value — `design/redesign.js`'s `FX0()`, translated
 * from the mock's UI-state shape (which also tracks accordion `open` flags
 * etc.) into plain field values. No write path, matching the design's own
 * "Sample data: Bundled with the block … No write path."
 */
export const FIELD_EXPLORER_SAMPLES: FieldExplorerSampleByType = {
  text: "Horizon",
  textarea: "Horizon is a demo catalog entry seeded to exercise every field type.",
  number: 109,
  checkbox: false,
  select: "draft",
  date: Date.UTC(2024, 3, 21, 9, 0, 0),
  url: "https://products.vexcms.dev/horizon",
  email: "support+horizon@vexcms.dev",
  color: "oklch(78% 0.18 324)",
  upload: undefined,
  relationship: ["author-sam-rivera", "author-priya-natarajan"],
  group: { sku: "SKU-1009", weightGrams: 550 },
  array: [
    { title: "Fast setup", detail: "Horizon ships with sane defaults." },
    { title: "Scales with you", detail: "Horizon grows from one team to many." },
  ],
  blocks: [
    { id: "fx-block-hero", blockType: "hero", blockName: "Hero", fields: { heading: "Meet Horizon", subheading: "The catalog that keeps up with your team." } },
    { id: "fx-block-faq", blockType: "faq", blockName: "FAQ", fields: { question: "Does Horizon support variants?", answer: "Yes — configure them with the variant field." } },
  ],
  richtext: [
    {
      type: "p",
      children: [
        { text: "Bold", bold: true },
        { text: ", " },
        { text: "italic", italic: true },
        { text: " and lists, with inline images from the media library." },
      ],
    },
  ],
  json: { seedIndex: 9, tier: "draft" },
  keyValue: { design: 8, speed: 9 },
  bytes: undefined,
  variant: { kind: "email", address: "hello@vexcms.dev", phoneNumber: "" },
  commitTs: undefined,
}
