"use client"

import type { BlockComponentProps } from "@vexcms/react"

import { buttonVariants } from "@vexcms/react"
import { ArrowRight, Github } from "lucide-react"
import Link from "next/link"
import { lazy, Suspense } from "react"

import type { HomeHeroBlock } from "~/vex.types"

import { ProcHeader } from "~/components/console/ProcHeader"
import { Container, ContainerRails } from "~/components/Container"
import { InstallCommand } from "~/components/InstallCommand"
import { RichTextContent } from "~/components/RichTextContent"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { useHasMounted } from "~/lib/useHasMounted"
import { cn } from "~/lib/utils"

import packageJson from "../../../../package.json"
import { buildConfigLines, buildSchemaLines, DEFAULT_DEMO_CAPTION, type DemoPipelineBlockData } from "./pipelineData"
import { DemoWallExtras, PipelineFrame } from "./PipelineFrame"

export { homeHeroBlock } from "./config"

/**
 * The loop's very first frame — empty file, `title` about to be typed, no
 * Admin fields yet — rendered with no client JS behind it: the
 * server-sent placeholder below, and the live island's own first paint
 * before its effect starts the loop. Both render this exact frame so
 * hydration swaps one for the other with nothing visibly moving.
 */
function SettledPipeline(props: { block: DemoPipelineBlockData; readoutChannel: string; terminalChannel: string }) {
  return (
    <>
      <PipelineFrame
        activeTab="config"
        adminPreview={props.block.adminPreview ?? ""}
        adminSlot={null}
        adminTitle={props.block.adminTitle ?? ""}
        caption={props.block.demoCaption ?? DEFAULT_DEMO_CAPTION}
        configLines={buildConfigLines({ fields: [], freshField: null, typingField: "title" })}
        freshField={null}
        schemaLines={buildSchemaLines({ fields: [], freshField: null })}
        status={props.block.statusIdle ?? ""}
        title=""
        toggleLabel="Pause"
        togglePlaying
      />
      <DemoWallExtras fields={[]} readoutChannel={props.readoutChannel} terminalChannel={props.terminalChannel} />
    </>
  )
}

const DemoPipelineChunk = lazy(() => import("./DemoPipeline").then((mod) => ({ default: mod.DemoPipeline })))

/**
 * `home_hero` — PROC 00 Overview: pill/heading on the left, lead/CTAs/
 * install bottom-aligned on the right (`crh-grid`), the wall below (the
 * live config → schema → admin pipeline demo, the `vex dev` terminal at
 * CH 04 and the readout at CH 05 — `design/reference/redesign.js`'s
 * `crHome()`), and the home rail (state/last save/schema ms from the
 * demo's own events, plus this block's own fact fields) directly above
 * the section, matching `crPage()`'s own placement between the header and
 * `<main>`.
 */
export default function HomeHeroBlockRenderer({ block }: BlockComponentProps<HomeHeroBlock>) {
  const data = block
  const procLabel = data.procLabel ?? "Overview"
  const terminalChannel = data.terminalChannel ?? "CH 04"
  const readoutChannel = data.readoutChannel ?? "CH 05"

  const demoBlock: DemoPipelineBlockData = {
    adminPreview: data.demoAdminPreview,
    adminTitle: data.demoAdminTitle,
    demoCaption: data.demoCaption,
    statusDone: data.demoStatusDone,
    statusIdle: data.demoStatusIdle,
  }

  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden pt-10 pb-16 lg:pt-4 lg:pb-8">
      <ContainerRails />
      <Container>
        <ProcHeader className="lg:mb-7" label={procLabel} meta={data.procLabelRight ?? packageJson.version} number="00" />
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-14">
          <div className="grid grid-cols-1 justify-items-start">
            {data.pillText ? (
              data.pillHref ? (
                <Link
                  className="group mb-[22px] lg:mb-2 inline-flex items-center gap-2 rounded-4xl border border-border bg-card py-[6px] pr-[10px] pl-2 text-[12px] leading-none font-medium text-muted-foreground transition-colors duration-[180ms] ease-[var(--ease-emphasized)] hover:border-primary/40"
                  href={data.pillHref}
                >
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--color-live)]" />
                  {data.pillText}
                  <ArrowRight className="size-3 text-muted-foreground transition-colors duration-[180ms] group-hover:text-primary" />
                </Link>
              ) : (
                <span className="mb-[22px] lg:mb-2 inline-flex items-center gap-2 rounded-4xl border border-border bg-card px-3 py-[6px] text-[12px] leading-none font-medium text-muted-foreground">
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--color-live)]" />
                  {data.pillText}
                </span>
              )
            ) : null}

            <h1 className="max-w-[18ch] type-display" id="hero-heading">
              {data.heading}
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-0 lg:[transform:translateY(-13px)]">
            {data.lead ? <RichTextContent className="max-w-[60ch] type-lead richtext-tight" content={data.lead} inline /> : null}

            {data.primaryCtaLabel || data.secondaryCtaLabel || data.installCommand ? (
              <div className="-mt-1.5 grid w-fit max-w-full grid-cols-1 justify-self-start gap-1.5">
                {data.primaryCtaLabel || data.secondaryCtaLabel ? (
                  <div className="flex flex-wrap gap-3">
                    {data.primaryCtaLabel && data.primaryCtaHref ? (
                      <Link
                        className={cn(buttonVariants({ size: "lg" }), MARKETING_BUTTON_SIZE, "flex-1 active:translate-y-px")}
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
                          "flex-1 active:translate-y-px"
                        )}
                        href={data.secondaryCtaHref}
                      >
                        <Github className="size-4" /> {data.secondaryCtaLabel}
                      </Link>
                    ) : null}
                  </div>
                ) : null}

                {data.installCommand ? (
                  <div className="w-full">
                    <InstallCommand command={data.installCommand} />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="relative mt-11 lg:mt-3 grid gap-3">
          <HeroDemoLive block={demoBlock} readoutChannel={readoutChannel} terminalChannel={terminalChannel} />
        </div>
      </Container>
    </section>
  )
}
function HeroDemoLive(props: { block: DemoPipelineBlockData; readoutChannel: string; terminalChannel: string }) {
  const mounted = useHasMounted()

  if (!mounted) {
    return <SettledPipeline block={props.block} readoutChannel={props.readoutChannel} terminalChannel={props.terminalChannel} />
  }

  return (
    <Suspense
      fallback={<SettledPipeline block={props.block} readoutChannel={props.readoutChannel} terminalChannel={props.terminalChannel} />}
    >
      <DemoPipelineChunk block={props.block} readoutChannel={props.readoutChannel} terminalChannel={props.terminalChannel} />
    </Suspense>
  )
}
