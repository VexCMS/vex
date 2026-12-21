"use client"

import type { BlockComponentProps } from "@vexcms/react"

import { buttonVariants } from "@vexcms/react"
import { Github } from "lucide-react"
import Link from "next/link"

import type { CtaBlock } from "~/vex.types"

import { ProcHeader } from "~/components/console/ProcHeader"
import { useProcNumber } from "~/components/console/ProcNumberProvider"
import { Container, ContainerRails } from "~/components/Container"
import { createCommands, InstallCommand } from "~/components/InstallCommand"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { usePackageManager } from "~/lib/usePackageManager"
import { cn } from "~/lib/utils"

import type { LaunchRow } from "./useLaunchReel"

import { LaunchReel } from "./LaunchReel"

export { ctaBlock } from "./config"

/** The scaffold command step 1 is always written for — fixed, not editable per page. */
const CTA_INSTALL_COMMAND = "pnpm create vexcms@alpha"

/**
 * A site-relative static asset (brand downloads, the brand kit zip, …): the
 * browser downloads it instead of navigating to it. `mailto:`/`tel:`/external
 * links also end in a dot-suffix (`mailto:a@b.dev`) but never start with `/`,
 * so they fall through untouched.
 */
const DOWNLOADABLE_HREF = /^\/[^?#]*\.(ico|jpe?g|pdf|png|svg|webp|zip)$/i
function downloadNameFor(href: string): string | undefined {
  if (!DOWNLOADABLE_HREF.test(href)) return undefined
  return href.split("/").pop()
}

type CtaStep = NonNullable<CtaBlock["steps"]>[number]

/**
 * CTA — the page's closing band. `actions` renders in array order: the
 * first action as the primary button, the rest as outline buttons, with a
 * GitHub mark in front of any label whose link points at github.com.
 *
 * When `steps` carries rows the block switches to the launch sequence: a
 * bespoke "∎" procedure (not `SectionShell`'s own `ProcHeader`, like the
 * hero), copy + the pm-synced install row + actions on the left, and
 * `LaunchReel` on the right — its first row's command synced to the same
 * package-manager choice as the hero's and this install row's
 * (`usePackageManager`). With no steps the block falls back to a plain,
 * header-less band (the services and brand pages' simple CTA).
 */
export default function CTABlock({ block }: BlockComponentProps<CtaBlock>) {
  const { actions, channel, heading, id, procLabel, procLabelRight, reelCaption, steps, subheading } = block
  const items = actions ?? []
  const launchSteps = steps ?? []
  const hasLaunch = launchSteps.length > 0
  const procNumber = useProcNumber(id)

  const written = createCommands(CTA_INSTALL_COMMAND)
  const { manager } = usePackageManager({ initial: written?.written ?? "npm" })
  const firstCommand = written ? written.commands[manager] : CTA_INSTALL_COMMAND

  const rows: LaunchRow[] = launchSteps.map((step, index) => ({
    label: step.label,
    lines: stepLines(step, index === 0 ? firstCommand : undefined),
  }))

  const body = (
    <div className={cn(hasLaunch ? "grid grid-cols-1 gap-10 lg:grid-cols-[5fr_7fr] lg:items-start lg:gap-14" : "grid gap-6 justify-items-start")}>
      <div className={cn("min-w-0", !hasLaunch && "max-w-[780px]")}>
        <h2 className="text-foreground type-h2">{heading}</h2>

        {subheading ? (
          <RichTextContent
            className={cn("mt-4 type-lead", !hasLaunch && "max-w-[620px]")}
            content={subheading}
            inline
          />
        ) : null}

        {hasLaunch ? (
          <div className="mt-6 grid w-fit max-w-full grid-cols-1 justify-self-start gap-4">
            <div className="w-full">
              <InstallCommand command={CTA_INSTALL_COMMAND} />
            </div>

            {items.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {items.map((action, index) => {
                  // A file under `public/` is not a route: `next/link` would
                  // prefetch its RSC payload (`?_rsc=…`) and 404.
                  const ActionLink = /\.\w+$/.test(action.href.split(/[?#]/)[0] ?? "") ? "a" : Link
                  const isGithub = /(^|\/\/)github\.com\//.test(action.href)
                  const downloadName = downloadNameFor(action.href)
                  return (
                    <ActionLink
                      className={cn(
                        buttonVariants({ size: "lg", variant: index === 0 ? "default" : "outline" }),
                        MARKETING_BUTTON_SIZE,
                        "flex-1 active:translate-y-px"
                      )}
                      download={downloadName}
                      href={action.href}
                      key={`${action.label}-${index}`}
                    >
                      {isGithub ? <Github className="size-4" /> : null}
                      {action.label}
                    </ActionLink>
                  )
                })}
              </div>
            ) : null}
          </div>
        ) : items.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {items.map((action, index) => {
              // A file under `public/` is not a route: `next/link` would
              // prefetch its RSC payload (`?_rsc=…`) and 404.
              const ActionLink = /\.\w+$/.test(action.href.split(/[?#]/)[0] ?? "") ? "a" : Link
              const isGithub = /(^|\/\/)github\.com\//.test(action.href)
              const downloadName = downloadNameFor(action.href)
              return (
                <ActionLink
                  className={cn(
                    buttonVariants({ size: "lg", variant: index === 0 ? "default" : "outline" }),
                    MARKETING_BUTTON_SIZE,
                    "active:translate-y-px"
                  )}
                  download={downloadName}
                  href={action.href}
                  key={`${action.label}-${index}`}
                >
                  {isGithub ? <Github className="size-4" /> : null}
                  {action.label}
                </ActionLink>
              )
            })}
          </div>
        ) : null}
      </div>

      {hasLaunch ? <LaunchReel caption={reelCaption ?? ""} channel={channel ?? undefined} rows={rows} /> : null}
    </div>
  )

  if (!hasLaunch) {
    return (
      <SectionShell tone="band">
        <Container>{body}</Container>
      </SectionShell>
    )
  }

  return (
    <section className="relative border-t border-border bg-card py-section md:py-section-md lg:py-section-xl" id={id}>
      <ContainerRails />
      <Container>
        <ProcHeader label={procLabel ?? "Launch sequence"} meta={procLabelRight} number={procNumber ?? "∎"} />

        {body}
      </Container>
    </section>
  )
}

// One launch step's lines, in display order (command, then output, then note).
function stepLines(step: CtaStep, overrideCommand: string | undefined): { key: string; kind: "command" | "note" | "output"; text: string }[] {
  const lines: { key: string; kind: "command" | "note" | "output"; text: string }[] = []
  if (step.command) {
    lines.push({ key: `${step.label}-cmd`, kind: "command", text: overrideCommand ?? step.command })
  }
  if (step.output) {
    lines.push({ key: `${step.label}-out`, kind: "output", text: step.output })
  }
  if (step.note) {
    lines.push({ key: `${step.label}-note`, kind: "note", text: step.note })
  }
  return lines
}
