import type { ReactNode } from "react"

import { cn } from "~/lib/utils"

/**
 * The eyebrow label above a section heading: small mono caps with a
 * square `primary`-coloured dot, muted — never bright/orange text. Matches
 * the design's `.eyebrow` rule exactly (`design/redesign.css`), with one
 * deliberate deviation: `flex`, not `inline-flex`. In the design, the bare
 * `.eyebrow` rule only ever applies in isolation; everywhere else its
 * parent is `.sechead { display: grid }`, and CSS *blockifies* an
 * `inline-flex` grid item to `flex`, which drops the inline-level line box
 * (and the ~8px strut `line-height` reserves above it). This component is
 * always used as its own standalone line, never inline with surrounding
 * text, so `flex` is behaviorally identical here and skips the strut
 * without needing a grid-item parent to trigger the blockification.
 *
 * @param props.children - The eyebrow's text.
 * @param props.className - Extra classes on the wrapper (e.g. to drop the
 *   default bottom margin when the caller already spaces it).
 */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "mb-4 flex items-center gap-2 font-mono text-[11.5px] leading-[1.2] font-medium tracking-[0.08em] text-muted-foreground uppercase",
        className
      )}
    >
      <span aria-hidden className="block size-1.5 rounded-[1px] bg-primary" />
      {children}
    </p>
  )
}
