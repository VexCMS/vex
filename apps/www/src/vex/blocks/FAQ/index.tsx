import type { BlockComponentProps } from "@vexcms/react"

import Link from "next/link"

import type { FaqBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { FaqAccordion } from "~/components/FaqAccordion"
import { SectionShell } from "~/components/SectionShell"

export { faqBlock } from "./config"

/**
 * FAQ — PROC header + heading + support link left, questions right, always
 * closed. `4fr_8fr` at `xl` so the support link has a home and answers hold
 * a 68ch measure. Every question is a closed native `<details>` at every
 * width (`FaqAccordion`) — the answer stays in the SSR HTML regardless.
 */
export default function FAQBlockRenderer({ block }: BlockComponentProps<FaqBlock>) {
  const { anchorId, heading, id, items, joinPrevious, procLabel, procLabelRight, supportLabel, supportLink, tone } = block
  const faqs = items ?? []

  if (faqs.length === 0) {return null}

  return (
    <SectionShell
      anchorId={anchorId}
      blockId={id}
      className="last:!pt-8 last:!pb-8 last:lg:!pt-4 last:lg:!pb-4 last:xl:!pt-3 last:xl:!pb-3"
      joinPrevious={joinPrevious}
      procHeaderClassName="xl:mb-1"
      procLabel={procLabel}
      procMeta={procLabelRight}
      tone={tone}
    >
      <Container>
        <div className="grid gap-8 lg:grid-cols-[4fr_8fr] lg:items-start lg:gap-14">
          <div>
            <h2 className="text-foreground type-h2">{heading}</h2>
            {supportLink && supportLabel ? (
              <Link
                className="mt-5 inline-block font-mono text-[13px] font-medium text-primary no-underline hover:underline"
                href={supportLink}
              >
                {supportLabel}
              </Link>
            ) : null}
          </div>

          <FaqAccordion items={faqs} />
        </div>
      </Container>
    </SectionShell>
  )
}
