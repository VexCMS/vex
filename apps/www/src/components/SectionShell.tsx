import type { ReactNode } from "react"

import { procAnchorId } from "~/components/console/procAnchor"
import { ProcHeader } from "~/components/console/ProcHeader"
import { useProcNumber } from "~/components/console/ProcNumberProvider"
import { Container, ContainerRails } from "~/components/Container"
import { readSelect } from "~/lib/readSelect"
import { cn } from "~/lib/utils"
import { SECTION_TONES } from "~/vex/fields/sectionFields"

/**
 * The one section wrapper every block-level block renders through: the
 * `56 / 80 / 112px` vertical rhythm (`--spacing-section*`), the content
 * rails, and the `sectionFields()` trio's effects (`tone`, `joinPrevious`,
 * `anchorId`) in one place, so no block hand-rolls its own padding scale or
 * divider.
 *
 * `band` adds a card surface between hairline top/bottom borders, for
 * alternating rhythm down the page. `joinPrevious` drops the top padding and
 * the divider, so the section reads as a continuation of the one above it.
 *
 * Passing `blockId` renders a `ProcHeader` above `children` — "PROC 01 ·
 * {procLabel}" — computed from `ProcNumberProvider` (Decision 4: PROC
 * numbers are never a field) and resolves the section's own `id` to
 * `procAnchorId`, so `ProcIndexRail` can always link to it, even before an
 * editor sets a custom `anchorId`. Omit `blockId`/`procLabel` for a block
 * that doesn't open on a procedure header (the hero/launch sections, which
 * render `ProcHeader` directly instead, inside their own bespoke layout).
 *
 * @param props.tone - Raw `sectionFields().tone` value.
 * @param props.joinPrevious - Raw `sectionFields().joinPrevious` value.
 * @param props.anchorId - Raw `sectionFields().anchorId` value; becomes the
 *   section's `id` (via `procAnchorId` once `blockId` is set).
 * @param props.blockId - The owning block's `id`, for its computed PROC
 *   number and its anchor fallback. Omit to render no `ProcHeader`.
 * @param props.procLabel - The block's own `procLabel` field; renders
 *   nothing if empty even when `blockId` is set.
 * @param props.procMeta - Right-aligned meta after `ProcHeader`'s rule
 *   (a version tag, a procedure count) — rare; most sections omit it.
 * @param props.procHeaderClassName - Extra classes merged onto the
 *   `ProcHeader` itself (its default is `mb-8`) — a block whose own
 *   section padding is already trimmed for a tight page (so the proc
 *   header's own margin becomes the next excess) can tighten this too,
 *   without touching `ProcHeader`'s default for every other section.
 * @param props.className - Extra classes for the outer `<section>`, merged
 *   after its default padding/border — a block that needs a different
 *   section-level rhythm (a tighter caption band, a closing CTA's deeper
 *   padding) overrides it here. The block still renders its own `Container`
 *   as a child; `SectionShell` does not supply one itself.
 * @param props.labelledBy - Id of the element that labels this section
 *   (usually its own heading), set as `aria-labelledby`.
 * @param props.children - The block's own content, including its own
 *   `Container`.
 */
export function SectionShell(props: {
  anchorId?: null | string
  blockId?: string
  children: ReactNode
  className?: string
  joinPrevious?: boolean | null
  labelledBy?: string
  procHeaderClassName?: string
  procLabel?: null | string
  procMeta?: ReactNode
  tone?: null | string | string[]
}) {
  const tone = readSelect({ value: props.tone, options: SECTION_TONES, fallback: "default" })
  const joinPrevious = Boolean(props.joinPrevious)
  const procNumber = useProcNumber(props.blockId)
  const sectionId = props.blockId
    ? procAnchorId({ anchorId: props.anchorId, blockId: props.blockId })
    : (props.anchorId ?? undefined)

  return (
    <section
      aria-labelledby={props.labelledBy}
      className={cn(
        "relative py-section md:py-section-md lg:py-section-xl",
        tone === "band" && "bg-card",
        joinPrevious ? "pt-0 md:pt-0 lg:pt-0" : "border-t border-border",
        props.className
      )}
      id={sectionId}
    >
      <ContainerRails />
      {props.procLabel ? (
        <Container>
          <ProcHeader
            className={props.procHeaderClassName}
            label={props.procLabel}
            meta={props.procMeta}
            number={procNumber}
          />
        </Container>
      ) : null}
      {props.children}
    </section>
  )
}
