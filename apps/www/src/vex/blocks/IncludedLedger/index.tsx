import type { BlockComponentProps } from "@vexcms/react"

import Link from "next/link"

import type { IncludedLedgerBlock } from "~/vex.types"

import { Led } from "~/components/console/Led"
import { StatusBoard } from "~/components/console/StatusBoard"
import { WindowChrome } from "~/components/console/WindowChrome"
import { Container } from "~/components/Container"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

export { includedLedgerBlock } from "./config"

type IncludedLedgerGroup = IncludedLedgerBlock["groups"][number]

/**
 * IncludedLedger — the /features page's PROC 03 "Ready today" systems
 * grid: one window per group (`SYS 0N` channel tag), each a status board
 * of shipped rows with the group's "N of N on" count computed in the
 * window's end slot — every row shipped today, so that count is always
 * the group's own row total on both sides.
 */
export default function IncludedLedgerBlock({ block }: BlockComponentProps<IncludedLedgerBlock>) {
  const { groups, heading, lead, moreHref, moreLabel, procLabel, procLabelRight, stateLabel, ...section } = block
  const items = groups ?? []

  if (items.length === 0) {return null}

  return (
    <SectionShell
      anchorId={section.anchorId}
      blockId={section.id}
      joinPrevious={section.joinPrevious}
      procLabel={procLabel}
      procMeta={procLabelRight}
      tone={section.tone}
    >
      <Container>
        <div className="max-w-[760px]">
          {heading ? <h2 className="text-foreground type-h2">{heading}</h2> : null}
          {lead ? <RichTextContent className="mt-[26px] type-lead richtext-tight" content={lead} inline /> : null}
          {moreLabel && moreHref ? (
            <Link
              className="mt-6 inline-block font-mono text-[12.5px] font-medium text-primary no-underline hover:underline"
              href={moreHref}
            >
              {moreLabel} →
            </Link>
          ) : null}
        </div>

        <div className="mt-9 grid gap-3 lg:grid-cols-3">
          {items.map((group: IncludedLedgerGroup, index: number) => (
            <SystemWindow group={group} key={`${group.title}-${index}`} stateLabel={stateLabel ?? "shipped"} />
          ))}
        </div>
      </Container>
    </SectionShell>
  )
}

function SystemWindow({ group, stateLabel }: { group: IncludedLedgerGroup; stateLabel: string }) {
  const rows = group.rows ?? []

  return (
    <div className="overflow-hidden rounded-[4px] border border-border bg-background">
      <WindowChrome
        channel={group.channel ?? undefined}
        end={
          <span className="inline-flex items-center gap-2">
            <Led on />
            {rows.length} of {rows.length} on
          </span>
        }
        label={group.title}
      />
      <StatusBoard
        className="grid-cols-1 rounded-none border-0"
        rows={rows.map((row) => ({ description: <RichTextContent className="richtext-tight" content={row.description} inline />, title: row.title }))}
        stateLabel={stateLabel}
      />
    </div>
  )
}
