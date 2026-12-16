import type { BlockComponentProps } from "@vexcms/react"

import type { FieldExplorerBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { Eyebrow } from "~/components/Eyebrow"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

import { FieldExplorerIsland } from "./FieldExplorerIsland"
import type { FieldExplorerItem } from "./FieldExplorerStage"
import { FIELD_EXPLORER_CONFIGS, FIELD_EXPLORER_DEFAULT_TYPE, FIELD_EXPLORER_SAMPLES, FIELD_EXPLORER_TYPES, type FieldExplorerType } from "./fieldTypeCatalog"

export { fieldExplorerBlock } from "./config"

/**
 * FieldExplorer — the whole "Field types" section on `/features`: the
 * eyebrow/heading/lead sechead, then every field type's real interactive
 * admin input. The chip row, "You write" config pane and "Admin" stage are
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
export default function FieldExplorerBlock({ block }: BlockComponentProps) {
  const { eyebrow, footnote, heading, lead, resetLabel, tryNote, types } = block as FieldExplorerBlock

  const selectedTypes = (types ?? []).filter((type): type is FieldExplorerType =>
    FIELD_EXPLORER_TYPES.includes(type)
  )
  if (selectedTypes.length === 0) return null

  const stageItems: FieldExplorerItem[] = selectedTypes.map((type) => ({
    type,
    config: FIELD_EXPLORER_CONFIGS[type],
    sample: FIELD_EXPLORER_SAMPLES[type],
  }))
  const defaultType = selectedTypes.includes(FIELD_EXPLORER_DEFAULT_TYPE)
    ? FIELD_EXPLORER_DEFAULT_TYPE
    : selectedTypes[0]

  return (
    <SectionShell>
      <Container>
        <div className="max-w-[760px]">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="text-foreground type-h2">{heading}</h2>
          {lead ? <RichTextContent className="mt-4 type-lead" content={lead} inline /> : null}
        </div>

        <div className="mt-10">
          <FieldExplorerIsland
            items={stageItems}
            defaultType={defaultType}
            resetLabel={resetLabel}
            tryNote={tryNote}
            footnote={footnote}
          />
        </div>
      </Container>
    </SectionShell>
  )
}
