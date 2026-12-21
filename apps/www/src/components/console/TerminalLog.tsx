"use client"

import type { ReactNode } from "react"

import { useRef } from "react"

import { cn } from "~/lib/utils"

import { highlightTerminalLine } from "./syntax"
import { useAutoScrollToBottom } from "./useAutoScroll"

/** One printed terminal line — either raw text (highlighted through `highlightTerminalLine`) or already-built rich content. Pass exactly one of `html`/`text`. */
export interface TerminalLogLine {
  /** True only while this specific line is actively being revealed — gets the flash-in reveal (`.demo-flash-in`). Keep this `false` in a settled/reduced-motion/pre-hydration snapshot (even for an added line) so nothing flashes on first paint; true for the brief window a real loop reveals it. */
  flash?: boolean
  /** A pre-built, already-highlighted line (e.g. a reel script's own `html` steps). Takes priority over `text`. */
  html?: ReactNode
  /** An added line (not present before the loop's own first change) — gets the rewind fade (`.demo-rewindable`); inert unless the caller's `rewinding` is also true, so safe to leave on in a settled snapshot. Boot/settled-before-any-change lines don't. */
  isNew?: boolean
  /** Raw CLI text, highlighted via `highlightTerminalLine`. */
  text?: string
}

/**
 * The shared `vex dev` terminal body — CH 04 on the home hero, the wide
 * terminal pane on the Codegen reel (PROC 04): both print the CLI's own
 * real lines (`[vex] Change detected: <file>` → `Generated vex.types.ts`
 * → `Regenerated convex/vex.schema.ts`) and must look and move
 * identically (developer review 2026-12-17 — the two had drifted:
 * matching text content but no reveal animation on the hero, a flash
 * reveal but no "Change detected" line on the reel). One component now:
 *
 * - Auto-scroll: `scrollTop = scrollHeight` on every line added, inside
 *   this box's own `overflow-auto` — a `scrollTop` assignment never
 *   shows up in the Layout Instability API (confirmed empirically:
 *   scrolling moves an element's position relative to the viewport,
 *   which Chrome excludes from layout-shift scoring), so this costs
 *   nothing on either page's CLS budget.
 * - Fill, without ever overshooting it: `flex-1 min-h-0` with
 *   `flexBasis: heightPx` (not a fixed `height`, and not `minHeight`).
 *   On the hero, this pane's flex-col wrapper sits beside a taller
 *   grid-row sibling (the readout column) and CSS Grid's default
 *   `stretch` grows the *wrapper* to match; `flex-1` lets the terminal
 *   itself (the wrapper's only growing child) claim that same space, so
 *   its background always covers the pane's full resolved height
 *   (developer review 2026-12-18 — without `flex-1` the box stayed
 *   rigid at `heightPx` while its wrapper stretched around it, leaving
 *   an unfilled strip below). `min-h-0` is the other half: a flex
 *   item's default automatic minimum size is its *content* size, so
 *   once lines overflow the resolved height the box would otherwise
 *   keep growing with them instead of scrolling (developer review
 *   2026-12-19) — `min-h-0` lets it shrink to its flex-resolved share
 *   and hand overflow to `overflow-auto` instead. `flexBasis` (rather
 *   than `height`/`minHeight`) still reserves `heightPx` worth of
 *   natural size for the Grid's own stretch computation and for
 *   first-paint CLS, without capping how far `flex-grow` can take it.
 *   All of this resolves in the same CSS Grid/flex layout pass, so none
 *   of it costs any extra reflow.
 * - Flash-in reveal: `line.flash`'s `.demo-flash-in` (`console-flash`
 *   keyframe, background-only) plays once the moment it's true — for a
 *   genuinely new line's first mount (the common case, no clearing
 *   needed: React never remounts the same key twice), or, on the reel,
 *   re-plays for the length of its own true→false window if the caller
 *   toggles it. Keep it `false` in a settled/reduced-motion/pre-hydration
 *   snapshot — even for an `isNew` line — so nothing flashes on first
 *   paint before the loop has actually run.
 * - Rewind fade: `.demo-rewindable` (opacity only) on every `isNew` line,
 *   toggled by the caller's `data-rewinding` on this box — inert (and so
 *   safe to leave on) whenever `rewinding` isn't also true.
 *
 * Neither the flash nor the fade ever changes a line's box size, so none
 * of this costs any measured layout shift either.
 *
 * @param props.lines - Every line printed so far, boot/settled lines first.
 * @param props.rewinding - True during the loop's rewind beat.
 * @param props.heightPx - The box's natural height (118 on the hero, 124 on the Codegen reel) before `flex-1` either grows it to fill a taller pane or leaves it exactly here — the resolved height never changes afterward, however many lines print; overflow scrolls instead.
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
