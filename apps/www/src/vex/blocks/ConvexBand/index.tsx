import type { BlockComponentProps } from "@vexcms/react"

import Link from "next/link"

import type { ConvexBandBlock } from "~/vex.types"

import { StatusBoard } from "~/components/console/StatusBoard"
import { Container } from "~/components/Container"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

export { convexBandBlock } from "./config"

/**
 * ConvexBand — the home page's PROC 02 "Under the hood" section: a head
 * (heading + lead), a status board of what Convex gives a project by
 * default (one `stateLabel` for every row — Decision 4), then the "see
 * everything Vex adds" link. Always rendered on the `band` card surface —
 * `tone` isn't a config field here, it's fixed in the component.
 */
export default function ConvexBandBlock({ block }: BlockComponentProps<ConvexBandBlock>) {
  const { anchorId, heading, id, joinPrevious, lead, moreHref, moreLabel, procLabel, procLabelRight, rows, stateLabel } =
    block
  const items = rows ?? []

  if (items.length === 0) {return null}

  return (
    <SectionShell anchorId={anchorId} blockId={id} joinPrevious={joinPrevious} procLabel={procLabel} procMeta={procLabelRight} tone="band">

      <Container>
        <div className="max-w-[760px]">
          {heading ? <h2 className="text-foreground type-h2">{heading}</h2> : null}
          {lead ? <RichTextContent className="mt-[26px] type-lead richtext-tight" content={lead} inline /> : null}
        </div>

        <StatusBoard
          className="mt-9"
          rows={items.map((row) => ({ description: <RichTextContent className="richtext-tight" content={row.description} inline />, title: row.title }))}
          stateLabel={stateLabel ?? "on by default"}
        />

        {moreLabel && moreHref ? (
          <Link
            className="mt-6 inline-block font-mono text-[12.5px] font-medium text-primary no-underline hover:underline"
            href={moreHref}
          >
            {moreLabel} →
          </Link>
        ) : null}
      </Container>
    </SectionShell>
  )
}
