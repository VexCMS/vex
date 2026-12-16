import type { ReactNode } from "react"

import { readSelect } from "~/lib/readSelect"
import { SECTION_TONES } from "~/vexcms/fields/sectionFields"
import { ContainerRails } from "~/components/Container"
import { cn } from "~/lib/utils"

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
 * @param props.tone - Raw `sectionFields().tone` value.
 * @param props.joinPrevious - Raw `sectionFields().joinPrevious` value.
 * @param props.anchorId - Raw `sectionFields().anchorId` value; becomes the
 *   section's `id`.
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
  tone?: string | string[] | null
  joinPrevious?: boolean | null
  anchorId?: string | null
  className?: string
  labelledBy?: string
  children: ReactNode
}) {
  const tone = readSelect({ value: props.tone, options: SECTION_TONES, fallback: "default" })
  const joinPrevious = Boolean(props.joinPrevious)

  return (
    <section
      aria-labelledby={props.labelledBy}
      className={cn(
        "relative py-section md:py-section-md lg:py-section-xl",
        tone === "band" && "bg-card",
        joinPrevious ? "pt-0 md:pt-0 lg:pt-0" : "border-t border-border",
        props.className
      )}
      id={props.anchorId ?? undefined}
    >
      <ContainerRails />
      {props.children}
    </section>
  )
}
