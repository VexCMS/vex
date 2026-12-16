import { Check } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"

import { Button } from "@vexcms/react"

import { cn } from "~/lib/utils"

import type { DemoCodeLine, SyntaxTone } from "./pipelineData"
import { tokenizeDemoLine } from "./pipelineData"

export type DemoPipelinePane = "config" | "schema" | "admin"

const PANE_LABEL: Record<DemoPipelinePane, string> = {
  admin: "Admin",
  config: "posts.ts",
  schema: "vex.schema.ts",
}

const SYNTAX_TONE_CLASS: Record<SyntaxTone, string> = {
  dim: "text-(--color-syn-dim)",
  ident: "text-(--color-syn-ident)",
  keyword: "text-(--color-syn-keyword)",
  punct: "text-(--color-syn-punct)",
  string: "text-(--color-syn-string)",
}

/**
 * The one line currently being "typed": each character fades in on its own
 * 24ms step (`.demo-char`'s `--i`, see `globals.css`), landing on a
 * blinking caret — plain CSS, no per-frame JS, so it plays identically
 * whether this is the server-sent placeholder (no JS has run yet) or the
 * live island mid-loop.
 */
function renderTypewriterLine(text: string, key: number) {
  let index = 0
  const tokens = tokenizeDemoLine(text).map((token, tokenIndex) => (
    <span className={token.tone ? SYNTAX_TONE_CLASS[token.tone] : "text-(--color-syn-fg)"} key={tokenIndex}>
      {[...token.text].map((char, charIndex) => (
        <span className="demo-char" key={charIndex} style={{ "--i": index++ } as CSSProperties}>
          {char}
        </span>
      ))}
    </span>
  ))
  return (
    <span className="block" key={key}>
      {tokens}
      <span className="demo-caret" style={{ "--i": index } as CSSProperties}>
        ▍
      </span>
      {"\n"}
    </span>
  )
}

function renderDemoLine(line: DemoCodeLine, key: number) {
  if (line.tone === "typing") return renderTypewriterLine(line.text, key)
  return (
    <span className={cn("block", line.tone === "fresh" && "bg-(--color-live)/10")} key={key}>
      {tokenizeDemoLine(line.text).map((token, index) => (
        <span className={token.tone ? SYNTAX_TONE_CLASS[token.tone] : "text-(--color-syn-fg)"} key={index}>
          {token.text}
        </span>
      ))}
      {"\n"}
    </span>
  )
}

function CodePaneChrome(props: { authored?: boolean; filename: string; saved: boolean }) {
  return (
    <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-3.5">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "shrink-0 text-[11px] font-medium tracking-[0.08em] uppercase",
            props.authored ? "text-primary" : "text-muted-foreground"
          )}
        >
          {props.authored ? "You write" : "Vex generates"}
        </span>
        <span className="hidden truncate font-mono text-xs text-muted-foreground sm:block">{props.filename}</span>
      </div>
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-primary transition-opacity duration-300",
          props.saved ? "opacity-100" : "opacity-0"
        )}
      >
        <Check className="size-3" /> Saved
      </span>
    </div>
  )
}

export interface PipelineFrameProps {
  activeTab: DemoPipelinePane
  adminPreview: string
  adminSlot: ReactNode
  adminTitle: string
  configLines: DemoCodeLine[]
  freshField: string | null
  onReplayClick?: () => void
  onTabChange?: (tab: DemoPipelinePane) => void
  onToggleClick?: () => void
  schemaLines: DemoCodeLine[]
  status: string
  title: string
  togglePlaying: boolean
  toggleLabel: string
}

/**
 * The hero demo's chrome: status bar, the narrow-viewport pane tabs, and the
 * three fixed-height panes (1.15fr/1.1fr/0.9fr side by side from `lg`, one
 * tabbed stage sharing a grid cell below it). Shared by the SSR-settled
 * placeholder (`index.tsx`) and the live `DemoPipeline` island so the two
 * render at an identical outer size — `adminSlot` is the only part that
 * differs (the same inert field mock, grown to however many fields the
 * loop has saved so far), and leaving `onToggleClick`/`onReplayClick`/
 * `onTabChange` all `undefined` renders every control inert, which is what
 * makes the placeholder safe to ship with no client module behind it.
 */
export function PipelineFrame(props: PipelineFrameProps) {
  const captionId = "code-showcase-pipeline-caption"
  const panes: DemoPipelinePane[] = ["config", "schema", "admin"]

  return (
    <figure aria-labelledby={captionId} className="not-prose">
      <figcaption className="sr-only" id={captionId}>
        Demo: a Posts collection is written one field at a time, on a loop. After each save, vex
        dev regenerates the Convex schema and the admin form gains that field; once every field is
        saved it rewinds and starts again. Pause it any time — nothing you see here is saved.
      </figcaption>

      <div className="flex h-10 items-center justify-between gap-3 rounded-t-md border border-b-0 border-border bg-card px-3.5">
        <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />
          <span aria-live="off" className="truncate">
            <b className="font-medium text-foreground">vex dev</b> · {props.status}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <Button
            disabled={!props.onToggleClick}
            icon={props.togglePlaying ? "Pause" : "Play"}
            onClick={props.onToggleClick}
            size="sm"
            type="button"
            variant="outline"
          >
            {props.toggleLabel}
          </Button>
          <Button
            aria-label="Replay the demo"
            disabled={!props.onReplayClick}
            icon="RotateCcw"
            iconPosition="center"
            onClick={props.onReplayClick}
            size="icon-sm"
            type="button"
            variant="ghost"
          />
        </span>
      </div>

      <div aria-label="Pane shown" className="flex border-x border-border bg-card lg:hidden" role="group">
        {panes.map((pane) => (
          <button
            aria-pressed={props.activeTab === pane}
            className={cn(
              "flex-1 border-b border-border px-3 py-2 text-xs font-medium",
              props.activeTab === pane ? "border-b-primary text-primary" : "text-muted-foreground"
            )}
            disabled={!props.onTabChange}
            key={pane}
            onClick={props.onTabChange ? () => props.onTabChange?.(pane) : undefined}
            type="button"
          >
            {PANE_LABEL[pane]}
          </button>
        ))}
      </div>

      <div className="grid overflow-hidden rounded-b-md border border-border lg:grid-cols-[1.15fr_1.1fr_0.9fr] lg:divide-x lg:divide-border">
        <div className={cn("h-[420px] flex-col overflow-hidden lg:h-[460px]", props.activeTab === "config" ? "flex" : "hidden lg:flex")}>
          <CodePaneChrome authored filename="src/vexcms/collections/posts.ts" saved={props.freshField !== null} />
          <div className="min-w-0 flex-1 overflow-auto overscroll-x-contain bg-(--color-code) p-4 xl:px-4 xl:py-[18px]">
            <pre className="font-mono text-xs leading-[1.7] whitespace-pre xl:text-[12.5px]">
              <code>{props.configLines.map(renderDemoLine)}</code>
            </pre>
          </div>
        </div>

        <div className={cn("h-[420px] flex-col overflow-hidden lg:h-[460px]", props.activeTab === "schema" ? "flex" : "hidden lg:flex")}>
          <CodePaneChrome filename="convex/vex.schema.ts" saved={false} />
          <div className="min-w-0 flex-1 overflow-auto overscroll-x-contain bg-(--color-code) p-4 xl:px-4 xl:py-[18px]">
            <pre className="font-mono text-xs leading-[1.7] whitespace-pre xl:text-[12.5px]">
              <code>{props.schemaLines.map(renderDemoLine)}</code>
            </pre>
          </div>
        </div>

        <div className={cn("h-[420px] flex-col overflow-hidden lg:h-[460px]", props.activeTab === "admin" ? "flex" : "hidden lg:flex")}>
          <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="shrink-0 text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                Admin
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {props.adminTitle} · <span>{props.title || "Untitled"}</span>
              </span>
            </div>
            <span className="shrink-0 rounded-sm border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">
              {props.adminPreview}
            </span>
          </div>
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
              Edit {props.adminTitle} - <em className="text-primary not-italic">{props.title || "Untitled"}</em>
            </span>
            <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
              <Button disabled icon="EllipsisVertical" iconPosition="center" size="icon-xs" type="button" variant="ghost" />
              <Button disabled size="xs" type="button" variant="default">
                Save
              </Button>
              <Button disabled size="xs" type="button" variant="outline">
                Cancel
              </Button>
              <Button disabled icon="Trash2" iconPosition="center" size="icon-xs" type="button" variant="ghost" />
            </span>
          </div>
          <div className="min-w-0 flex-1 overflow-auto p-4">{props.adminSlot}</div>
        </div>
      </div>
    </figure>
  )
}
