"use client"

import type { RichTextDocument } from "@vexcms/core"
import { DndProvider } from "@vexcms/react/admin"
import type { ReactNode } from "react"
import { useState } from "react"

import { RichTextContent } from "~/components/RichTextContent"
import { Button } from "~/components/ui/button"
import { CodePane } from "~/components/CodePane"
import { useDemoForm } from "~/lib/demoForm"
import { cn } from "~/lib/utils"

import { FIELD_EXPLORER_STAGE_HEIGHT } from "./StaticFieldExplorerStage"

import { FIELD_EXPLORER_RENDERERS } from "./fieldExplorerForm"
import { FIELD_EXPLORER_TYPES, type FieldExplorerType } from "./fieldTypeCatalog"

/** One `items[]` row from the block's `field_explorer` config — the config pane's text and the stage's starting value for one chip. */
export interface FieldExplorerItem {
  type: FieldExplorerType
  config: string
  sample: unknown
}

export interface FieldExplorerStageProps {
  items: FieldExplorerItem[]
  defaultType: FieldExplorerType
  resetLabel: string
  tryNote: string
  footnote?: RichTextDocument
}

/**
 * The field explorer's dynamic island: the chip row, the "You write" config
 * pane, and the live "Admin" stage. Rendered by `FieldExplorerIsland` only
 * through a `React.lazy` import inside a `Suspense` boundary — every leaf
 * it renders (`ArrayField`, `BlocksField`, …) reaches `ui/dnd`,
 * deny-listed from a site route's initial client JS
 * (`scripts/check-site-bundle.mjs`'s `SITE_DENY_LIST`); this split point keeps them out.
 *
 * Switching chips remounts {@link FieldExplorerForm} (`key={activeType}`),
 * which builds a brand-new app form seeded from that chip's own sample —
 * the same effect as Reset, which instead calls the current form's own
 * `reset()`. The outer stage wrapper keeps its reserved min-height across
 * both, so neither ever shifts the page (layout-stability standard).
 */
export function FieldExplorerStage(props: FieldExplorerStageProps): ReactNode {
  const [activeType, setActiveType] = useState<FieldExplorerType>(props.defaultType)
  const activeItem = props.items.find((item) => item.type === activeType) ?? props.items[0]

  return (
    <DndProvider>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Field type">
            {FIELD_EXPLORER_TYPES.map((type) => {
              const item = props.items.find((candidate) => candidate.type === type)
              if (!item) return null
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={type === activeType}
                  onClick={() => setActiveType(type)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 font-mono text-xs transition-colors",
                    type === activeType
                      ? "border-primary bg-primary font-medium text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {type}
                </button>
              )
            })}
          </div>
          {props.footnote ? (
            <RichTextContent content={props.footnote} inline className="mt-4 text-sm text-muted-foreground" />
          ) : null}
        </div>

        {activeItem ? (
          <div className="min-w-0 overflow-hidden rounded-md border border-border bg-background md:col-span-7">
            <CodePane
              code={activeItem.config}
              filename="src/vexcms/collections/products.ts"
              language="ts"
              label="You write"
              tone="authored"
            />
            <div className="flex flex-col border-t border-border">
              <FieldExplorerForm
                key={activeType}
                item={activeItem}
                resetLabel={props.resetLabel}
                tryNote={props.tryNote}
              />
            </div>
          </div>
        ) : null}
      </div>
    </DndProvider>
  )
}

/**
 * One chip's live form: a fresh `useDemoForm` instance seeded from
 * `item.sample`, so switching chips (a remount, via the parent's `key`)
 * always starts from the sample rather than carrying state across types.
 * Reset reapplies the same sample to the SAME instance via `form.reset()`.
 *
 * `item.sample` is a `json()` field value — Convex round-trips an absent
 * value as `null`, never `undefined`; the leaves (and
 * `FieldExplorerSampleByType`) all key "no value yet" on `undefined`, so
 * that gets normalized here, once, rather than in every renderer.
 */
function FieldExplorerForm(props: {
  item: FieldExplorerItem
  resetLabel: string
  tryNote: string
}): ReactNode {
  const form = useDemoForm({ defaultValues: { value: props.item.sample ?? undefined } })
  const Renderer = FIELD_EXPLORER_RENDERERS[props.item.type]

  return (
    <form.AppForm>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Admin
        </span>
        <span className="hidden text-xs text-muted-foreground sm:inline">{props.tryNote}</span>
        <Button type="button" variant="outline" size="sm" onClick={() => form.reset()}>
          {props.resetLabel}
        </Button>
      </div>
      <div
        data-testid="field-explorer-admin-stage"
        className={cn("overflow-y-auto p-4", FIELD_EXPLORER_STAGE_HEIGHT)}
      >
        <Renderer form={form} />
      </div>
    </form.AppForm>
  )
}
