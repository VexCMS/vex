"use client"

import type { CSSProperties, ReactNode } from "react"

import { Pause, Play, RotateCcw } from "lucide-react"
import { useId, useRef } from "react"

import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"

import type { ReelRenderedLine, ReelScript } from "./reelEngine"

import { Led } from "./Led"
import { highlightCodeLine } from "./syntax"
import { TerminalLog } from "./TerminalLog"
import { useAutoScrollToBottom } from "./useAutoScroll"
import { useReel } from "./useReel"
import { WindowChrome } from "./WindowChrome"

const CONTROL_ICON = { Pause, Replay: RotateCcw, Resume: Play }

/**
 * A Control Room reel: a bordered window group that plays a `ReelScript`
 * once it scrolls into view, loops with a hold + rewind when the script
 * says to, and settles to the finished file under reduced motion —
 * `design/reference/mission-control.css` `.reel`/`.reel-bar`/`.reel-body`.
 *
 * Used for the Local API and codegen demos today; any future `codeReel`-
 * style block composes this directly.
 *
 * @param props.twoColumn - Lays panes out `.reel.two`-style (side by side
 *   from 1024px) instead of stacked.
 */
export function Reel(props: { caption: string; className?: string; idleLabel: string; name: string; script: ReelScript; twoColumn?: boolean; }) {
  const captionId = useId()
  const { state, toggle, containerRef } = useReel({ idleLabel: props.idleLabel, script: props.script })
  const ControlIcon = CONTROL_ICON[state.controlLabel]

  return (
    <figure
      aria-labelledby={captionId}
      className={cn("grid min-w-0 gap-0", props.className)}
      data-reel={props.name}
      ref={containerRef}
    >
      <figcaption className="sr-only" id={captionId}>
        {props.caption}
      </figcaption>

      <div className="flex h-10 items-center gap-2.5 rounded-t-[4px] border border-hairline-strong bg-card py-0 pr-1.5 pl-3 font-label text-[11px] text-muted-foreground">
        <Led on />
        <span>{state.stateLabel}</span>
        <Button className="ml-auto" onClick={toggle} size="sm" variant="ghost">
          <ControlIcon className="size-3" />
          {state.controlLabel}
        </Button>
      </div>

      <div
        className="grid gap-3 rounded-b-[4px] border border-t-0 border-hairline-strong bg-panel p-3"
        data-rewinding={state.rewinding ? "" : undefined}
      >
        <div className={cn("grid min-w-0 gap-3", props.twoColumn && "lg:grid-cols-2")}>
          {props.script.panes.map((pane, index) => (
            <ReelPane key={index} lines={state.paneLines[index] ?? []} pane={pane} rewinding={state.rewinding} />
          ))}
        </div>
      </div>
    </figure>
  )
}

function ReelCodeLine({ line, wrap }: { line: ReelRenderedLine; wrap?: boolean }) {
  // The caret rides the clip-reveal edge: `--console-n` paces the reveal
  // over the line's full character count (so leading indentation — part of
  // `code`, invisible but still "typed" — takes its share of the time),
  // while the caret itself starts at the first visible glyph (`--console-d`
  // indent chars) and moves only across the remaining `--console-cn`
  // visible chars, landing exactly at the text's own end — never the
  // pane-width container `console-caret-move` used to span.
  const indentChars = typeof line.code === "string" ? (/^\s*/.exec(line.code)?.[0].length ?? 0) : 0
  const caretChars = Math.max(1, line.charCount - indentChars)
  return (
    <span
      aria-hidden={line.pending ? true : undefined}
      className={cn(
        "console-reel-line relative block",
        wrap && "pl-8 -indent-4 break-words whitespace-pre-wrap",
        !wrap && "whitespace-pre",
        line.isNew && "demo-rewindable",
        line.cls === "add" && "bg-foreground/5 shadow-[inset_2px_0_0_var(--color-primary)]"
      )}
      data-fade={line.fading ? "" : undefined}
      data-flash={line.flash ? "" : undefined}
      data-pending={line.pending ? "" : undefined}
      data-typing={line.typing ? "" : undefined}
      style={
        line.typing
          ? ({
              "--console-n": Math.max(1, line.charCount),
              "--console-d": indentChars,
              "--console-cn": caretChars,
            } as CSSProperties)
          : undefined
      }
    >
      <span className={cn("console-reel-line-in", wrap ? "block" : "inline-block align-top")}>
        {line.html ?? (line.code ? highlightCodeLine(line.code) : "\u00A0")}
      </span>
    </span>
  )
}

function ReelPane({ pane, lines, rewinding }: { lines: ReelRenderedLine[]; pane: ReelScript["panes"][number]; rewinding: boolean; }) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // Keeps the newest typed/inserted line in view as a pane fills past its
  // fixed height, until the user scrolls it themselves — stops for the
  // rest of the run, resuming once the loop rewinds and starts over.
  useAutoScrollToBottom(scrollRef, { dependency: lines, resetKey: rewinding })

  return (
    <div className={cn("flex min-w-0 flex-col border border-hairline-strong", pane.wide && "lg:col-span-2")}>
      <WindowChrome
        channel={pane.channel}
        end={pane.end}
        file={pane.file}
        label={pane.label}
        labelTone={pane.label === "You write" ? "authored" : "generated"}
      />
      {pane.terminal ? (
        <TerminalLog
          heightPx={pane.heightPx}
          lines={lines.map((line) => ({ flash: line.flash, html: line.html, isNew: line.isNew, text: line.code }))}
          rewinding={rewinding}
        />
      ) : (
        <div
          aria-label={`${pane.label}: ${pane.file}`}
          className="overflow-auto bg-(--color-codepane-bg) p-3"
          ref={scrollRef}
          role="region"
          style={{ height: pane.heightPx }}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
        >
          <pre className="font-mono text-[12px] leading-[1.6] text-(--color-codepane-fg)">
            <code>{renderReelLines(lines, pane.wrap)}</code>
          </pre>
        </div>
      )}
    </div>
  )
}

/**
 * Renders a pane's lines, wrapping each run of consecutive lines sharing
 * the same `closeupShift` (a trailing closer group's fixed, total reserved-
 * unit count) in one `.demo-closeup` span — ported from HomeHero's
 * `PipelineFrame.renderDemoLines` (Local API reel, developer review
 * 2026-12-21). The wrapper's key is the group's starting index, stable
 * across re-renders (this reel's panes are fixed-size — every reveal is a
 * `replaceAt`, never an `insertAt` that would move the group), so updating
 * `--demo-shift` on an already-mounted wrapper is what lets `.demo-closeup`'s
 * `transition: transform` animate the step-down instead of snapping; the
 * grouped lines inside it may still remount (a `quiet` re-`replaceAt` just
 * to update `closeupRevealed`), which is invisible since those carry no
 * fade/flash.
 */
function renderReelLines(lines: ReelRenderedLine[], wrap: boolean | undefined): ReactNode[] {
  const nodes: ReactNode[] = []
  let index = 0
  while (index < lines.length) {
    const groupShift = lines[index].closeupShift
    if (groupShift == null) {
      nodes.push(<ReelCodeLine key={lines[index].key} line={lines[index]} wrap={wrap} />)
      index += 1
      continue
    }
    const groupStart = index
    const group: ReelRenderedLine[] = []
    while (index < lines.length && lines[index].closeupShift === groupShift) {
      group.push(lines[index])
      index += 1
    }
    const shift = Math.max(0, groupShift - (group[0].closeupRevealed ?? 0))
    nodes.push(
      <span className="demo-closeup block" key={`closeup-${groupStart}`} style={{ "--demo-shift": shift } as CSSProperties}>
        {group.map((line) => (
          <ReelCodeLine key={line.key} line={line} wrap={wrap} />
        ))}
      </span>
    )
  }
  return nodes
}
