"use client"

import type { BlockComponentProps } from "@vexcms/react"

import { buttonVariants } from "@vexcms/react"
import Link from "next/link"

import type { PageHeroBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { Eyebrow } from "~/components/Eyebrow"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"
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

/** Formats a page's `updatedAt` deterministically — a fixed locale and UTC, so
 *  the server and client render agree regardless of the visitor's locale or
 *  timezone (otherwise React throws a hydration mismatch). */
function formatUpdatedAt(timestamp: number): string {
  return UPDATED_AT_FORMAT.format(new Date(timestamp))
}

/**
 * PageHero — the compact page-header band shared by every interior page
 * (features, roadmap, founding, services): a mono eyebrow, a display
 * heading, a lead, up to two CTAs, and an optional live `statusChip`
 * sourced from the page's own `updatedAt`.
 */
export default function PageHeroBlock({ block }: BlockComponentProps) {
  const {
    eyebrow,
    heading,
    lead,
    primaryCtaHref,
    primaryCtaLabel,
    secondaryCtaHref,
    secondaryCtaLabel,
    statusChip,
  } = block as PageHeroBlock

  const hasPrimary = Boolean(primaryCtaLabel && primaryCtaHref)
  const hasSecondary = Boolean(secondaryCtaLabel && secondaryCtaHref)
  const updatedAt = usePageUpdatedAt()

  const resolvedStatusChip = statusChip
    ? statusChip.replace("{updatedAt}", updatedAt ? formatUpdatedAt(updatedAt) : "just now")
    : null

  return (
    <SectionShell
      className="border-b border-border pt-12 pb-10 md:pt-20 md:pb-16 lg:pt-26 lg:pb-20"
      labelledBy="page-hero-heading"
    >
      <Container>
        <div className="flex max-w-[820px] flex-col gap-[18px]">
          {eyebrow ? <Eyebrow className="mb-0">{eyebrow}</Eyebrow> : null}

          <h1 className="type-display" id="page-hero-heading">
            {heading}
          </h1>

          {lead ? <RichTextContent className="type-lead" content={lead} inline /> : null}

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
            <span className="inline-flex items-center gap-1.5 self-start rounded-md border border-border bg-background px-[7px] py-[5px] font-mono text-[11px] font-medium whitespace-nowrap text-muted-foreground">
              <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--color-live)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-live)_22%,transparent)]" />
              {resolvedStatusChip}
            </span>
          ) : null}
        </div>
      </Container>
    </SectionShell>
  )
}
