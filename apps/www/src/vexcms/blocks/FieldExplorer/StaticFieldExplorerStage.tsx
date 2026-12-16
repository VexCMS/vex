import type { RichTextDocument } from "@vexcms/core"

import { RichTextContent } from "~/components/RichTextContent"
import { CodePane } from "~/components/CodePane"
import { cn } from "~/lib/utils"

import type { FieldExplorerItem } from "./FieldExplorerStage"
import type { FieldExplorerType } from "./fieldTypeCatalog"

/** Reserved stage content size (layout-stability standard): 420px phones, 380px desktop — the design's `.fx-out .prev.adm`, below the "Admin" header row (not counting it). Shared with the live island so the swap never shifts the page. */
export const FIELD_EXPLORER_STAGE_HEIGHT = "h-[420px] md:h-[380px]"

export interface StaticFieldExplorerStageProps {
  items: FieldExplorerItem[]
  defaultType: FieldExplorerType
  resetLabel: string
  tryNote: string
  footnote?: RichTextDocument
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
 */
export function StaticFieldExplorerStage(props: StaticFieldExplorerStageProps) {
  const activeItem = props.items.find((item) => item.type === props.defaultType) ?? props.items[0]
  if (!activeItem) {return null}

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
      <div className="md:col-span-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Field type">
          {props.items.map((item) => (
            <span
              key={item.type}
              aria-pressed={item.type === props.defaultType}
              className={cn(
                "rounded-full border px-3 py-1.5 font-mono text-xs",
                item.type === props.defaultType
                  ? "border-primary bg-primary font-medium text-primary-foreground"
                  : "border-border bg-background text-muted-foreground"
              )}
            >
              {item.type}
            </span>
          ))}
        </div>
        {props.footnote ? (
          <RichTextContent content={props.footnote} inline className="mt-4 text-sm text-muted-foreground" />
        ) : null}
      </div>

      <div className="min-w-0 overflow-hidden rounded-md border border-border bg-background md:col-span-7">
        <CodePane
          code={activeItem.config}
          filename="src/vexcms/collections/products.ts"
          language="ts"
          label="You write"
          tone="authored"
        />

        <div className="flex flex-col border-t border-border">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Admin
            </span>
            <span className="hidden text-xs text-muted-foreground sm:inline">{props.tryNote}</span>
            <span className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground">
              {props.resetLabel}
            </span>
          </div>
          <div className={cn("space-y-2 overflow-y-auto p-4", FIELD_EXPLORER_STAGE_HEIGHT)}>
            <div className="h-3 w-24 rounded bg-muted" />
            <div className="h-9 w-full rounded-md border border-border" />
          </div>
        </div>
      </div>
    </div>
  )
}
