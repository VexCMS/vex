import type { BlockComponentProps } from "@vexcms/react"

import type { LiveDemoBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { Eyebrow } from "~/components/Eyebrow"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

import { LiveDemoIsland } from "./LiveDemoIsland"

export { liveDemoBlock } from "./config"

/**
 * Live demo — "Build tools for your clients." A 5/7 split: text column left,
 * the real `ListViewLayout` fed bundled Pages sample rows right, one row's
 * Updated At ticking as a stand-in for a live Convex subscription. The
 * table itself is a `next/dynamic`-style island (`LiveDemoIsland`) that
 * only swaps in after hydration; this renderer's own import graph never
 * touches `@vexcms/react/admin`. Always rendered on the `band` card
 * surface, matching the design's alternating rhythm — `tone` isn't a
 * config field here, it's fixed in the component.
 */
export default function LiveDemoBlockRenderer({ block }: BlockComponentProps) {
  const { anchorId, bullets, eyebrow, heading, joinPrevious, lead } = block as LiveDemoBlock
  const items = bullets ?? []

  return (
    <SectionShell anchorId={anchorId} joinPrevious={joinPrevious} tone="band">
      <Container>
        <div className="grid items-center gap-10 xl:grid-cols-[5fr_7fr] xl:gap-16">
          <div className="min-w-0">
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            {heading ? <h2 className="text-foreground type-h2">{heading}</h2> : null}
            {lead ? <RichTextContent className="mt-[18px] type-lead" content={lead} inline /> : null}
            {items.length > 0 ? (
              <ul className="mt-7 divide-y divide-border border-t border-border">
                {items.map((bullet, index) => (
                  <li
                    className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-[120px_1fr] sm:gap-4"
                    key={`${bullet.label}-${index}`}
                  >
                    <span className="font-mono text-xs font-medium text-foreground">{bullet.label}</span>
                    <RichTextContent
                      className="text-sm leading-[1.6] text-pretty text-muted-foreground"
                      content={bullet.text}
                      inline
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="min-w-0">
            <LiveDemoIsland />
          </div>
        </div>
      </Container>
    </SectionShell>
  )
}
