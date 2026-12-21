import type { BlockComponentProps } from "@vexcms/react"

import type { RoadmapStatsBlock } from "~/vex.types"

import { ProcHeader } from "~/components/console/ProcHeader"
import { useProcNumber } from "~/components/console/ProcNumberProvider"
import { Container } from "~/components/Container"
import { SectionShell } from "~/components/SectionShell"
import { cn } from "~/lib/utils"

export { roadmapStatsBlock } from "./config"

/**
 * RoadmapStats — the fixed-height stat band at the top of /roadmap: a
 * three-up row of value/label/note, card surface, a hairline between cells,
 * and a compact 40px top/bottom band (`!py-10` — deliberately not the
 * section rhythm `SectionShell` gives every other block; this is a caption
 * strip, not a section with its own visible heading). A note can be set in
 * monospace for a package or field-type list.
 *
 * Carries a `procLabel` like every other Control Room section, so it gets a
 * PROC number and shows up in `ProcIndexRail`'s ticker — but `SectionShell`
 * is given `blockId` without `procLabel`, so it skips its own visible
 * `ProcHeader` (which would add ~45px the compact band has no room for);
 * this instead renders its own `ProcHeader`, `sr-only` — present for
 * screen readers and the rail's anchor/count logic (both read the block's
 * `procLabel` field, not this header's visibility), invisible otherwise.
 */
export default function RoadmapStatsBlock({ block }: BlockComponentProps<RoadmapStatsBlock>) {
  const { id, items, procLabel, procLabelRight } = block
  const stats = items ?? []
  const procNumber = useProcNumber(id)

  if (stats.length === 0) {return null}

  return (
    <SectionShell blockId={id} className="bg-card !py-10" tone={["band"]}>
      <Container>
        {procLabel ? <ProcHeader className="sr-only" label={procLabel} meta={procLabelRight} number={procNumber} /> : null}

        <dl className="grid grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-y-0">
          {stats.map((stat, index) => (
            <div
              className={cn(
                "grid grid-rows-[48px_24px_auto] gap-1 py-5 md:border-l md:border-border md:px-6 md:py-0",
                index === 0 && "md:border-l-0 md:pl-0"
              )}
              key={`${stat.label}-${index}`}
            >
              <dd className="order-1 flex h-12 items-end text-[44px] leading-none font-semibold tracking-[-0.045em] tabular-nums text-foreground">
                {stat.value}
              </dd>
              <dt className="order-2 flex h-6 items-center font-medium text-foreground">{stat.label}</dt>
              {stat.note ? (
                <dd
                  className={cn(
                    "order-3 text-[13px] leading-[1.5] text-muted-foreground",
                    stat.monoNote && "font-mono text-xs"
                  )}
                >
                  {stat.note}
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
      </Container>
    </SectionShell>
  )
}
