"use client"

import { ChannelTag } from "~/components/console/ChannelTag"
import { CopyButton } from "~/components/CopyButton"
import { useCodeHighlight } from "~/context/CodeHighlightContext"
import { toCodeLanguage } from "~/lib/codeLanguage"
import { cn } from "~/lib/utils"

export type CodePaneProps = {
  /** Extra classes for the scroll body. */
  bodyClassName?: string
  /** Optional CH tag shown before `label` in the chrome bar, e.g. "CH 01". */
  channel?: string
  /** Extra classes for the pane's root column. */
  className?: string
  /** Source text exactly as authored in the CMS. */
  code: string
  /** Optional filename shown in the chrome bar. */
  filename?: string
  /** Uppercase pane label. `text-primary` marks the hand-written pane. */
  label?: string
  /** Raw `language` field value — a `select`, so usually an array. */
  language?: string | string[]
  /** Marks this pane as the authored one, which is the only colour signal
   *  distinguishing human input from generated output. */
  tone?: "authored" | "generated"
}

/**
 * One code pane: a `.win`-style window chrome bar and a scrolling body in
 * Tokyo Night (dark mode) or Tokyo Night Light (light mode) — the docs
 * site's code themes. `data-code-themes` lets `globals.css` pick each
 * token's colour by mode (see `lib/highlight.ts`).
 *
 * Shared by CodeShowcase and Split so the two never drift.
 *
 * Synchronous, and a client component, because it renders inside
 * `PageContent` — which is client-side so live preview can overlay its query
 * result. Highlighting therefore happens outside it: the server pre-highlights
 * the fetched document's panes (`highlightPageBlocks`) and this reads the
 * result through `useCodeHighlight`. An async component here is the error
 * "<CodePane> is an async Client Component".
 */
export function CodePane({
  bodyClassName,
  channel,
  className,
  code,
  filename,
  language,
  label,
  tone = "generated",
}: CodePaneProps) {
  const resolvedLanguage = toCodeLanguage(language)
  const html = useCodeHighlight({ code, language: resolvedLanguage })

  return (
    // `min-w-0` is not optional. In a `1fr` grid track the longest line would
    // otherwise set the min-content width, the column would outgrow the frame,
    // and `overflow-x-auto` would never engage — the code gets clipped instead
    // of scrolling.
    <div className={cn("flex min-w-0 flex-col", className)}>
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3">
        <div className="flex min-w-0 items-center gap-3">
          {channel ? <ChannelTag value={channel} /> : null}
          {label ? (
            <span
              className={cn(
                "shrink-0 text-[10.5px] font-medium tracking-[0.07em] uppercase",
                tone === "authored" ? "text-primary" : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          ) : null}
          {filename ? (
            <span className="hidden truncate font-mono text-xs text-muted-foreground sm:block">
              {filename}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-sm border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {resolvedLanguage}
          </span>
          <CopyButton label={`Copy ${filename ?? "code"}`} value={code} />
        </div>
      </div>

      <div
        aria-label={filename ? `${filename} code` : "Code"}
        className={cn("min-w-0 flex-1 overflow-x-auto overscroll-x-contain bg-(--color-codepane-bg) p-4 xl:px-4 xl:py-[18px]", bodyClassName)}
        role="region"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <pre
          className="max-[479px]:text-[11px] font-mono text-[12.5px] leading-[1.75] whitespace-pre text-(--color-codepane-fg)"
          data-code-themes=""
        >
          {/* Pre-highlighted on the server for anything the page fetched. A
              pane the server never saw (code being typed in live preview)
              renders as plain source until the lazy browser highlighter
              resolves — never blank, never a spinner over a code block. */}
          {html === undefined ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />}
        </pre>
      </div>
    </div>
  )
}
