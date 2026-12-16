import type { BlockComponentProps } from "@vexcms/react"

import Link from "next/link"

import type { ConvexBandBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { Eyebrow } from "~/components/Eyebrow"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

export { convexBandBlock } from "./config"

type ConvexBandRow = ConvexBandBlock["rows"][number]

/**
 * ConvexBand — the home page's "Under the hood" split: prose and a "see
 * everything Vex adds" link on the left, a single-column ledger of what
 * Convex gives a project by default on the right. Always rendered on the
 * `band` card surface, matching the design's alternating rhythm — `tone`
 * isn't a config field here, it's fixed in the component.
 */
export default function ConvexBandBlock({ block }: BlockComponentProps) {
  const { anchorId, columnHeading, columnTag, eyebrow, heading, joinPrevious, lead, moreHref, moreLabel, rows } =
    block as ConvexBandBlock
  const items = rows ?? []

  if (items.length === 0) {return null}

  return (
    <SectionShell anchorId={anchorId} joinPrevious={joinPrevious} tone="band">
      <Container>
        <div className="grid items-center gap-10 xl:grid-cols-[5fr_7fr] xl:gap-16">
          <div>
            {eyebrow ? <Eyebrow className="mb-0">{eyebrow}</Eyebrow> : null}
            {heading ? <h2 className="mt-3 text-foreground type-h2">{heading}</h2> : null}
            {lead ? <RichTextContent className="mt-[18px] type-lead" content={lead} inline /> : null}
            {moreLabel && moreHref ? (
              <Link
                className="mt-5 inline-block font-mono text-[12.5px] font-medium text-primary no-underline hover:underline"
                href={moreHref}
              >
                {moreLabel} →
              </Link>
            ) : null}
          </div>

          <div>
            <h3 className="mb-1 flex items-baseline justify-between gap-1 border-b border-hairline-strong pb-3 font-mono text-[11.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
              <span>{columnHeading}</span>
              {columnTag ? <span>{columnTag}</span> : null}
            </h3>
            <ul>
              {items.map((row: ConvexBandRow, index: number) => (
                <li className="border-b border-border py-4" key={`${row.title}-${index}`}>
                  <h4 className="text-[15px] leading-[1.35] font-semibold text-foreground">{row.title}</h4>
                  <RichTextContent
                    className="mt-1.5 text-sm leading-[1.6] text-pretty text-muted-foreground"
                    content={row.description}
                    inline
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </SectionShell>
  )
}
