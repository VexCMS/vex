import { forwardRef } from "react"

import { Led } from "~/components/console/Led"
import { WindowChrome } from "~/components/console/WindowChrome"

import {
  formatSampleTimestamp,
  LIVE_DEMO_COLUMN_LABELS,
  LIVE_DEMO_COLUMN_SLUGS,
  LIVE_DEMO_SAMPLE_ROWS,
} from "./sampleRows"

/**
 * Outer height for the live demo's admin box below `lg` — `StaticLiveDemoTable`'s
 * own fixed-height wrapper and `LiveDemoTable`'s equivalent container (its
 * `ListViewLayout`'s own header/tabs/toolbar/footer rows are natural height;
 * giving the OUTER box this fixed height makes its internal `flex-1`
 * scroll area shrink to fit, same mechanism either component uses). Caps
 * the design's own "obvious rough edge" — a real admin list has no inherent
 * height limit, unlike the design's static mock, which always renders at
 * the same height (design's measured admin-box height is ~478px) regardless
 * of viewport width. Without this cap, a narrow viewport's column text wrap
 * balloons row height with nothing to stop it (confirmed: +497px at 390
 * before this fix).
 *
 * At `lg` and up, the two-column grid (`index.tsx`) sits the table beside
 * its own text column with `items-stretch`, so this switches to `lg:h-full`
 * instead — the box grows to match the TEXT column's own height there
 * (the design has no cap once the columns are side by side), which is what
 * makes all 7 bundled rows visible without an internal scroll at desktop
 * widths (the text column is consistently taller than the row data needs).
 * One shared value, applied identically in both components, keeps the
 * island swap's outer size unchanged either way.
 */
export const LIVE_DEMO_TABLE_HEIGHT = "h-[480px] lg:h-full"

/**
 * The settled, non-interactive Pages list the server renders and
 * `LiveDemoIsland` shows again as its Suspense fallback — identical markup
 * both times, so swapping to the real `LiveDemoTable` never shifts layout.
 * Imports nothing outside plain React + Tailwind tokens: no `@vexcms/react`
 * admin surface, so it never touches the site's initial-JS deny list.
 *
 * `forwardRef`, not a plain function: `LiveDemoIsland`'s `useInView` attaches
 * its `IntersectionObserver` straight to this root element — no extra wrapper
 * `<div>`, which would otherwise sit between `LiveDemo/index.tsx`'s own
 * `min-w-0` grid cell and this component's `lg:h-full`, breaking the height
 * `LiveDemoTable` (the exact same CSS) stretches to match the text column.
 */
export const StaticLiveDemoTable = forwardRef<HTMLDivElement, { channel?: string }>(
  function StaticLiveDemoTable(props, ref) {
    return (
      <div className={`flex ${LIVE_DEMO_TABLE_HEIGHT} flex-col overflow-hidden`} ref={ref}>
        <WindowChrome
          channel={props.channel}
          end={
            <span className="inline-flex items-center gap-1.5">
              <Led on />
              live
            </span>
          }
          file="Pages"
          label="Admin"
          labelTone="authored"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <span className="text-base font-bold text-foreground">Pages</span>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 items-center rounded-sm border border-border px-2.5 text-xs text-muted-foreground">
              Revalidate all
            </span>
            <span className="inline-flex h-8 items-center rounded-sm bg-primary px-2.5 text-xs font-medium text-primary-foreground">
              New Page
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4 border-b border-border px-4 py-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">All</span>
          <span>+ Save view</span>
          <span className="ml-auto">All views</span>
        </div>
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 items-center rounded-sm border border-border px-2">
              Columns
            </span>
            <span className="inline-flex h-7 items-center rounded-sm border border-border px-2">
              Filter
            </span>
          </div>
          <span>10 per load</span>
        </div>
        <div className="flex-1 overflow-x-auto overflow-y-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Pages list view, updating live</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                {LIVE_DEMO_COLUMN_SLUGS.map((column) => (
                  <th className="px-4 py-2 font-medium" key={column} scope="col">
                    {LIVE_DEMO_COLUMN_LABELS[column]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LIVE_DEMO_SAMPLE_ROWS.map((row) => (
                <tr className="border-b border-border last:border-b-0" key={row._id}>
                  {LIVE_DEMO_COLUMN_SLUGS.map((column) => (
                    <td className="px-4 py-2.5" key={column}>
                      {column === "status" ? (
                        <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs text-foreground">
                          Published
                        </span>
                      ) : column === "title" ? (
                        <span className="font-semibold text-foreground">{row.title}</span>
                      ) : column === "slug" ? (
                        <span className="font-mono text-muted-foreground">{row.slug}</span>
                      ) : (
                        <span className="text-muted-foreground">
                          {formatSampleTimestamp(row.updatedAt)}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-2.5 text-xs text-muted-foreground">
          <span>Showing 7 of 7</span>
          <span>That&rsquo;s everything</span>
        </div>
      </div>
    )
  }
)
