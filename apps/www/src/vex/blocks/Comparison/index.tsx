import type { BlockComponentProps } from "@vexcms/react"

import type { ComparisonBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { PhoneDetails } from "~/components/PhoneDetails"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

export { comparisonBlock } from "./config"

/**
 * Comparison — the Features page's "Coming from Payload" procedure
 * (PROC 06): a ruled Payload-to-Vex term mapping. Each row is a 4/8 grid
 * from 768px up (the Payload term in mono on the left, the Vex term and an
 * inline-richtext note on the right) and a closed `PhoneDetails` accordion
 * on phones, with the Payload term as its summary.
 */
export default function ComparisonBlockRenderer({ block }: BlockComponentProps<ComparisonBlock>) {
  const { fromLabel, heading, procLabel, procLabelRight, rows, subheading, toLabel, ...section } = block
  const items = rows ?? []

  if (items.length === 0) {
    return null
  }

  return (
    <SectionShell blockId={section.id} procLabel={procLabel} procMeta={procLabelRight}>
      <Container>
        <div className="max-w-[680px]">
          <h2 className="text-foreground type-h2">{heading}</h2>
          {subheading ? <p className="mt-4 type-lead">{subheading}</p> : null}
        </div>

        <div className="mt-10 border-t border-border">
          <div className="hidden grid-cols-12 gap-6 border-b border-border py-3 font-mono text-[11.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase md:grid">
            <span className="col-span-4">{fromLabel}</span>
            <span className="col-span-8">{toLabel}</span>
          </div>
          {items.map((row, index) => (
            <PhoneDetails
              className="border-b border-border text-[12.5px] max-md:[&>summary]:flex max-md:[&>summary]:min-h-12 max-md:[&>summary]:items-center max-md:[&>summary]:py-[14px] md:grid md:grid-cols-12 md:items-baseline md:gap-6 md:py-4 md:[&::details-content]:col-span-8 md:[&>summary]:col-span-4"
              key={`${row.from}-${index}`}
              summary={<span className="font-mono text-[12.5px] text-muted-foreground">{row.from}</span>}
            >
              <div className="pb-1 text-[14px] text-pretty text-foreground md:pb-0">
                <span className="font-semibold">{row.to}</span>
                {row.note ? (
                  <>
                    {" — "}
                    <RichTextContent className="contents richtext-tight text-muted-foreground [&>div]:contents" content={row.note} inline />
                  </>
                ) : null}
              </div>
            </PhoneDetails>
          ))}
        </div>
      </Container>
    </SectionShell>
  )
}
