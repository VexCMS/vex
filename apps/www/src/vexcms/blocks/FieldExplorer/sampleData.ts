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
    filename: "alpha-cover.svg",
    mimeType: "image/svg+xml",
    size: 612,
    alt: "",
    thumbnailUrl: "/demo/alpha-cover.svg",
  },
  {
    id: "img-dashboard",
    filename: "dashboard.svg",
    mimeType: "image/svg+xml",
    size: 598,
    alt: "",
    thumbnailUrl: "/demo/dashboard.svg",
  },
  {
    id: "img-team",
    filename: "team.svg",
    mimeType: "image/svg+xml",
    size: 604,
    alt: "",
    thumbnailUrl: "/demo/team.svg",
  },
  {
    id: "img-logo-mark",
    filename: "logo-mark.svg",
    mimeType: "image/svg+xml",
    size: 335,
    alt: "",
    thumbnailUrl: "/demo/logo-mark.svg",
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

/** One block type the `blocks` chip's "Add block" picker offers. */
export interface FieldExplorerBlockType {
  type: string
  label: string
}

export const FIELD_EXPLORER_BLOCK_TYPES: readonly FieldExplorerBlockType[] = [
  { type: "hero", label: "Hero" },
  { type: "features", label: "Features" },
  { type: "faq", label: "FAQ" },
  { type: "cta", label: "Call to Action" },
  { type: "stats", label: "Stats" },
  { type: "split", label: "Split" },
]
