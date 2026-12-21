"use client"

import type { ReactNode } from "react"

import { useRef } from "react"

import { cn } from "~/lib/utils"

import { highlightTerminalLine } from "./syntax"
import { useAutoScrollToBottom } from "./useAutoScroll"

/** One printed terminal line — either raw text (highlighted via `highlightTerminalLine`) or already-built rich content. Pass exactly one of `html`/`text`. */
export interface TerminalLogLine {
  /** True only while this specific line is actively being revealed (flash-in reveal). Keep `false` in a settled/pre-hydration snapshot so nothing flashes on first paint. */
  flash?: boolean
  /** A pre-built, already-highlighted line (e.g. a reel script's own `html` steps). Takes priority over `text`. */
  html?: ReactNode
  /** An added line (not present before the loop's first change) — gets the rewind fade, inert unless `rewinding` is also true. */
  isNew?: boolean
  /** Raw CLI text, highlighted via `highlightTerminalLine`. */
  text?: string
}

/**
 * The shared `vex dev` terminal body — CH 04 on the home hero and the
 * Codegen reel's wide terminal pane. Both print the CLI's own real lines
 * and must look and move identically; one component now instead of two
 * that had drifted.
 *
 * Fills its pane without overshooting: `flex-1 min-h-0` with
 * `flexBasis: heightPx` reserves natural size for first-paint CLS while
 * letting `flex-grow` claim a taller sibling's stretch, and `min-h-0`
 * hands overflow to `overflow-auto` instead of growing with the content.
 *
 * `line.flash` plays a background-only flash-in once; `isNew` lines get a
 * rewind fade toggled by `rewinding`. Neither changes box size, so none of
 * this costs measured layout shift. Scrolling (`scrollTop = scrollHeight`)
 * doesn't either — Chrome excludes it from layout-shift scoring.
 *
 * @param props.lines - Every line printed so far, boot/settled lines first.
 * @param props.rewinding - True during the loop's rewind beat.
 * @param props.heightPx - The box's natural height before `flex-1` grows or caps it; the resolved height never changes afterward.
 */
export function TerminalLog(props: { heightPx: number; lines: readonly TerminalLogLine[]; rewinding?: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const lineCount = props.lines.length

  // Keeps the newest printed line in view, until the user scrolls the
  // terminal themselves — stops for the rest of the run, resuming once
  // the loop rewinds and starts over (one convention with `Reel`'s code
  // panes — `~/components/console/useAutoScroll`, developer review
  // 2026-12-22).
  useAutoScrollToBottom(scrollRef, { dependency: lineCount, resetKey: props.rewinding })

  return (
    <div
      aria-label="vex dev terminal output"
      className="min-h-0 min-w-0 flex-1 overflow-auto bg-(--color-code) px-4 py-2.5"
      data-rewinding={props.rewinding ? "" : undefined}
      ref={scrollRef}
      role="region"
      style={{ flexBasis: props.heightPx }}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
    >
      <pre className="font-mono text-xs leading-[1.7] whitespace-pre">
        <code>
          {props.lines.map((line, index) => (
            <span className={cn("block", line.isNew && "demo-rewindable", line.flash && "demo-flash-in")} key={index}>
              {line.html ?? (line.text ? highlightTerminalLine(line.text) : null)}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
