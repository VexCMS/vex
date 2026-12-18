import { defineCollection, select, text, type CollectionConfig, type CollectionSlug } from "@vexcms/react"
import type { VexDocument } from "@vexcms/core"

/**
 * One row of the bundled Pages sample data the live demo table renders.
 * Extends `VexDocument` (not a plain interface) so its own index signature
 * carries through here — `ListViewLayout<TDoc extends TDocument>` needs that
 * to accept this shape with no cast at the call site.
 */
export interface SampleLiveDemoRow extends VexDocument {
  status: string[]
  title: string
  slug: string
  updatedAt: number
}

/** Field slugs the live table shows as columns, in the design's own order — fixed, never block-configurable. */
export const LIVE_DEMO_COLUMN_SLUGS = ["status", "title", "slug", "updatedAt"] as const

export type LiveDemoColumnSlug = (typeof LIVE_DEMO_COLUMN_SLUGS)[number]

/** Column header label for each {@link LIVE_DEMO_COLUMN_SLUGS} entry. */
export const LIVE_DEMO_COLUMN_LABELS: Record<LiveDemoColumnSlug, string> = {
  status: "Status",
  title: "Title",
  slug: "Slug",
  updatedAt: "Updated At",
}

const SAMPLE_PAGE_TITLES_AND_SLUGS: [title: string, slug: string][] = [
  ["Services", "services"],
  ["Founding members", "founding"],
  ["Accessibility", "accessibility"],
  ["Brand", "brand"],
  ["Roadmap", "roadmap"],
  ["Features", "features"],
  ["Home", "home"],
]

/** The moment the bundled sample data is "as of" — every row's `updatedAt` offsets from here. */
const SAMPLE_BASE_TIME_MS = Date.UTC(2026, 11, 14, 18, 39)

/** The 7 bundled Pages rows the live demo table renders — never fetched, never written. */
export const LIVE_DEMO_SAMPLE_ROWS: SampleLiveDemoRow[] = SAMPLE_PAGE_TITLES_AND_SLUGS.map(
  ([title, slug], index) => ({
    _id: `live-demo-${slug}`,
    _creationTime: SAMPLE_BASE_TIME_MS - index * 86_400_000,
    status: ["published"],
    title,
    slug,
    updatedAt: SAMPLE_BASE_TIME_MS - index * 3_600_000,
  }),
)

const MONTH_ABBREVIATIONS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

/**
 * Formats a sample `updatedAt` ms timestamp as the design's own
 * `"Dec 14, 2026 6:39 PM"` string, in UTC so server and client render the
 * same text regardless of either one's local timezone.
 *
 * @param value - Ms timestamp.
 * @returns The formatted string.
 */
export function formatSampleTimestamp(value: number): string {
  const date = new Date(value)
  const hours24 = date.getUTCHours()
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12
  const minutes = String(date.getUTCMinutes()).padStart(2, "0")
  const meridiem = hours24 < 12 ? "AM" : "PM"
  return `${MONTH_ABBREVIATIONS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()} ${hours12}:${minutes} ${meridiem}`
}

/**
 * A `CollectionConfig` shaped like the real Pages collection, built only to
 * give `ListViewLayout` a label/title-field/column resolution to render
 * against — never registered with the real Convex deployment and never
 * queried. The slug is deliberately NOT the real `pages` table's slug (`~/db/constants`'
 * `TABLE_SLUG_PAGES`): reusing it would let `ListViewCreateAction`/
 * `ListViewRowDeleteAction`'s own `usePermission()` checks resolve against the
 * REAL Pages RBAC rules for a signed-in admin browsing the public site, which
 * could render a genuinely functioning create/delete control wired to the
 * real table. An unregistered slug has no matching RBAC rule, so those
 * self-gated builtins stay denied; `disableCreate` removes the create
 * button outright as a second, independent guard.
 */
export const liveDemoSampleCollection: CollectionConfig = defineCollection({
  slug: "live_demo_pages" as unknown as CollectionSlug,
  disableCreate: true,
  labels: { singular: "Page", plural: "Pages" },
  admin: {
    useAsTitle: "title",
    view: { columns: [...LIVE_DEMO_COLUMN_SLUGS] },
  },
  fields: {
    status: select({
      label: "Status",
      options: [
        { label: "Published", value: "published" },
        { label: "Draft", value: "draft" },
      ],
      defaultValue: ["published"],
    }),
    title: text({ label: "Title", required: true }),
    slug: text({ label: "Slug", required: true }),
  },
})
