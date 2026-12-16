import type { BlockComponentProps } from "@vexcms/react"

import Link from "next/link"

import type { ConfigLedgerBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { Eyebrow } from "~/components/Eyebrow"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

export { configLedgerBlock } from "./config"

type ConfigLedgerRow = ConfigLedgerBlock["rows"][number]

/**
 * ConfigLedger — the home page's "Your config" section: a single flat
 * ledger of ruled rows, each one a thing an editor calls from `vex.config.ts`,
 * laid out as a real two-column grid from `md` on (not CSS multi-column
 * reflow), so row pairs stay aligned exactly as the design has them.
 */
export default function ConfigLedgerBlock({ block }: BlockComponentProps) {
  const { columnHeading, columnTag, eyebrow, heading, lead, rows, ...section } = block as ConfigLedgerBlock
  const items = rows ?? []

  if (items.length === 0) {return null}

  return (
    <SectionShell anchorId={section.anchorId} joinPrevious={section.joinPrevious} tone={section.tone}>
      <Container>
        <div className="max-w-[760px]">
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          {heading ? <h2 className="text-foreground type-h2">{heading}</h2> : null}
          {lead ? <RichTextContent className="mt-4 type-lead" content={lead} inline /> : null}
        </div>

        <div className="mt-10">
          <h3 className="mb-1 flex items-baseline justify-between gap-1 border-b border-hairline-strong pb-3 font-mono text-[11.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
            <span>{columnHeading}</span>
            {columnTag ? <span>{columnTag}</span> : null}
          </h3>
          <ul className="grid gap-x-10 md:grid-cols-2">
            {items.map((row: ConfigLedgerRow, index: number) => (
              <li className="border-b border-border py-4" key={`${row.title}-${index}`}>
                <h4 className="text-[15px] leading-[1.35] font-semibold text-foreground">{row.title}</h4>
                <RichTextContent
                  className="mt-1.5 text-sm leading-[1.6] text-pretty text-muted-foreground"
                  content={row.description}
                  inline
                />
                {row.code ? (
                  <code className="mt-1 block rounded-sm border border-border bg-secondary px-[5px] py-0 font-mono text-xs leading-[1.5] break-words whitespace-pre-wrap text-muted-foreground">
                    {row.code}
                  </code>
                ) : null}
                {row.linkLabel && row.linkHref ? (
                  <Link
                    className="mt-1 inline-block font-mono text-[12.5px] font-medium text-primary no-underline hover:underline"
                    href={row.linkHref}
                  >
                    {row.linkLabel} →
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </SectionShell>
  )
}
