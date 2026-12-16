"use client"

import type { BlockComponentProps } from "@vexcms/react"
import type { RichTextDocument } from "@vexcms/core"

import { buttonVariants } from "@vexcms/react"
import { ArrowRight, Github } from "lucide-react"
import Link from "next/link"
import { lazy, Suspense } from "react"

import { Container } from "~/components/Container"
import { InstallCommand } from "~/components/InstallCommand"
import { ShaderStill } from "~/components/HeroShader/ShaderStill"
import { RichTextContent } from "~/components/RichTextContent"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { useHasMounted } from "~/lib/useHasMounted"
import { cn } from "~/lib/utils"

import { AdminFieldsPreview } from "./AdminFieldsPreview"
import { DEMO_FIELD_ORDER, WATCHING_STATUS } from "./demoPlayback"
import { PipelineFrame } from "./PipelineFrame"
import { buildConfigLines, buildSchemaLines, type DemoPipelineBlockData } from "./pipelineData"

export { homeHeroBlock } from "./config"

interface HomeHeroFact {
  label?: string
  value?: string
}

interface HomeHeroData {
  demoAdminPreview?: string
  demoAdminTitle?: string
  demoStatusDone?: string
  demoStatusIdle?: string
  facts?: HomeHeroFact[]
  heading: string
  id: string
  installCommand?: string
  lead?: RichTextDocument
  pillHref?: string
  pillText?: string
  primaryCtaHref?: string
  primaryCtaLabel?: string
  secondaryCtaHref?: string
  secondaryCtaLabel?: string
}

/**
 * The loop's very first frame — empty file, `title` about to be typed, no
 * Admin fields yet — rendered with no client JS behind it: the
 * server-sent placeholder below, and the live island's own first paint
 * before its effect starts the loop. Both render this exact frame so
 * hydration swaps one for the other with nothing visibly moving.
 */
function SettledPipeline(props: { block: DemoPipelineBlockData }) {
  return (
    <PipelineFrame
      activeTab="config"
      adminPreview={props.block.adminPreview ?? ""}
      adminSlot={null}
      adminTitle={props.block.adminTitle ?? ""}
      configLines={buildConfigLines({ fields: [], freshField: null, typingField: DEMO_FIELD_ORDER[0] })}
      freshField={null}
      schemaLines={buildSchemaLines({ fields: [], freshField: null })}
      status={WATCHING_STATUS}
      title=""
      toggleLabel="Pause"
      togglePlaying
    />
  )
}

const DemoPipelineChunk = lazy(() => import("./DemoPipeline").then((mod) => ({ default: mod.DemoPipeline })))

function HeroDemoLive(props: { block: DemoPipelineBlockData }) {
  const mounted = useHasMounted()

  if (!mounted) {
    return <SettledPipeline block={props.block} />
  }

  return (
    <Suspense fallback={<SettledPipeline block={props.block} />}>
      <DemoPipelineChunk block={props.block} />
    </Suspense>
  )
}

/**
 * `home_hero` — the landing hero, its live config → schema → admin demo,
 * and the facts row, as the one `<section>` the design renders them in
 * (`heroFull()` + `pipeline()`). The shader is a full-bleed background
 * behind the whole section (`ShaderStill`'s CSS poster, never the live
 * R3F island — same choice the old `Hero` block made), not confined to a
 * column; the demo sits full-width below the copy, not beside it — the
 * design's own CSS never puts them in a side-by-side grid.
 */
export default function HomeHeroBlock({ block }: BlockComponentProps) {
  const data = block as unknown as HomeHeroData
  const facts = data.facts ?? []

  const demoBlock: DemoPipelineBlockData = {
    adminPreview: data.demoAdminPreview,
    adminTitle: data.demoAdminTitle,
    statusDone: data.demoStatusDone,
    statusIdle: data.demoStatusIdle,
  }

  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden pt-10 md:pt-16 xl:pt-[88px]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-full" data-slot="hero-bg">
        <ShaderStill className="size-full" variant="hero" />
      </div>
      <Container className="relative">
        <div className="grid min-w-0 max-w-[640px] grid-cols-1 gap-[22px] justify-items-start">
          {data.pillText ? (
            data.pillHref ? (
              <Link
                className="group inline-flex items-center gap-2 rounded-4xl border border-border bg-card py-[6px] pr-[10px] pl-2 text-[12px] leading-none font-medium text-muted-foreground transition-colors duration-[180ms] ease-[var(--ease-emphasized)] hover:border-primary/40"
                href={data.pillHref}
              >
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--color-live)]" />
                {data.pillText}
                <ArrowRight className="size-3 text-muted-foreground transition-colors duration-[180ms] group-hover:text-primary" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-4xl border border-border bg-card px-3 py-[6px] text-[12px] leading-none font-medium text-muted-foreground">
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--color-live)]" />
                {data.pillText}
              </span>
            )
          ) : null}

          <h1 className="max-w-[18ch] type-display" id="hero-heading">
            {data.heading}
          </h1>

          {data.lead ? <RichTextContent className="max-w-[60ch] type-lead" content={data.lead} inline /> : null}

          {data.primaryCtaLabel || data.secondaryCtaLabel ? (
            <div className="flex w-full max-w-[320px] flex-col gap-3 sm:max-w-none sm:flex-row">
              {data.primaryCtaLabel && data.primaryCtaHref ? (
                <Link
                  className={cn(buttonVariants({ size: "lg" }), MARKETING_BUTTON_SIZE, "active:translate-y-px")}
                  href={data.primaryCtaHref}
                >
                  {data.primaryCtaLabel}
                </Link>
              ) : null}
              {data.secondaryCtaLabel && data.secondaryCtaHref ? (
                <Link
                  className={cn(
                    buttonVariants({ size: "lg", variant: "outline" }),
                    MARKETING_BUTTON_SIZE,
                    "active:translate-y-px"
                  )}
                  href={data.secondaryCtaHref}
                >
                  <Github className="size-4" /> {data.secondaryCtaLabel}
                </Link>
              ) : null}
            </div>
          ) : null}

          {data.installCommand ? <InstallCommand command={data.installCommand} /> : null}
        </div>

        <div className="relative mt-10 xl:mt-14">
          <HeroDemoLive block={demoBlock} />
        </div>

        {facts.length > 0 ? (
          <div className="relative mt-10 grid grid-cols-2 border-t border-border md:grid-cols-4">
            {facts.map((fact, index) => (
              <div
                className={cn(
                  "grid gap-0.5 border-b border-border py-4 md:border-b-0 md:py-5",
                  index % 2 === 0 ? "pr-3" : "border-l border-border pl-3",
                  "md:border-l-0 md:pr-5 md:pl-0",
                  index > 0 && "md:border-l md:border-border md:pl-5"
                )}
                key={`${fact.label}-${index}`}
              >
                <b className="font-mono text-[22px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
                  {fact.value}
                </b>
                <span className="font-mono text-xs text-muted-foreground">{fact.label}</span>
              </div>
            ))}
          </div>
        ) : null}
      </Container>
    </section>
  )
}
