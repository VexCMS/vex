import type { ReactNode } from "react"

import { cn } from "~/lib/utils"

import { ChannelTag } from "./ChannelTag"

/**
 * The chrome bar on a `.win`-style window/pane — `design/reference/
 * mission-control.css` `.win-h`: an optional `CH` tag, a mono label (ember
 * when it marks the hand-authored pane), the file/target name, and a
 * right-aligned `end` slot (a live status word, a scope note). Shared by
 * `Reel`'s own panes and any other block that draws a `.win` (the hero's
 * `vex dev` terminal, `access.ts`'s code column, a systems board header).
 *
 * @param props.label - Uppercase pane label, e.g. "You write"/"Vex generates".
 * @param props.labelTone - `"authored"` colours `label` in `--primary`, the
 *   one signal distinguishing hand-written input from generated output.
 */
export function WindowChrome(props: {
  channel?: string
  className?: string
  end?: ReactNode
  file?: ReactNode
  label?: string
  labelTone?: "authored" | "generated"
}) {
  return (
    <div
      className={cn(
        "flex h-9 shrink-0 items-center gap-2.5 border-b border-hairline-strong bg-card px-3 font-label text-[11px] text-muted-foreground",
        props.className
      )}
    >
      {props.channel ? <ChannelTag value={props.channel} /> : null}
      {props.label ? (
        <span
          className={cn(
            "shrink-0 tracking-[0.07em] uppercase",
            props.labelTone === "authored" ? "text-primary" : "text-muted-foreground"
          )}
        >
          {props.label}
        </span>
      ) : null}
      {props.file ? <span className="min-w-0 truncate text-foreground">{props.file}</span> : null}
      {props.end ? <span className="ml-auto min-w-0 truncate">{props.end}</span> : null}
    </div>
  )
}
