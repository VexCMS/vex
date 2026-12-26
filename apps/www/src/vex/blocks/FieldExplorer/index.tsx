import type { BlockComponentProps } from "@vexcms/react"

import type { FieldExplorerBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

import type { FieldExplorerItem } from "./FieldExplorerStage"

import { FieldExplorerIsland } from "./FieldExplorerIsland"
import { FIELD_EXPLORER_CONFIGS, FIELD_EXPLORER_SAMPLES, FIELD_EXPLORER_TYPES, type FieldExplorerType } from "./fieldTypeCatalog"

export { fieldExplorerBlock } from "./config"

/**
 * FieldExplorer — PROC 01 "Field types" on `/features`: the `ProcHeader`
 * (via `SectionShell`'s `procLabel`), a `crs-head`-style heading/lead, then
 * every field type's real interactive admin input. The chip row, "You
 * write" config pane (CH 01) and "Admin" stage (CH 02) are
 * `FieldExplorerIsland`'s job — it only swaps in the real
 * `FieldExplorerStage` after hydration, so the heavy form leaves
 * (`ArrayField`/`BlocksField` → `ui/dnd`, the richtext/JSON editors) never
 * reach a site route's initial client JS. This renderer's own import graph
 * never touches `@vexcms/react/form` or `@vexcms/react/admin`.
 *
 * The twenty types' `field()` snippets and sample values come from
 * `fieldTypeCatalog.ts`, not the block — `types` only picks which of them
 * show, and in what order.
 */
export default function FieldExplorerBlock({ block }: BlockComponentProps<FieldExplorerBlock>) {
  const { footnote, heading, id, lead, procLabel, procLabelRight, resetLabel, tryNote, types } = block

  const selectedTypes = (types ?? []).filter((type): type is FieldExplorerType =>
    FIELD_EXPLORER_TYPES.includes(type)
  )
  if (selectedTypes.length === 0) {return null}

  const stageItems: FieldExplorerItem[] = selectedTypes.map((type) => ({
    type,
    config: FIELD_EXPLORER_CONFIGS[type],
    sample: FIELD_EXPLORER_SAMPLES[type],
  }))
  // The first selected type, in the block's own `types` order — the same
  // order `StaticFieldExplorerStage`'s chip row renders in.
  const defaultType = selectedTypes[0]

  return (
    <SectionShell blockId={id} procLabel={procLabel} procMeta={procLabelRight}>
      <Container>
        <div className="max-w-[760px]">
          <h2 className="text-foreground type-h2">{heading}</h2>
          {lead ? <RichTextContent className="mt-4 type-lead richtext-tight" content={lead} inline /> : null}
        </div>

        <div className="mt-10 lg:mt-4">
          <FieldExplorerIsland
            defaultType={defaultType}
            footnote={footnote}
            items={stageItems}
            resetLabel={resetLabel}
            tryNote={tryNote}
          />
        </div>
      </Container>
    </SectionShell>
  )
}
