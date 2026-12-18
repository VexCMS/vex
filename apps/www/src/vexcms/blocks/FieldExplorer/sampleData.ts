/**
 * Static sample data the field explorer's upload, relationship and blocks
 * chips search and pick from. No Convex, no write path — every list here
 * is the whole "result set" a search ever returns, filtered client-side
 * by `FieldExplorerStage`.
 */

/** One sample image the `upload` chip's picker can select, shaped like `UploadFieldDocument`. */
export interface FieldExplorerImage {
  id: string
  filename: string
  mimeType: string
  size: number
  alt: string
  thumbnailUrl: string
}

export const FIELD_EXPLORER_IMAGES: readonly FieldExplorerImage[] = [
  {
    id: "img-alpha-cover",
    filename: "alpha-cover.png",
    mimeType: "image/png",
    size: 503,
    alt: "",
    thumbnailUrl: "/demo/alpha-cover.png",
  },
  {
    id: "img-dashboard",
    filename: "dashboard.png",
    mimeType: "image/png",
    size: 922,
    alt: "",
    thumbnailUrl: "/demo/dashboard.png",
  },
  {
    id: "img-team",
    filename: "team.png",
    mimeType: "image/png",
    size: 962,
    alt: "",
    thumbnailUrl: "/demo/team.png",
  },
  {
    id: "img-logo-mark",
    filename: "logo-mark.png",
    mimeType: "image/png",
    size: 508,
    alt: "",
    thumbnailUrl: "/demo/logo-mark.png",
  },
]

/**
 * One sample author the `relationship` chip's picker can select, shaped
 * like `RelationshipFieldDocument`. The design's `author: relationship({
 * collection: { slug: "authors" } })` config is sample-only — `products`
 * (the field-demo catalog) has no real `authors` collection.
 */
export interface FieldExplorerAuthor {
  id: string
  title: string
}

export const FIELD_EXPLORER_AUTHORS: readonly FieldExplorerAuthor[] = [
  { id: "author-sam-rivera", title: "Sam Rivera" },
  { id: "author-priya-natarajan", title: "Priya Natarajan" },
  { id: "author-jonah-weiss", title: "Jonah Weiss" },
  { id: "author-ana-duarte", title: "Ana Duarte" },
]

/** One field the `blocks` chip's example content shows for a given block type — real `TextField`/`TextareaField`/`UrlField` inputs, not static text, matching the block's own purpose. */
export interface FieldExplorerBlockFieldSpec {
  key: string
  label: string
  kind: "text" | "textarea" | "url"
}

/** One block type the `blocks` chip's "Add block" picker offers, plus the example fields a block of that type shows. */
export interface FieldExplorerBlockType {
  type: string
  label: string
  fields: readonly FieldExplorerBlockFieldSpec[]
}

export const FIELD_EXPLORER_BLOCK_TYPES: readonly FieldExplorerBlockType[] = [
  {
    type: "hero",
    label: "Hero",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Subheading", kind: "text" },
    ],
  },
  {
    type: "features",
    label: "Features",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "description", label: "Description", kind: "textarea" },
    ],
  },
  {
    type: "faq",
    label: "FAQ",
    fields: [
      { key: "question", label: "Question", kind: "text" },
      { key: "answer", label: "Answer", kind: "textarea" },
    ],
  },
  {
    type: "cta",
    label: "Call to Action",
    fields: [
      { key: "label", label: "Button Label", kind: "text" },
      { key: "href", label: "Link", kind: "url" },
    ],
  },
  {
    type: "stats",
    label: "Stats",
    fields: [
      { key: "value", label: "Value", kind: "text" },
      { key: "label", label: "Label", kind: "text" },
    ],
  },
  {
    type: "split",
    label: "Split",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "body", label: "Body", kind: "textarea" },
    ],
  },
]
