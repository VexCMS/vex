import type { ReactNode } from "react"

import { cn } from "~/lib/utils"

/**
 * The procedure header every Control Room section opens with — "PROC 01 ·
 * Your config ───── 0.1.0-alpha" — `design/reference/mission-control.css`
 * `.proc-h`. Replaces `Eyebrow` inside the Control Room skin.
 *
 * `SectionShell` renders this itself from its own `procLabel`/`blockId`
 * props for the common case; a hero/launch section with its own bespoke
 * layout (no `SectionShell`) renders it directly, usually with `meta` set
 * (the site version, or "N procedures").
 *
 * @param props.number - The computed PROC number (`useProcNumber`). Falls
 *   back to "00" so a caller never renders a bare "PROC" before the number
 *   resolves.
 * @param props.label - The block's own `procLabel` field value.
 * @param props.meta - Right-aligned, after the rule — a version tag, a
 *   procedure count. Omitted on most sections.
 */
export function ProcHeader(props: { className?: string; label: string; meta?: ReactNode; number?: string; }) {
  return (
    <div className={cn("mb-8 flex items-center gap-3 type-label", props.className)}>
      <span className="inline-flex shrink-0 items-center gap-2 font-semibold text-foreground">
        <span aria-hidden className="block size-1.5 rounded-[1px] bg-primary" />
        PROC {props.number ?? "00"}
      </span>
      <span className="min-w-0 truncate text-muted-foreground">{props.label}</span>
      <span aria-hidden className="h-px min-w-6 flex-1 bg-hairline-strong" />
      {props.meta ? <span className="shrink-0 tracking-normal text-muted-foreground normal-case">{props.meta}</span> : null}
    </div>
  )
}
