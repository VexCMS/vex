import type { BlockComponentProps } from "@vexcms/react"

import { ChevronDown } from "lucide-react"

import type { IncludedLedgerBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { Eyebrow } from "~/components/Eyebrow"
import { PhoneDetails } from "~/components/PhoneDetails"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

export { includedLedgerBlock } from "./config"

type IncludedLedgerGroup = IncludedLedgerBlock["groups"][number]
type IncludedLedgerRow = IncludedLedgerGroup["rows"][number]

/**
 * IncludedLedger — the /features page's "What's included today" ledger:
 * three grouped columns (`c3` in the design), each a ruled list of shipped
 * features. Below `md` each group collapses into its own `PhoneDetails`
 * dropdown (the first one open, the rest closed), same convention as
 * `Features`' own grouped `ledger` variant.
 */
export default function IncludedLedgerBlock({ block }: BlockComponentProps) {
  const { eyebrow, groups, heading, lead, ...section } = block as IncludedLedgerBlock
  const items = groups ?? []

  if (items.length === 0) {return null}

  return (
    <SectionShell anchorId={section.anchorId} joinPrevious={section.joinPrevious} tone={section.tone}>
      <Container>
        <div className="max-w-[760px]">
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          {heading ? <h2 className="text-foreground type-h2">{heading}</h2> : null}
          {lead ? <RichTextContent className="mt-4 type-lead" content={lead} inline /> : null}
        </div>

        <div className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
          {items.map((groupItem: IncludedLedgerGroup, index: number) => (
            <PhoneDetails
              className="group"
              defaultOpenOnPhone={index === 0}
              key={`${groupItem.title}-${index}`}
              summary={<GroupHead group={groupItem} />}
            >
              <GroupRows rows={groupItem.rows ?? []} />
            </PhoneDetails>
          ))}
        </div>
      </Container>
    </SectionShell>
  )
}

function GroupHead({ group }: { group: IncludedLedgerGroup }) {
  return (
    <h3 className="mb-1 flex items-baseline justify-between gap-1 border-b border-hairline-strong pb-3 font-mono text-[11.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
      <span>{group.title}</span>
      <span className="flex items-center gap-2">
        {group.tag}
        <ChevronDown
          aria-hidden
          className="size-3.5 shrink-0 transition-transform duration-[var(--duration-signal)] ease-[var(--ease-io)] group-open:rotate-180 md:hidden"
        />
      </span>
    </h3>
  )
}

function GroupRows({ rows }: { rows: IncludedLedgerRow[] }) {
  return (
    <ul>
      {rows.map((row, index) => (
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
        </li>
      ))}
    </ul>
  )
}
