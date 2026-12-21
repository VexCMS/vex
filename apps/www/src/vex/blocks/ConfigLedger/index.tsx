import type { BlockComponentProps } from "@vexcms/react"

import Link from "next/link"

import type { ConfigLedgerBlock } from "~/vex.types"

import { Checklist } from "~/components/console/Checklist"
import { Reel } from "~/components/console/Reel"
import { Container } from "~/components/Container"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"
import { readSelect } from "~/lib/readSelect"
import { LUCIDE_CHECKLIST_ICONS } from "~/vex/fields/console"

import { buildLocalApiReelScript } from "./localApiReelScript"

export { configLedgerBlock } from "./config"

/**
 * ConfigLedger — the home page's PROC 01 "Your config" section: a
 * checklist of things an editor calls from `vex.config.ts`, each with its
 * icon, proof code and optional link, beside the Local API reel (the
 * query-then-live-result demo). Decision 4: the reel's own script (panes,
 * steps, syntax) is component-computed, never a field — only its caption
 * and the two panes' CH tags are editable.
 */
export default function ConfigLedgerBlock({ block }: BlockComponentProps<ConfigLedgerBlock>) {
  const { caption, channelLocal, channelResult, heading, lead, moreHref, moreLabel, procLabel, procLabelRight, rows, ...section } =
    block
  const items = rows ?? []

  if (items.length === 0) {return null}

  const script = buildLocalApiReelScript(channelLocal ?? "CH 06", channelResult ?? "CH 07")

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
        <div className="grid gap-10 xl:grid-cols-[5fr_7fr] xl:items-start xl:gap-14">
          <div>
            {heading ? <h2 className="text-foreground type-h2">{heading}</h2> : null}
            {lead ? <RichTextContent className="mt-4 type-lead richtext-tight" content={lead} inline /> : null}
            <Checklist
              rows={items.map((row) => ({
                description: <RichTextContent className="richtext-tight" content={row.description} inline />,
                icon: readSelect({ value: row.icon, options: LUCIDE_CHECKLIST_ICONS, fallback: "Braces" }),
                more: row.linkLabel && row.linkHref ? { href: row.linkHref, label: `${row.linkLabel} →` } : undefined,
                proof: row.code ?? undefined,
                title: row.title,
              }))}
            />
            {moreLabel && moreHref ? (
              <Link
                className="mt-6 inline-block font-mono text-[12.5px] font-medium text-primary no-underline hover:underline"
                href={moreHref}
              >
                {moreLabel} →
              </Link>
            ) : null}
          </div>

          <Reel caption={caption ?? script.caption} idleLabel="result is live" name="localapi" script={script} />
        </div>
      </Container>
    </SectionShell>
  )
}
