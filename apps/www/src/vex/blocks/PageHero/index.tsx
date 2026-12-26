"use client"

import type { BlockComponentProps } from "@vexcms/react"

import { buttonVariants } from "@vexcms/react"
import Link from "next/link"

import type { PageHeroBlock } from "~/vex.types"

import { ProcHeader } from "~/components/console/ProcHeader"
import { useProcCount } from "~/components/console/ProcNumberProvider"
import { Container, ContainerRails } from "~/components/Container"
import { RichTextContent } from "~/components/RichTextContent"
import { usePageUpdatedAt } from "~/context/PageMetaContext"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { cn } from "~/lib/utils"

export { pageHeroBlock } from "./config"

const UPDATED_AT_FORMAT = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
})

/**
 * PageHero — the compact Control Room hero every interior page opens with
 * (features, roadmap, founding, services, brand, accessibility):
 * `design/reference/mission-control.css` `.crh.compact`. A `ProcHeader`
 * ("PROC 00 · {procLabel} ── N procedures", the right-side meta computed
 * from this page's own procedure count — Decision 4), a display heading,
 * and a side column of lead + CTAs. Roadmap is the one page that still
 * sets `statusChip`, rendered below the CTAs.
 *
 * No pill and no install row here — those stay on `home_hero`'s full
 * hero; this is the lighter "compact" variant every other page shares.
 */
export default function PageHeroBlock({ block }: BlockComponentProps<PageHeroBlock>) {
  const {
    heading,
    lead,
    primaryCtaHref,
    primaryCtaLabel,
    procLabel,
    procLabelRight,
    secondaryCtaHref,
    secondaryCtaLabel,
    statusChip,
  } = block

  const hasPrimary = Boolean(primaryCtaLabel && primaryCtaHref)
  const hasSecondary = Boolean(secondaryCtaLabel && secondaryCtaHref)
  const updatedAt = usePageUpdatedAt()
  const procCount = useProcCount()

  const resolvedStatusChip = statusChip
    ? statusChip.replace("{updatedAt}", updatedAt ? formatUpdatedAt(updatedAt) : "just now")
    : null

  // `/founding` and `/accessibility` are the two pages whose own content
  // (the offer card, the FAQ accordion) is tall enough to overflow a
  // 1031px-tall viewport; every other `PageHero` caller keeps the default
  // spacing. Scoped by `block.id`, not a field — there is no CMS knob for
  // this, just a page-specific layout fix.
  const isTightHero = block.id === "founding-hero" || block.id === "accessibility-hero"

  return (
    <section
      aria-labelledby="page-hero-heading"
      className={cn("relative pt-10 pb-6 lg:pt-6", isTightHero && "lg:pt-2 lg:pb-2")}
    >
      <ContainerRails />
      <Container>
        <ProcHeader
          className={isTightHero ? "xl:mb-2" : undefined}
          label={procLabel}
          meta={procLabelRight ?? `${procCount} procedure${procCount === 1 ? "" : "s"}`}
          number="00"
        />
        <div className="grid gap-7 lg:grid-cols-[7fr_5fr] lg:items-start lg:gap-14">
          <h1 className="type-display" id="page-hero-heading" style={{ marginTop: "-0.056em" }}>
            {heading}
          </h1>

          <div className="grid grid-cols-1 content-end gap-5">
            {lead ? (
              <RichTextContent className="min-w-0 type-lead richtext-tight lg:text-[17px]" content={lead} inline />
            ) : null}

            {hasPrimary || hasSecondary ? (
              <div className="flex flex-wrap gap-[10px]">
                {hasPrimary ? (
                  <Link className={cn(buttonVariants(), MARKETING_BUTTON_SIZE)} href={primaryCtaHref ?? "/"}>
                    {primaryCtaLabel}
                  </Link>
                ) : null}
                {hasSecondary ? (
                  <Link
                    className={cn(buttonVariants({ variant: "outline" }), MARKETING_BUTTON_SIZE)}
                    href={secondaryCtaHref ?? "/"}
                  >
                    {secondaryCtaLabel}
                  </Link>
                ) : null}
              </div>
            ) : null}

            {resolvedStatusChip ? (
              <span className="inline-flex max-w-full items-center gap-1.5 self-start rounded-md border border-border bg-background px-[7px] py-[5px] font-mono text-[11px] font-medium text-muted-foreground sm:whitespace-nowrap">
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--color-live)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-live)_22%,transparent)]" />
                {resolvedStatusChip}
              </span>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  )
}

/** Formats a page's `updatedAt` deterministically — a fixed locale and UTC, so
 *  the server and client render agree regardless of the visitor's locale or
 *  timezone (otherwise React throws a hydration mismatch). */
function formatUpdatedAt(timestamp: number): string {
  return UPDATED_AT_FORMAT.format(new Date(timestamp))
}
