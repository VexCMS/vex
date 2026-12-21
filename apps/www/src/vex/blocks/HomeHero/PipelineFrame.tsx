"use client"

import type { CSSProperties, ReactElement, ReactNode, PointerEvent as ReactPointerEvent } from "react"

import { Button } from "@vexcms/react"
import { Check } from "lucide-react"
import { useRef } from "react"

import { Led } from "~/components/console/Led"
import { Readout } from "~/components/console/Readout"
import { highlightCodeLine } from "~/components/console/syntax"
import { TerminalLog } from "~/components/console/TerminalLog"
import { useAutoScrollToBottom } from "~/components/console/useAutoScroll"
import { WindowChrome } from "~/components/console/WindowChrome"
import { cn } from "~/lib/utils"

import type { DemoCodeLine, DemoFieldKey } from "./pipelineData"

import { PANE_FR0, paneGridTemplate, paneSplitValueNow } from "./paneResize"
import { buildTerminalLines, DEMO_TERMINAL_BOOT_LINE_COUNT, demoReadoutCounts } from "./pipelineData"

export type DemoPipelinePane = "admin" | "config" | "schema"

const PANE_LABEL: Record<DemoPipelinePane, string> = {
  admin: "Admin",
  config: "posts.ts",
  schema: "vex.schema.ts",
}

export interface DemoWallExtrasProps {
  fields: readonly DemoFieldKey[]
  readoutChannel: string
  /** True during the loop's rewind beat: the lines the loop printed fade, then close. */
  rewinding?: boolean
  terminalChannel: string
}

export interface PipelineFramePaneSplit {
  nudge: (index: 0 | 1, deltaPx: number, containerWidthPx: number) => void
  reset: () => void
}

export interface PipelineFrameProps {
  activeTab: DemoPipelinePane
  adminPreview: string
  adminSlot: ReactNode
  adminTitle: string
  /** The demo's screen-reader caption (`home_hero`'s `demoCaption` field). */
  caption: string
  configLines: DemoCodeLine[]
  freshField: null | string
  onTabChange?: (tab: DemoPipelinePane) => void
  onToggleClick?: () => void
  /** Pane-split state/handlers — omitted (the settled/placeholder render) draws the separators at their default split, inert. */
  paneSplit?: PipelineFramePaneSplit
  paneSplitFr?: readonly [number, number, number]
  /** True while the loop's rewind (fade, then close — `.demo-rewindable`) is in flight; sets `data-rewinding` on the panes. */
  rewinding?: boolean
  schemaLines: DemoCodeLine[]
  status: string
  title: string
  toggleLabel: "Pause" | "Play"
  togglePlaying: boolean
}

/**
 * CH 04/05 — the `vex dev` terminal and the readout, below the wall's three
 * panes. Both are pure functions of `fields` (Decision 4: computed, never a
 * field), so the same component renders the SSR placeholder's zero-field
 * frame and the live island's growing one; rewinding resets `fields` to
 * `[]`, which resets both back to their starting frame.
 */
export function DemoWallExtras(props: DemoWallExtrasProps) {
  const counts = demoReadoutCounts(props.fields)
  const terminalLines = buildTerminalLines(props.fields).map((line, index) => {
    const isNew = index >= DEMO_TERMINAL_BOOT_LINE_COUNT
    return { flash: isNew, isNew, text: line.text }
  })
  return (
    <div className="grid gap-3 md:grid-cols-[8fr_4fr]">
      <div className="flex flex-col overflow-hidden rounded-md border border-border">
        <WindowChrome
          channel={props.terminalChannel}
          end={
            <span className="inline-flex items-center gap-1.5">
              <Led on /> running
            </span>
          }
          file="terminal"
          label="vex dev"
        />
        <TerminalLog heightPx={118} lines={terminalLines} rewinding={props.rewinding} />
      </div>

      <div className="overflow-hidden rounded-md border border-border">
        <WindowChrome channel={props.readoutChannel} file="posts" label="Readout" />
        <Readout
          items={[
            { label: "Lines you wrote", value: counts.configLineCount },
            { label: "Schema lines generated", value: counts.schemaLineCount },
            { label: "Form inputs generated", value: counts.fieldCount },
            { label: "Hand-written UI", value: 0 },
          ]}
        />
      </div>
    </div>
  )
}

/**
 * The hero demo's chrome: status bar, the narrow-viewport pane tabs, and
 * the three fixed-height panes — a plain `grid` below `lg`, where only the
 * active tab's pane is visible, and from `lg` three resizable columns
 * (Decision 4 / PROMPT Part D.2: `role="separator"` handles, min widths
 * config/schema 190px, admin 320px). Shared by the SSR-settled placeholder
 * (`index.tsx`) and the live `DemoPipeline` island so the two render at an
 * identical outer size — `adminSlot` is the only part that differs (the
 * same `AdminFieldsPreview`, grown to however many fields the loop has
 * saved so far, and genuinely editable while it holds or is paused), and
 * leaving `onToggleClick`/`onTabChange`/`paneSplit` all `undefined` renders
 * every control inert, which is what makes the placeholder safe to ship
 * with no client module behind it. Pause/Play is the demo's only control
 * (Decision 4 / PROMPT Part D.1) — there is no separate Replay button.
 */
export function PipelineFrame(props: PipelineFrameProps) {
  const captionId = "code-showcase-pipeline-caption"
  const panes: DemoPipelinePane[] = ["config", "schema", "admin"]
  const fr = props.paneSplitFr ?? PANE_FR0
  const [valueNow0, valueNow1] = paneSplitValueNow(fr)
  const nudge = (index: 0 | 1, deltaPx: number, containerWidthPx: number) => props.paneSplit?.nudge(index, deltaPx, containerWidthPx)
  const reset = () => props.paneSplit?.reset()

  const configScrollRef = useRef<HTMLDivElement>(null)
  const schemaScrollRef = useRef<HTMLDivElement>(null)
  const adminScrollRef = useRef<HTMLDivElement>(null)

  // CH 01/CH 02 reserve full height from first paint, so track the active
  // row with lookahead instead of the bottom; `activeTab` rides along so
  // switching tabs retriggers a catch-up scroll on a pane that was hidden.
  const configActiveLine = props.configLines.find((line) => line.tone === "typing" || line.tone === "fresh")
  useAutoScrollToBottom(configScrollRef, {
    dependency: `${
      configActiveLine
        ? `${configActiveLine.tone}:${configActiveLine.slotIndex ?? 0}:${configActiveLine.typingRowsRevealed ?? 0}`
        : "none"
    }:${props.activeTab}`,
    resetKey: props.rewinding,
    toward: () => {
      const container = configScrollRef.current
      const target = container?.querySelector(".demo-caret, [data-row-active]")
      return container && target ? scrollTargetWithLookahead(container, target) : null
    },
  })
  const schemaActiveLine = props.schemaLines.find((line) => line.tone === "typing" || line.tone === "fresh")
  useAutoScrollToBottom(schemaScrollRef, {
    dependency: `${
      schemaActiveLine
        ? `${schemaActiveLine.tone}:${schemaActiveLine.slotIndex ?? 0}:${schemaActiveLine.typingRowsRevealed ?? 0}`
        : "none"
    }:${props.activeTab}`,
    resetKey: props.rewinding,
    toward: () => {
      const container = schemaScrollRef.current
      const target = container?.querySelector(".demo-caret, [data-row-active]")
      return container && target ? scrollTargetWithLookahead(container, target) : null
    },
  })

  // CH 03's admin form genuinely grows, so the default bottom target is
  // right; the saved/fresh count doubles as the dependency.
  const adminFieldCount = props.configLines.filter((line) => line.tone === "saved" || line.tone === "fresh").length
  useAutoScrollToBottom(adminScrollRef, {
    dependency: `${adminFieldCount}:${props.activeTab}`,
    resetKey: props.rewinding,
  })

  return (
    <figure aria-labelledby={captionId} className="not-prose">
      <figcaption className="sr-only" id={captionId}>
        {props.caption}
      </figcaption>

      <div className="flex h-10 items-center justify-between gap-3 rounded-t-md border border-b-0 border-border bg-card px-3.5">
        <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />
          <span aria-live="off" className="truncate">
            <b className="font-medium text-foreground">vex dev</b> · {props.status}
          </span>
        </span>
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

      <div
        className="grid overflow-hidden rounded-b-md border border-border lg:[grid-template-columns:var(--pane-cols)]"
        style={{ "--pane-cols": paneGridTemplate(fr) } as CSSProperties}
      >
        <div
          className={cn("h-[420px] flex-col overflow-hidden lg:h-[460px]", props.activeTab === "config" ? "flex" : "hidden lg:flex")}
          data-rewinding={props.rewinding ? "" : undefined}
        >
          <WindowChrome
            channel="CH 01"
            end={
              <span
                aria-hidden="true"
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-primary transition-opacity duration-300",
                  props.freshField !== null ? "opacity-100" : "opacity-0"
                )}
                data-demo-saved-indicator=""
              >
                <Check className="size-3" /> Saved
              </span>
            }
            file="src/vex/collections/posts.ts"
            label="You write"
            labelTone="authored"
          />
          <div
            aria-label="You write: src/vex/collections/posts.ts"
            className="min-w-0 flex-1 overflow-auto overscroll-x-contain bg-(--color-codepane-bg) p-4 xl:px-4 xl:py-[18px]"
            ref={configScrollRef}
            role="region"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
          >
            <pre className="font-mono text-xs leading-[1.7] whitespace-pre text-(--color-codepane-fg) xl:text-[12.5px]">
              <code>{renderDemoLines(props.configLines, props.rewinding)}</code>
            </pre>
          </div>
        </div>

        <PaneSeparator
          label="Resize the config and schema panes"
          onNudgePx={(deltaPx, containerWidthPx) => nudge(0, deltaPx, containerWidthPx)}
          onReset={reset}
          valueNow={valueNow0}
        />

        <div
          className={cn("h-[420px] flex-col overflow-hidden lg:h-[460px]", props.activeTab === "schema" ? "flex" : "hidden lg:flex")}
          data-rewinding={props.rewinding ? "" : undefined}
        >
          <WindowChrome channel="CH 02" file="convex/vex.schema.ts" label="Vex generates" />
          <div
            aria-label="Vex generates: convex/vex.schema.ts"
            className="min-w-0 flex-1 overflow-auto overscroll-x-contain bg-(--color-codepane-bg) p-4 xl:px-4 xl:py-[18px]"
            ref={schemaScrollRef}
            role="region"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
          >
            <pre className="font-mono text-xs leading-[1.7] whitespace-pre text-(--color-codepane-fg) xl:text-[12.5px]">
              <code>{renderDemoLines(props.schemaLines, props.rewinding)}</code>
            </pre>
          </div>
        </div>

        <PaneSeparator
          label="Resize the schema and admin panes"
          onNudgePx={(deltaPx, containerWidthPx) => nudge(1, deltaPx, containerWidthPx)}
          onReset={reset}
          valueNow={valueNow1}
        />

        <div className={cn("h-[420px] flex-col overflow-hidden lg:h-[460px]", props.activeTab === "admin" ? "flex" : "hidden lg:flex")}>
          <WindowChrome
            channel="CH 03"
            end={<span className="rounded-sm border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">live form · try it</span>}
            file={<DemoTitleText rewinding={props.rewinding} text={`Posts › ${props.title || "Untitled"}`} />}
            label="Admin"
          />
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
              Edit {props.adminTitle} -{" "}
              <em className="text-primary not-italic">
                <DemoTitleText rewinding={props.rewinding} text={props.title || "Untitled"} />
              </em>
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
            <span className="shrink-0 rounded-sm border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">
              {props.adminPreview}
            </span>
          </div>
          <div
            aria-label={`Admin: Posts › ${props.title || "Untitled"}`}
            className="min-w-0 flex-1 overflow-auto p-4"
            ref={adminScrollRef}
            role="region"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
          >{props.adminSlot}</div>
        </div>
      </div>
    </figure>
  )
}

// Reserved row count for `.demo-rewindable`'s `max-height` (1 unless the
// text itself spans more than one line).
function demoLineRows(text: string): number {
  return (text.match(/\n/g)?.length ?? 0) + 1
}

function DemoTitleText(props: { rewinding?: boolean; text: string }) {
  return (
    <span className={cn("transition-opacity duration-[480ms]", props.rewinding && "opacity-0")}>{props.text}</span>
  )
}

// `role="separator"` from `lg` only; below it panes stay tab-switched.
function PaneSeparator(props: {
  label: string
  onNudgePx: (deltaPx: number, containerWidthPx: number) => void
  onReset: () => void
  valueNow: number
}) {
  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault()
    const handle = event.currentTarget
    handle.setPointerCapture(event.pointerId)
    let lastClientX = event.clientX
    function handlePointerMove(moveEvent: PointerEvent) {
      props.onNudgePx(moveEvent.clientX - lastClientX, handle.parentElement?.offsetWidth ?? 0)
      lastClientX = moveEvent.clientX
    }
    function handlePointerUp() {
      handle.removeEventListener("pointermove", handlePointerMove)
      handle.removeEventListener("pointerup", handlePointerUp)
      handle.removeEventListener("pointercancel", handlePointerUp)
    }
    handle.addEventListener("pointermove", handlePointerMove)
    handle.addEventListener("pointerup", handlePointerUp)
    handle.addEventListener("pointercancel", handlePointerUp)
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      aria-label={props.label}
      aria-orientation="vertical"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={props.valueNow}
      className="relative hidden w-px shrink-0 cursor-col-resize bg-border before:absolute before:inset-y-0 before:-right-1.5 before:-left-1.5 before:content-[''] hover:bg-primary/50 focus-visible:bg-primary focus-visible:outline-none lg:block"
      onDoubleClick={props.onReset}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault()
          const containerWidthPx = event.currentTarget.parentElement?.offsetWidth ?? 0
          props.onNudgePx((event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 96 : 32), containerWidthPx)
        } else if (event.key === "Home" || event.key === "Escape") {
          event.preventDefault()
          props.onReset()
        }
      }}
      onPointerDown={handlePointerDown}
      role="separator"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
    />
  )
}

function renderDemoLine(line: DemoCodeLine, key: number) {
  if (line.tone === "typing") {return renderTypewriterLine(line.text, key, line.slotIndex, line.typingRowsRevealed)}
  return (
    <span
      className={cn(
        "block",
        line.isField && "demo-rewindable",
        line.tone === "pending" && "opacity-0",
        line.tone === "fresh" && "bg-(--color-live)/10"
      )}
      // A field's own brief "just saved" flash (or, on CH 02, a field's
      // one moment of being new) — the auto-scroll pane's own `toward`
      // target while nothing is actively typing, so the view settles on
      // whatever just landed instead of staying wherever the previous
      // field left it.
      data-row-active={line.tone === "fresh" ? "" : undefined}
      key={key}
      style={line.isField ? ({ "--demo-slot": line.slotIndex ?? 0, "--demo-rows": demoLineRows(line.text) } as CSSProperties) : undefined}
    >
      {highlightCodeLine(line.text)}
      {"\n"}
    </span>
  )
}

// Wraps each run of lines sharing a `closeupShift` in one `.demo-closeup`
// span, animated by `transform` only (CLS fix, developer review 2026-12-16).
function renderDemoLines(lines: readonly DemoCodeLine[], rewinding: boolean | undefined): ReactNode[] {
  const nodes: ReactNode[] = []
  let index = 0
  while (index < lines.length) {
    const groupShift = lines[index].closeupShift
    if (!groupShift) {
      nodes.push(renderDemoLine(lines[index], index))
      index += 1
      continue
    }
    const groupStart = index
    const group: DemoCodeLine[] = []
    while (index < lines.length && lines[index].closeupShift === groupShift) {
      group.push(lines[index])
      index += 1
    }
    const liveShift = rewinding ? groupShift : Math.max(0, groupShift - (group[0].closeupRevealed ?? 0))
    nodes.push(
      <span
        className="demo-closeup demo-closeup-fast block"
        key={`closeup-${groupStart}`}
        style={{ "--demo-shift": liveShift } as CSSProperties}
      >
        {group.map((line, groupIndex) => renderDemoLine(line, groupStart + groupIndex))}
      </span>
    )
  }
  return nodes
}

// Each character fades in on its own step, spanning every row of a
// multi-row field as one reveal; the caret is keyed per-row so it tracks
// `typingRowsRevealed` instead of the whole block (developer report 2026-12-20).
function renderTypewriterLine(text: string, key: number, slotIndex?: number, typingRowsRevealed?: number) {
  let index = 0
  const tokens = highlightCodeLine(text).map((node, tokenIndex) => {
    const element = node as ReactElement<{ children?: ReactNode; className?: string }> | string
    const nodeText = typeof element === "string" ? element : typeof element.props.children === "string" ? element.props.children : ""
    const className = typeof element === "string" ? undefined : element.props.className
    return (
      <span className={className} key={tokenIndex}>
        {[...nodeText].map((char, charIndex) => (
          <span className="demo-char" key={charIndex} style={{ "--i": index++ } as CSSProperties}>
            {char}
          </span>
        ))}
      </span>
    )
  })
  const rowTexts = text.split("\n")
  const rows = rowTexts.length
  const activeRow = Math.min(rows - 1, Math.max(0, (typingRowsRevealed ?? 1) - 1))
  const activeRowText = rowTexts[activeRow] ?? ""
  const activeRowIndent = /^\s*/.exec(activeRowText)?.[0].length ?? 0
  const activeRowVisibleChars = Math.max(1, activeRowText.length - activeRowIndent)
  return (
    <span
      className="relative block demo-rewindable"
      key={key}
      style={{ "--demo-slot": slotIndex ?? 0, "--demo-rows": rows } as CSSProperties}
    >
      {tokens}
      <span
        aria-hidden="true"
        className="demo-caret"
        key={activeRow}
        style={
          {
            "--d": activeRowIndent,
            "--demo-caret-row": activeRow,
            "--n": activeRowVisibleChars,
            left: `${activeRowIndent}ch`,
          } as CSSProperties
        }
      />
      {"\n"}
    </span>
  )
}

// Bottom-flush offset plus one line height, so the next row below the
// active one is never left flush against the pane's edge.
function scrollTargetWithLookahead(container: HTMLElement, target: Element): number {
  const containerRect = container.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  const lineHeightPx = Number.parseFloat(getComputedStyle(target).lineHeight) || 0
  return container.scrollTop + (targetRect.bottom - containerRect.bottom) + lineHeightPx
}
