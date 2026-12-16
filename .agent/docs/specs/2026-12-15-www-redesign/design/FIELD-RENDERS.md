# Field renders (derived for round 4)

The round-4 brief names a `FIELD-RENDERS.md` as the source of truth, but that file wasn't in the
upload. This is a replacement built the same way the brief describes: the config line and what the
admin input renders, for each field type, traced to source. Two kinds of evidence:

- **Source:** `VexCMS/vex` at the commit of 2026-12-10 (`packages/core/src/fields/*`,
  `packages/react/src/fields/*`, `packages/react/src/forms/*`).
- **Live:** the admin at vexcms.dev/admin, viewed anonymously on 2026-12-14 (screenshots in
  `assets/admin-reference/`).

Where this file and the brief disagree, the source wins; those rows say so. Anything neither
covers is marked `[ASSUMED]`.

## Shared layout (every field)

| | Render | Evidence |
| --- | --- | --- |
| Label | Above the input. A red `*` after it when `required` | Live (product edit, page edit); `forms/CheckboxField.tsx:70` `text-red-500` |
| Description | `description:` on the field config, muted text under the label | Live ("Product name.", "URL-friendly page path"); `core/src/fields/baseTypes.ts:534` |
| Width | Full width of the form column | Live |
| Read-only (anonymous) | Values shown greyed; empty values show `—` | Live (Hero Image `—`); `fields/upload/Field.tsx:166` |

## Field types

| Type | Config | Admin render | Evidence |
| --- | --- | --- | --- |
| text | `name: text({ label: "Name", required: true, description: "Product name." })` | Text input | Live |
| textarea | `description: textarea({ label: "Description", max: 500 })` | Resizable box; a counter under it, right-aligned: `n`, or `n/max` when `max` is set | `forms/TextareaField.tsx:56-60`; live (`111`) |
| number | `price: number({ label: "Price" })` | Native number input (`type="number"`), so the browser's stepper shows on hover/focus. `bigint: true` renders an integer-only text input with no stepper. **The brief says a stepper is always visible; the live Price field shows none when not hovered.** | `forms/NumberField.tsx:70,187-191`; live |
| checkbox | `archived: checkbox({ label: "Archived", description: "Hidden from the Catalog and Pricing views." })` | Plain checkbox; label beside it, description under the label (indented) | `forms/CheckboxField.tsx:53,97`; live |
| select | `status: select({ label: "Status", required: true, options: [{ label: "Draft", value: "draft" }, …] })` | Dropdown (searchable popover) with an up/down chevron. `admin: { display: "radio" }` renders radio buttons inline | `core/src/fields/select/types.ts:15,43`; `forms/SelectField.tsx:38,110`; live |
| date | `launchedOn: date({ label: "Launched On" })` | Date input with a calendar icon. Time picker is on by default: hour and minute, 12-hour (`use12HourFormat: true`), seconds off | `core/src/fields/date/config.ts:19-22,106-112`; live (calendar icon) |
| url | `website: url({ label: "Website" })` | Text input plus an "Open link in new tab" icon button beside it | `forms/UrlField.tsx:60-66`; live |
| email | `supportEmail: email({ label: "Support Email" })` | Text input | Live |
| color | `brandColor: color({ label: "Brand Color" })` | Swatch square plus a text input holding the value (e.g. `oklch(78% 0.18 324)`); the swatch opens a popover picker with theme-colour tokens | `forms/ColorField.tsx:248-324`; live |
| upload | `cover: upload({ label: "Cover", to: "images" })` | Empty: dashed drop zone, "Drop files here or click to browse", and a "Browse media library" button. Filled: thumbnail, file name, ALT tag (alt text, or "Missing"). No collection chip | `fields/upload/EmptyInput.tsx:29-92`, `FilledInput.tsx:196-261` |
| relationship | `author: relationship({ label: "Author", collection: { slug: "authors" } })` | Empty: "No author selected", a **"Select Author"** button (search icon) that opens the picker dialog, and a "Create Author" button unless `disableCreate`. Filled: document row with reorder handle and remove. No collection chip. **The brief says "Add &lt;Label&gt;"; the source says "Select" / "Create".** | `fields/relationship/EmptyInput.tsx:34-60`, `FilledInput.tsx:215` |
| group | `specs: group({ label: "Specs", fields: { sku: text({ label: "SKU" }), … } })` | Bordered collapsible section: label, field count ("2 fields"), chevron | Live (Specs) |
| array | `highlights: array({ label: "Highlights", items: group({ label: "Highlight", fields: {…} }) })` | Container header: label, count ("2 Highlights"), "Collapse all", "Expand all". Rows: drag handle, `[1] - Highlight`, "2 fields", then duplicate, move up, move down, delete, collapse chevron. Footer: `+ Add Highlight` | Live; `fields/array/Field.tsx:47-96` |
| blocks | `content: blocks({ label: "Content", blocks: [heroBlock, faqBlock, ctaBlock] })` | Like array: header with count ("9 Blocks"), Collapse all / Expand all / `⋮`. Rows: drag handle, number, block-type tag (`hero`), block name, then duplicate, up, down, delete, `⋮`, chevron. "Add block" opens a searchable picker dialog | Live (page edit); `core/src/fields/blocks/types.ts:222`; `fields/blocks/Field.test.tsx:154` |
| richtext | `body: richtext({ label: "Body" })` | Plate.js editor. Toolbar layout `[ASSUMED]` | `@vexcms/richtext-plate` |
| json | `metadata: json({ label: "Metadata" })` | CodeMirror editor with line numbers and fold markers | Live |
| keyValue | `scores: keyValue({ label: "Scores", value: number({ required: true }) })` | Rows of key + value inputs and an Add control. Exact layout `[ASSUMED]` | `core/src/fields/keyValue/config.ts`; `forms/KeyValueField.tsx:30` |
| bytes | `payload: bytes({ label: "Payload", maxSize: 65_536 })` | Empty: drop zone "Drop a file here, or click to browse". Filled: file row with Download and Clear; an Upload button replaces it | `forms/BytesField.tsx:125-198,382` |
| variant | `channel: variant({ label: "Notification channel", discriminator: "kind", variants: { email: { label: "Email", fields: { address: text({ required: true }) } }, sms: { … } } })` | Accordion; inside, a "type" select ("Select a type" when required and empty) and the active variant's fields. `admin: { display: "segmented" }` renders inline tabs instead | `core/src/fields/variant/config.ts:206-214`, `types.ts:15-26`; `forms/VariantField.tsx:25-96` |
| commitTs | `publishedCommitTs: commitTs({ on: "publish" })` | Always read-only; stamped by the server. Shows the value, or `—` | `core/src/fields/commitTs/config.ts`; `fields/commitTs/Field.tsx:65` |

Layout fields: `tabs`, `collapsible`, `row`, `ui`. Conditions: `admin.condition({ data, siblingData })`.

## Document chrome

| | Render | Evidence |
| --- | --- | --- |
| Edit header | `Edit <Singular> - <title>` (title in `--primary`) · `⋮` · status pill · Preview · Save Draft · Publish/Unpublish · Cancel · Delete (destructive). Without drafts: `⋮` · Save · Cancel · Delete | Live (page edit, product edit) |
| Status pill | "Published" = filled `--primary` (`Badge variant="default"`); "Draft" = outline | `versions/StatusBadge.tsx:24-38`; live |
| Sidebar | "Created at" and "Updated At" cards, plus `admin.position: "sidebar"` fields | Live |
| Select-field cells in lists | Filled `--primary` pill for any value (e.g. Draft/Active/Archived on Products) | Live (products list) |
| List view | Header: title, "Revalidate all", `+ New <Singular>`. Tabs: `All` · `+ Save view` · `⋮` · `All views`. Toolbar: Search and sort-field select (only on collections that have them, e.g. Posts), Columns, Filter, link icon, `10 per load`. Table: select checkbox, columns, `⋮`. Footer: "Showing 7 of 7" · "That's everything" | Live (pages, posts, products, themes) |
| Admin frame | Top bar: Sign in, "Connected" status, open-site icon, breadcrumbs; navigation sidebar on the **right** | Live |
| Phones (390 px) | `[ASSUMED]`: no 390 px screenshots could be taken; the reference draws single-column forms and a horizontally scrolling table | — |
