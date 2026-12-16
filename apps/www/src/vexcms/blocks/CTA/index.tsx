"use client"

import type { BlockComponentProps } from "@vexcms/react"

import { buttonVariants } from "@vexcms/react"
import { Github } from "lucide-react"
import Link from "next/link"

import type { CtaBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { CopyButton } from "~/components/CopyButton"
import { createCommands, InstallCommand } from "~/components/InstallCommand"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { PACKAGE_MANAGERS, usePackageManager } from "~/lib/usePackageManager"
import { cn } from "~/lib/utils"

export { ctaBlock } from "./config"

/** The scaffold command every CTA terminal and install row starts from — fixed, not editable per page. */
const CTA_INSTALL_COMMAND = "pnpm create vexcms@alpha"
/** The install command's fixed confirmation line, shown under it in the terminal — same on every page. */
const CTA_INSTALL_OUTPUT = "a Next.js app with Convex, Better Auth and the admin panel, wired"
/** The CTA terminal's fixed window chrome — same on every page that shows it. */
const CTA_TERMINAL_LABEL = "~/my-app"
const CTA_TERMINAL_NOTE = "empty folder → your domain"

type CtaStep = NonNullable<CtaBlock["steps"]>[number]

/**
 * CTA — the page's closing band. `actions` renders in array order: the
 * first action as the primary button, the rest as outline buttons, with a
 * GitHub mark in front of any label whose link points at github.com.
 *
 * When `steps` carries lines the block switches to a 5/7 split: copy, the
 * pm-synced install row (`InstallCommand`, same persisted choice as the
 * hero's), and the actions on the left; a terminal on the right whose first
 * line is the same install command, followed by `steps` verbatim. With no
 * steps the block falls back to a left-aligned, terminal-less layout (the
 * services and brand pages).
 */
export default function CTABlock({ block }: BlockComponentProps) {
  const { actions, heading, steps, subheading } = block as CtaBlock
  const items = actions ?? []
  const terminalSteps = steps ?? []
  const hasTerminal = terminalSteps.length > 0

  return (
    <SectionShell tone="band">
      <Container>
        <div className={cn(hasTerminal ? "grid gap-10 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-16" : "grid gap-6 justify-items-start")}>
          <div className={cn("min-w-0", !hasTerminal && "max-w-[780px]")}>
            <h2 className="text-foreground type-h2">{heading}</h2>

            {subheading ? (
              <RichTextContent
                className={cn("mt-7 type-lead", !hasTerminal && "max-w-[620px]")}
                content={subheading}
                inline
              />
            ) : null}

            {hasTerminal ? (
              <div className="mt-4">
                <InstallCommand command={CTA_INSTALL_COMMAND} />
              </div>
            ) : null}

            {items.length > 0 ? (
              <div className="mt-4 flex w-full max-w-[320px] flex-col gap-3 sm:max-w-none sm:flex-row sm:flex-wrap">
                {items.map((action, index) => {
                  // A file under `public/` is not a route: `next/link` would
                  // prefetch its RSC payload (`?_rsc=…`) and 404.
                  const ActionLink = /\.\w+$/.test(action.href.split(/[?#]/)[0] ?? "") ? "a" : Link
                  const isGithub = /(^|\/\/)github\.com\//.test(action.href)
                  return (
                    <ActionLink
                      className={cn(
                        buttonVariants({ size: "lg", variant: index === 0 ? "default" : "outline" }),
                        MARKETING_BUTTON_SIZE,
                        "active:translate-y-px"
                      )}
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

          {hasTerminal ? <CTATerminal steps={terminalSteps} /> : null}
        </div>
      </Container>
    </SectionShell>
  )
}

/**
 * The install-row terminal: a window chrome, the pm-synced install line,
 * then every `steps[]` line verbatim.
 */
function CTATerminal({ steps }: { steps: CtaStep[] }) {
  const written = createCommands(CTA_INSTALL_COMMAND)
  const { manager, setManager } = usePackageManager({ initial: written?.written ?? "npm" })
  const firstCommand = written ? written.commands[manager] : CTA_INSTALL_COMMAND

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-[var(--color-code)] font-mono text-[12.5px]">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span>{CTA_TERMINAL_LABEL}</span>
        <span className="hidden sm:inline">{CTA_TERMINAL_NOTE}</span>
      </div>

      <ol className="flex flex-col px-4 py-[14px] leading-[1.7]">
        <li className="grid grid-cols-[28px_1fr] gap-2 pt-[2px] pb-[10px]">
          <span aria-hidden className="text-right text-primary">
            01
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span aria-hidden className="text-muted-foreground">
                $
              </span>
              <span className="flex-1 text-foreground">{firstCommand}</span>
              {written ? (
                <Select onValueChange={(value) => setManager(value!)} value={manager}>
                  <SelectTrigger aria-label="Package manager" className="h-6 w-[72px] shrink-0 border-none bg-transparent px-1.5 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PACKAGE_MANAGERS.map((candidate) => (
                      <SelectItem key={candidate} value={candidate}>
                        {candidate}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <CopyButton label="Copy install command" value={firstCommand} />
            </div>
            <p className="text-muted-foreground">
              <span aria-hidden className="text-primary">
                ✓{" "}
              </span>
              {CTA_INSTALL_OUTPUT}
            </p>
          </div>
        </li>

        {steps.map((step, index) => (
          <li className="grid grid-cols-[28px_1fr] gap-2 pt-[2px] pb-[10px]" key={`${step.command ?? step.note ?? "note"}-${index}`}>
            <span aria-hidden className="text-right text-primary">
              {String(index + 2).padStart(2, "0")}
            </span>
            <div>
              {step.command ? (
                <div className="flex items-center gap-2">
                  <span aria-hidden className="text-muted-foreground">
                    $
                  </span>
                  <span className="text-foreground">{step.command}</span>
                </div>
              ) : null}
              {step.output ? (
                <p className="text-muted-foreground">
                  <span aria-hidden className="text-primary">
                    ✓{" "}
                  </span>
                  {step.output}
                </p>
              ) : null}
              {step.note ? (
                <p className={cn("text-muted-foreground/70", !step.command && "italic")}># {step.note}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
