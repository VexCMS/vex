import type { BlockComponentProps } from "@vexcms/react"

import type { RoadmapStatsBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { SectionShell } from "~/components/SectionShell"
import { cn } from "~/lib/utils"

export { roadmapStatsBlock } from "./config"

/**
 * RoadmapStats — the fixed-height stat band at the top of /roadmap: a
 * three-up row of value/label/note, card surface, a hairline between cells
 * and a short 40px band (deliberately not the section rhythm `SectionShell`
 * gives every other block — this is a caption strip, not a section with its
 * own heading). A note can be set in monospace for a package or field-type
 * list.
 */
export default function RoadmapStatsBlock({ block }: BlockComponentProps) {
  const { items } = block as RoadmapStatsBlock
  const stats = items ?? []

  if (stats.length === 0) {return null}

  return (
    <SectionShell className="bg-card !py-10" tone={["band"]}>
      <Container>
        <dl className="grid grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-y-0">
          {stats.map((stat, index) => (
            <div
              className={cn(
                "grid gap-1 py-5 md:border-l md:border-border md:px-6 md:py-0",
                index === 0 && "md:border-l-0 md:pl-0"
              )}
              key={`${stat.label}-${index}`}
            >
              <dd className="order-1 text-[44px] leading-none font-semibold tracking-[-0.045em] tabular-nums text-foreground">
                {stat.value}
              </dd>
              <dt className="order-2 font-medium text-foreground">{stat.label}</dt>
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
