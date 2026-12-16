import type { BlockComponentProps } from "@vexcms/react"

import type { CodegenShowcaseBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { Eyebrow } from "~/components/Eyebrow"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"
import { CodeShowcaseStatic } from "./CodeShowcaseStatic"

export { codegenShowcaseBlock } from "./config"

/**
 * CodegenShowcase — the Features page's "Codegen" section. An eyebrow and
 * an inline-code lead above the config/schema pair, reusing
 * `CodeShowcaseStatic` for the panes themselves so the pairing's chrome
 * (labels, tone, the generated-file comment) never drifts from the other
 * code-pane blocks.
 */
export default function CodegenShowcaseBlock({ block }: BlockComponentProps) {
  const { eyebrow, heading, lead, panes, ...section } = block as CodegenShowcaseBlock
  const items = panes ?? []

  if (items.length === 0) {return null}

  return (
    <SectionShell anchorId={section.anchorId} joinPrevious={section.joinPrevious} tone={section.tone}>
      <Container>
        <div className="max-w-[47.5rem]">
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          {heading ? <h2 className="text-foreground type-h2">{heading}</h2> : null}
          {lead ? <RichTextContent className="mt-4 type-lead" content={lead} inline /> : null}
        </div>

        <div className="mt-10">
          <CodeShowcaseStatic panes={items} />
        </div>
      </Container>
    </SectionShell>
  )
}
