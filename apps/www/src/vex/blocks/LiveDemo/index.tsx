import type { BlockComponentProps } from "@vexcms/react"

import type { LiveDemoBlock } from "~/vex.types"

import { Checklist, type ChecklistRow } from "~/components/console/Checklist"
import { Container } from "~/components/Container"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

import { LiveDemoIsland } from "./LiveDemoIsland"

export { liveDemoBlock } from "./config"

/**
 * Live demo — PROC 02 "Build tools for your clients" on `/features`. A
 * 5/7 split: text column left (heading, lead, the `bullets` checklist —
 * each row a Lucide icon per Decision 4, "Your routes" carrying its two
 * real file paths as `proof`), the real `ListViewLayout` fed bundled Pages
 * sample rows right (its own `channel` field, CH 03), one row's Updated At
 * ticking as a stand-in for a live Convex subscription. The table itself
 * is a `next/dynamic`-style island (`LiveDemoIsland`) that only swaps in
 * after hydration; this renderer's own import graph never touches
 * `@vexcms/react/admin`. Always rendered on the `band` card surface,
 * matching the design's alternating rhythm — `tone` isn't a config field
 * here, it's fixed in the component.
 */
export default function LiveDemoBlockRenderer({ block }: BlockComponentProps<LiveDemoBlock>) {
  const { anchorId, bullets, channel, heading, id, joinPrevious, lead, procLabel, procLabelRight } = block
  const rows: ChecklistRow[] = (bullets ?? []).map((bullet) => ({
    description: <RichTextContent className="richtext-tight" content={bullet.text} inline />,
    icon: bullet.icon,
    proof: bullet.proof,
    title: bullet.label,
  }))

  return (
    <SectionShell anchorId={anchorId} blockId={id} joinPrevious={joinPrevious} procLabel={procLabel} procMeta={procLabelRight} tone="band">

      <Container>
        <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:items-stretch lg:gap-14">
          <div className="min-w-0">
            {heading ? <h2 className="text-foreground type-h2">{heading}</h2> : null}
            {lead ? <RichTextContent className="mt-[18px] type-lead richtext-tight" content={lead} inline /> : null}
            {rows.length > 0 ? <Checklist rows={rows} /> : null}
          </div>
          <div className="min-w-0">
            <LiveDemoIsland channel={channel} />
          </div>
        </div>
      </Container>
    </SectionShell>
  )
}
