"use client"

import type { RichTextDocument } from "@vexcms/core"
import type { ReactNode } from "react"

import { DndProvider } from "@vexcms/react/admin"
import { parseAsStringEnum, useQueryState } from "nuqs"
import { Fragment, useMemo } from "react"

import { CodePane } from "~/components/CodePane"
import { WindowChrome } from "~/components/console/WindowChrome"
import { RichTextContent } from "~/components/RichTextContent"
import { Button } from "~/components/ui/button"
import { useDemoForm } from "~/lib/demoForm"
import { cn } from "~/lib/utils"

import { FIELD_EXPLORER_RENDERERS } from "./FieldExplorerForm"
import { buildFieldExplorerChipRow, FIELD_EXPLORER_TYPES, type FieldExplorerType } from "./fieldTypeCatalog"
import { FIELD_EXPLORER_CODE_HEIGHT, FIELD_EXPLORER_CODE_PANE, FIELD_EXPLORER_STAGE_HEIGHT } from "./StaticFieldExplorerStage"

/** One `items[]` row from the block's `field_explorer` config — the config pane's text and the stage's starting value for one chip. */
export interface FieldExplorerItem {
  config: string
  sample: unknown
  type: FieldExplorerType
}

export interface FieldExplorerStageProps {
  defaultType: FieldExplorerType
  footnote?: RichTextDocument
  items: FieldExplorerItem[]
  resetLabel: string
  tryNote: string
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
 * `reset()`. Both CH01 (the code pane) and CH02 (the admin stage) stay at
 * a fixed height across all twenty chips (`FIELD_EXPLORER_CODE_HEIGHT`,
 * `FIELD_EXPLORER_STAGE_HEIGHT`) — switching types never resizes anything
 * below the explorer. `array`'s items and `blocks`' blocks start
 * COLLAPSED by default (matching the real admin's own presentation), so
 * every type — `array`/`blocks` included — fits CH02's fixed height with
 * room to spare; expanding an item inside them scrolls internally rather
 * than resizing the stage.
 */
export function FieldExplorerStage(props: FieldExplorerStageProps): ReactNode {
  // `type` is the chip row's own URL state — a validating parser so an
  // unrecognized or stale value (a typo, or a type this block instance
  // doesn't show) falls back to `defaultType` silently instead of crashing
  // or leaving every chip unpressed. `history: "replace"` keeps clicking
  // through all twenty chips from spamming browser history.
  const typeParser = useMemo(
    () =>
      parseAsStringEnum<FieldExplorerType>([...FIELD_EXPLORER_TYPES])
        .withDefault(props.defaultType)
        .withOptions({ history: "replace" }),
    [props.defaultType]
  )
  const [urlType, setUrlType] = useQueryState("type", typeParser)
  const activeType = props.items.some((item) => item.type === urlType) ? urlType : props.defaultType
  const activeItem = props.items.find((item) => item.type === activeType) ?? props.items[0]

  return (
    <DndProvider>
      <div className="flex flex-col gap-6 lg:gap-4">
        <div>
          <div aria-label="Field type" className="flex flex-wrap items-center gap-2" role="group">
            {buildFieldExplorerChipRow(props.items).map(({ dividerBefore, type }) => (
              <Fragment key={type}>
                {dividerBefore ? <span aria-hidden="true" className="h-5 w-px shrink-0 bg-border" /> : null}
                <button
                  aria-pressed={type === activeType}
                  className={cn(
                    "rounded-full border px-3 py-1.5 font-mono text-xs transition-colors",
                    type === activeType
                      ? "border-primary bg-primary font-medium text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                  onClick={() => setUrlType(type)}
                  type="button"
                >
                  {type}
                </button>
              </Fragment>
            ))}
          </div>
          {props.footnote ? (
            <RichTextContent className="mt-3 text-sm text-muted-foreground richtext-tight" content={props.footnote} inline />
          ) : null}
        </div>

        {activeItem ? (
          <div className="min-w-0 overflow-hidden rounded-md border border-border bg-background lg:flex lg:items-stretch">
            <div className="bg-(--color-codepane-bg) lg:flex lg:min-w-0 lg:flex-1 lg:flex-col">
              <CodePane
                className={FIELD_EXPLORER_CODE_PANE}
                bodyClassName={FIELD_EXPLORER_CODE_HEIGHT}
                channel="CH 01"
                code={activeItem.config}
                filename="src/vex/collections/products.ts"
                label="You write"
                language="ts"
                tone="authored"
              />
            </div>
            <div className="flex flex-col border-t border-border lg:min-w-0 lg:flex-1 lg:border-t-0 lg:border-l">
              <FieldExplorerForm
                item={activeItem}
                key={activeType}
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
      <WindowChrome
        channel="CH 02"
        end={
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">{props.tryNote}</span>
            <Button onClick={() => form.reset()} size="sm" type="button" variant="outline">
              {props.resetLabel}
            </Button>
          </div>
        }
        label="Admin"
      />
      <div
        className={cn(FIELD_EXPLORER_STAGE_HEIGHT, "overflow-y-auto p-1")}
        data-testid="field-explorer-admin-stage"
      >
        <Renderer form={form} />
      </div>
    </form.AppForm>
  )
}
