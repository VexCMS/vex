"use client"

import type { CSSProperties } from "react"

import { Pause, Play } from "lucide-react"
import { useId } from "react"

import { Led } from "~/components/console/Led"
import { highlightTerminalLine } from "~/components/console/syntax"
import { WindowChrome } from "~/components/console/WindowChrome"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"

import type { LaunchLine, LaunchRow } from "./useLaunchReel"

import { useLaunchReel } from "./useLaunchReel"

/**
 * The CTA's launch sequence — `design/reference/mission-control.css`
 * `.reel.launch`/`.lseq`/`.lrow`. Every row sits on the same line as its
 * command/output/note; the step label aligns with the row's first command
 * line from `md` on (`.lst` becomes a bordered left column). A long line
 * wraps with a hanging indent (`pl-[30px] -indent-4`) rather than
 * scrolling, same as the reference's `.lrow pre.code .ln`. Unlike `Reel`
 * (which types new lines into a pane), every line here is already in the
 * DOM from first paint — playback only reveals them, so there is no layout
 * shift to settle after mount.
 *
 * @param props.channel - `CH 08`-style tag on the terminal's chrome.
 * @param props.rows - One row per launch step, already split into lines.
 */
export function LaunchReel(props: { caption: string; channel?: string; className?: string; rows: readonly LaunchRow[] }) {
  const captionId = useId()
  const { containerRef, revealedCount, animatingIndex, mode, toggle } = useLaunchReel(props.rows)

  const stateLabel = mode === "playing" ? "playing" : mode === "paused" ? "paused" : "sequence complete"

  const rowLengths = props.rows.map((row) => row.lines.length)
  const rowStarts = rowLengths.map((_length, index) => rowLengths.slice(0, index).reduce((sum, n) => sum + n, 0))

  return (
    <figure aria-labelledby={captionId} className={cn("grid min-w-0 gap-0", props.className)} ref={containerRef}>
      <figcaption className="sr-only" id={captionId}>
        {props.caption}
      </figcaption>

      <div className="flex h-10 items-center gap-2.5 rounded-t-[4px] border border-hairline-strong bg-card px-3 font-label text-[11px] text-muted-foreground">
        <Led on={mode !== "paused"} />
        <span className="min-w-[18ch]">{stateLabel}</span>
        {mode === "playing" || mode === "paused" ? (
          <Button className="ml-auto" onClick={toggle} size="sm" variant="ghost">
            {mode === "playing" ? <Pause className="size-3" /> : <Play className="size-3" />}
            {mode === "playing" ? "Pause" : "Resume"}
          </Button>
        ) : null}
      </div>

      <div className="min-w-0 rounded-b-[4px] border border-t-0 border-hairline-strong bg-panel p-3">
        <div className="min-w-0 overflow-hidden rounded-[4px] border border-hairline-strong">
          <WindowChrome channel={props.channel} end="empty folder → your domain" file="~/my-app" label="Terminal" />
          <ol className="m-0 list-none p-0 py-1.5">
            {props.rows.map((row, rowIndex) => {
              const start = rowStarts[rowIndex] ?? 0
              const done = revealedCount > start + row.lines.length - 1
              return (
                <LaunchRowView
                  done={done}
                  key={`${row.label}-${rowIndex}`}
                  lineStart={start}
                  row={row}
                  rowIndex={rowIndex}
                  state={{ animatingIndex, revealedCount }}
                />
              )
            })}
          </ol>
        </div>
      </div>
    </figure>
  )
}

/** The literal `$ `/`✓ `/`# ` prefix every launch line's kind renders with — matching `highlightTerminalLine`'s own convention, so an already-tagged `[vex] …` output line isn't double-prefixed with a checkmark. */
function launchLineText(line: LaunchLine): string {
  if (line.kind === "command") {return `$ ${line.text}`}
  if (line.kind === "note") {return line.text.startsWith("#") ? line.text : `# ${line.text}`}
  return line.text.startsWith("[vex]") || line.text.startsWith("✓") ? line.text : `✓ ${line.text}`
}

function LaunchLineView(props: { animating: boolean; line: LaunchLine; revealed: boolean }) {
  const { line } = props
  const isCommand = line.kind === "command"
  const text = launchLineText(line)
  // The caret waits out the "$ " prefix (`--console-d`) then crosses only
  // the command's own chars (`--console-cn`) — same rule as `Reel`'s own
  // caret, scoped to this line's text instead of the pane's width.
  const caretChars = Math.max(1, line.text.length)

  return (
    <span
      className={cn(
        "console-reel-line relative block pl-[30px] -indent-4 break-words whitespace-pre-wrap",
        !props.revealed && !props.animating && "invisible",
        line.kind === "note" && "italic"
      )}
      data-flash={props.animating && !isCommand ? "" : undefined}
      data-typing={props.animating && isCommand ? "" : undefined}
      style={
        props.animating
          ? ({
              "--console-n": Math.max(1, text.length),
              "--console-d": isCommand ? 2 : 0,
              "--console-cn": caretChars,
            } as CSSProperties)
          : undefined
      }
    >
      <span className="console-reel-line-in">{highlightTerminalLine(text)}</span>
    </span>
  )
}

function LaunchRowView(props: {
  done: boolean
  lineStart: number
  row: LaunchRow
  rowIndex: number
  state: { animatingIndex: null | number; revealedCount: number }
}) {
  return (
    <li
      className={cn(
        "grid grid-cols-1 border-t border-border first:border-t-0 md:grid-cols-[188px_minmax(0,1fr)] lg:grid-cols-[206px_minmax(0,1fr)]"
      )}
    >
      <span
        className={cn(
          "flex items-center gap-2 px-3.5 pt-2.5 pb-0.5 font-label text-[11.5px] transition-colors duration-200 md:items-start md:border-r md:border-border md:py-3 lg:py-2.5",
          props.done ? "text-foreground" : "text-muted-foreground"
        )}
      >
        <Led className="mt-0.5" on={props.done} />
        <span className="font-semibold">{String(props.rowIndex + 1).padStart(2, "0")}</span>
        <span className="min-w-0">{props.row.label}</span>
      </span>

      <pre className="min-w-0 px-3.5 py-1 font-mono text-[12px] leading-[1.6] md:py-2.5">
        <code className="grid gap-0.5">
          {props.row.lines.map((line, index) => {
            const absoluteIndex = props.lineStart + index
            return (
              <LaunchLineView
                animating={props.state.animatingIndex === absoluteIndex}
                key={line.key}
                line={line}
                revealed={props.state.revealedCount > absoluteIndex}
              />
            )
          })}
        </code>
      </pre>
    </li>
  )
}
