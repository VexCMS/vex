import type { RichTextDocument } from "@vexcms/core"

import { forwardRef } from "react"

import { CodePane } from "~/components/CodePane"
import { WindowChrome } from "~/components/console/WindowChrome"
import { RichTextContent } from "~/components/RichTextContent"
import { cn } from "~/lib/utils"

import type { FieldExplorerItem } from "./FieldExplorerStage"
import type { FieldExplorerType } from "./fieldTypeCatalog"

/**
 * Fixed CH01 "You write" code-pane height — the tallest config line count
 * among the twenty chips (`array`, 10 lines) at this pane's TIGHTENED
 * line-height/padding/font-size, so switching chips never resizes CH01.
 * Shared with the live stage's own `CodePane`. `shrink-0 grow-0 basis-auto`
 * override `CodePane`'s own scroll body `flex-1` (`flex-basis: 0%`), which
 * otherwise ignores an explicit height entirely and instead fills whatever
 * space its flex column ambiently has. `!p-1`, `[&_pre]:![line-height:1.3]`
 * and `[&_pre]:![font-size:12px]` tighten `CodePane`'s own `p-4
 * xl:py-[18px]` body padding, its `<pre>`'s own `leading-[1.75]`, and its
 * `text-[12.5px]` — all `!important`-escaped since they override a
 * same-element utility (the padding) or a plain single-class selector (the
 * leading/size), neither of which this override could otherwise
 * out-specificity reliably. The two `[&_pre]` overrides use Tailwind's
 * arbitrary-PROPERTY syntax (`[line-height:1.3]`), not the named-utility
 * shorthand (`leading-[1.3]`) — `~/lib/utils`' `cn()` (`tailwind-merge`)
 * collapses two DIFFERENT named utilities sharing one arbitrary variant
 * prefix (`[&_pre]:!leading-[1.3] [&_pre]:!text-[12px]`) into a single
 * conflict group and silently drops the earlier one (verified against this
 * repo's own `tailwind-merge` config); raw arbitrary properties don't hit
 * that bucket, so both survive the merge. Never touches the CODE TEXT
 * itself (every line stays fully visible, nothing
 * truncated) — only the line spacing/padding/size around it, per the
 * explicit instruction to trim CH01 that way rather than clipping a
 * snippet. The font-size step (beyond line-height/padding alone) is what
 * lets `variant`'s longest single LINE (578px of text, the actual pixel
 * constraint — not`array`'s 10 lines, which drive height, not width) fit
 * CH01 at a near-EVEN width split with CH02 (needed so CH02 is wide enough
 * for `richtext`'s toolbar to stay on one row — the two widths can't both
 * clear their real minimums (586px/575px, over budget by 25px) at this
 * pane's standalone `p-4`+`text-[12.5px]`; they clear it with ~6px to
 * spare at `p-1`+`text-[12px]` (measured: 562px/565px). `array`'s 10
 * lines: 255px at the old 1.75/p-4/12.5px metrics, 172px at these — this
 * value adds a few px of safety margin.
 */
export const FIELD_EXPLORER_CODE_HEIGHT =
  "h-[176px] shrink-0 grow-0 basis-auto overflow-y-auto !p-1 [&_pre]:![line-height:1.3] [&_pre]:![font-size:12px]"

/**
 * CH02 "Admin" stage's own fixed height, one value at every width —
 * `keyValue`'s natural rendered height at this div's own TIGHTENED `p-1`
 * padding (268px, down from 292px at the old `p-4`; identical at 390px and
 * 1280px — none of the twenty types' labels/descriptions wrap differently
 * between them), the tallest of the twenty now that `array`'s items and
 * `blocks`' blocks both start COLLAPSED by default (`ArrayRenderer`'s
 * `defaultOpen={false}`, `BlocksRenderer`'s `defaultCollapsed: true`),
 * matching the real admin's own default presentation. Before that change
 * this had to reserve `array`'s fully-EXPANDED height (560px desktop/
 * 300px mobile, two breakpoints) just to avoid a scrollbar on one chip —
 * that pinned the whole stage to array's worst case and dominated every
 * shorter type with dead space below it; collapsing both by default
 * removes that outlier instead of reserving space for it. Every type,
 * including `array`/`blocks` in their (now default) collapsed state, fits
 * with room to spare — expanding an item inside them still scrolls
 * internally rather than resizing the stage. `p-1` (not `p-2`) is also
 * what lets `richtext`'s sticky toolbar stay on one row at a near-EVEN
 * width split with CH01 (needed so CH01 is narrow enough to still fit
 * `variant`'s longest code line) — measured minimum 565px at `p-1`, up
 * from 575px at `p-2`, the few px that close the gap against CH01's own
 * real minimum (562px at its own tightened metrics) inside the shared
 * 1136px frame. Switching types never resizes the stage (no layout shift
 * below the explorer), and the fixed skeleton below uses the SAME value
 * so hydration never shifts the page either. The outer padding is applied
 * at the call site (`p-1`, not part of this height token) since both the
 * live stage and the static skeleton apply it alongside this class the
 * same way `FIELD_EXPLORER_CODE_HEIGHT` bundles its own.
 */
export const FIELD_EXPLORER_STAGE_HEIGHT = "h-[272px]"

export interface StaticFieldExplorerStageProps {
  defaultType: FieldExplorerType
  footnote?: RichTextDocument
  items: FieldExplorerItem[]
  resetLabel: string
  tryNote: string
}

/**
 * The settled, non-interactive stage both the server and
 * `FieldExplorerIsland` show before (and while re-fetching) the real
 * `FieldExplorerStage` — identical outer markup both times, so the swap to
 * the live island never shifts the page. The chip row is inert (no
 * `onClick`); the "You write" pane is a real `CodePane` (already part of
 * the site's initial JS via Split/CodeShowcase's static code panes); the
 * "Admin" pane is a label/control skeleton, never a real leaf. Imports
 * nothing under `@vexcms/react/form` or `@vexcms/react/admin`, so it never
 * touches the site's initial-JS deny list (`scripts/check-site-bundle.mjs`).
 *
 * `forwardRef`, not a plain function: `FieldExplorerIsland`'s `useInView`
 * attaches its `IntersectionObserver` straight to this root element — no
 * extra wrapper `<div>` that could change the section's layout.
 */
export const StaticFieldExplorerStage = forwardRef<HTMLDivElement, StaticFieldExplorerStageProps>(
  function StaticFieldExplorerStage(props, ref) {
    const activeItem = props.items.find((item) => item.type === props.defaultType) ?? props.items[0]
    if (!activeItem) {
      return null
    }

    return (
      <div className="flex flex-col gap-6 lg:gap-4" ref={ref}>
        <div>
          <div aria-label="Field type" className="flex flex-wrap gap-2" role="group">
            {props.items.map((item) => (
              <span
                aria-pressed={item.type === props.defaultType}
                className={cn(
                  "rounded-full border px-3 py-1.5 font-mono text-xs",
                  item.type === props.defaultType
                    ? "border-primary bg-primary font-medium text-primary-foreground"
                    : "border-border bg-background text-muted-foreground"
                )}
                key={item.type}
              >
                {item.type}
              </span>
            ))}
          </div>
          {props.footnote ? (
            <RichTextContent
              className="mt-3 text-sm text-muted-foreground richtext-tight"
              content={props.footnote}
              inline
            />
          ) : null}
        </div>

        <div className="min-w-0 overflow-hidden rounded-md border border-border bg-background lg:flex lg:items-stretch">
          <div className="bg-code lg:min-w-0 lg:flex-1">
            <CodePane
              bodyClassName={FIELD_EXPLORER_CODE_HEIGHT}
              channel="CH 01"
              code={activeItem.config}
              filename="src/vexcms/collections/products.ts"
              label="You write"
              language="ts"
              tone="authored"
            />
          </div>

          <div className="flex flex-col border-t border-border lg:min-w-0 lg:flex-1 lg:border-t-0 lg:border-l">
            <WindowChrome
              channel="CH 02"
              end={
                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    {props.tryNote}
                  </span>
                  <span className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground">
                    {props.resetLabel}
                  </span>
                </div>
              }
              label="Admin"
            />
            <div className={cn("space-y-2 overflow-y-auto p-1", FIELD_EXPLORER_STAGE_HEIGHT)}>
              <div className="h-3 w-24 rounded bg-muted" />
              <div className="h-9 w-full rounded-md border border-border" />
            </div>
          </div>
        </div>
      </div>
    )
  }
)
