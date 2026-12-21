"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { useReducedMotion } from "~/components/console/useReducedMotion"
import { emitDemoEvent, emitRailEvent } from "~/lib/demoEvents"

import { AdminFieldsPreview } from "./AdminFieldsPreview"
import { createDemoPlayback, DEMO_FIELD_ORDER, type DemoPlaybackHandle, type DemoPlaybackState, WATCHING_STATUS } from "./demoPlayback"
import { nudgePaneSplit, PANE_FR0 } from "./paneResize"
import {
  buildConfigLines,
  buildSchemaLines,
  DEFAULT_ADMIN_PREVIEW,
  DEFAULT_ADMIN_TITLE,
  DEFAULT_DEMO_CAPTION,
  DEFAULT_STATUS_DONE,
  DEFAULT_STATUS_IDLE,
  type DemoPipelineBlockData,
  parseDemoAdminSample,
} from "./pipelineData"
import { type DemoPipelinePane, DemoWallExtras, PipelineFrame } from "./PipelineFrame"

/**
 * The hero demo's interactive island — mounted client-side only, after
 * hydration, by `index.tsx`'s lazy import. Drives `demoPlayback`'s pure
 * state machine (starting it immediately, the same frame the SSR
 * placeholder already shows, so hydration has nothing to visibly
 * re-settle into), bridges its transitions to `vx-demo`/`vx-rail`, and
 * renders the same `PipelineFrame` the server's placeholder uses, with
 * `AdminFieldsPreview` growing by one field as each save lands and
 * becoming genuinely editable while the loop holds or is paused
 * (Decision 4 / PROMPT Part D.1) — focusing it while holding pauses the
 * loop, so nothing the reader typed is reset under them.
 */
export function DemoPipeline(props: { block: DemoPipelineBlockData; readoutChannel?: string; terminalChannel?: string }) {
  const sample = useMemo(() => parseDemoAdminSample(props.block.adminSample), [props.block.adminSample])
  const statusIdle = props.block.statusIdle ?? DEFAULT_STATUS_IDLE
  const statusDone = props.block.statusDone ?? DEFAULT_STATUS_DONE
  const adminTitle = props.block.adminTitle ?? DEFAULT_ADMIN_TITLE
  const adminPreview = props.block.adminPreview ?? DEFAULT_ADMIN_PREVIEW

  const reducedMotion = useReducedMotion()
  const [state, setState] = useState<DemoPlaybackState>(() =>
    reducedMotion
      ? {
          fields: [...DEMO_FIELD_ORDER],
          freshField: null,
          mode: "settled",
          rewinding: false,
          status: statusIdle,
          typingField: null,
          typingRowsRevealed: 0,
        }
      : {
          fields: [],
          freshField: null,
          mode: "playing",
          rewinding: false,
          status: WATCHING_STATUS,
          typingField: DEMO_FIELD_ORDER[0],
          // Matches `playFrom`'s own first emission (row 0 counts from its
          // own first frame) — so hydration has nothing to visibly
          // transition into; see `demoPlayback.ts`'s `typingRowsRevealed`.
          typingRowsRevealed: 1,
        }
  )
  const [tab, setTab] = useState<DemoPipelinePane>("config")
  const [userPickedTab, setUserPickedTab] = useState(false)
  const [lastAutoTabKey, setLastAutoTabKey] = useState<null | string>("typing")
  const [fr, setFr] = useState<[number, number, number]>([...PANE_FR0])
  const containerRef = useRef<HTMLDivElement>(null)
  const playbackRef = useRef<DemoPlaybackHandle | null>(null)

  const live = state.mode === "holding" || state.mode === "paused"

  useEffect(() => {
    const playback = createDemoPlayback({
      copy: { statusDone, statusIdle },
      onChange: setState,
      onRailEvent: emitRailEvent,
      onTyping: (typing) => emitDemoEvent({ state: typing ? "typing" : "rest" }),
      reducedMotion,
    })
    playbackRef.current = playback
    playback.setVisible(true)
    playback.start()
    return () => playback.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion])

  useEffect(() => {
    const node = containerRef.current
    if (!node || reducedMotion) {return}
    const observer = new IntersectionObserver(
      (entries) => playbackRef.current?.setVisible((entries[0]?.isIntersecting ?? false) && !document.hidden),
      // 0.1, not 0.35: under 1024px the demo's panes stack instead of
      // sitting side by side, so the whole figure + terminal + readout
      // column often runs taller than the viewport even scrolled to its
      // top — a 35% visibility bar the hero (always above the fold on
      // load) could then never clear, permanently pausing before its
      // first save. 10% still pauses it once a reader scrolls it mostly
      // out of view.
      { threshold: 0.1 }
    )
    observer.observe(node)
    const handleVisibilityChange = () => {
      const intersecting = node.getBoundingClientRect().top < window.innerHeight
      playbackRef.current?.setVisible(intersecting && !document.hidden)
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [reducedMotion])

  // Adjusted during render, not in an effect (React's own pattern for
  // deriving state from a prop/state change without a setState-in-effect
  // render pass): while the user hasn't picked a tab, the auto tab tracks
  // the loop's own progress — "config" while a field is typing, "admin"
  // once the loop reaches the finished/held file (Decision 4 / PROMPT Part
  // D.1). `lastAutoTabKey` is compared, not `tab` itself, so the gap
  // between a save and the next field's typing (both "no field typing, not
  // holding") leaves the tab exactly where it was instead of flickering to
  // "admin" and back every field.
  const autoTabKey = state.typingField ? "typing" : state.mode === "holding" ? "holding" : null
  if (!userPickedTab && autoTabKey !== null && autoTabKey !== lastAutoTabKey) {
    setLastAutoTabKey(autoTabKey)
    setTab(autoTabKey === "typing" ? "config" : "admin")
  }
  const activeTab = tab

  function handleToggleClick() {
    if (state.mode === "playing" || state.mode === "holding" || state.mode === "rewinding") {
      playbackRef.current?.pause()
      return
    }
    playbackRef.current?.resume()
  }

  function handleFormFocus() {
    if (state.mode === "holding") {playbackRef.current?.pause()}
  }

  function nudgePaneSplitAt(index: 0 | 1, deltaPx: number, containerWidthPx: number) {
    setFr((previous) => nudgePaneSplit({ containerWidthPx, deltaPx, fr: previous, index }))
  }

  const togglePlaying = state.mode === "playing" || state.mode === "holding" || state.mode === "rewinding"

  return (
    <div className="grid grid-cols-1 gap-3" ref={containerRef}>
      <PipelineFrame
        activeTab={activeTab}
        adminPreview={adminPreview}
        adminSlot={
          <div onFocusCapture={handleFormFocus}>
            <AdminFieldsPreview fields={state.fields} live={live} rewinding={state.rewinding} sample={sample} />
          </div>
        }
        adminTitle={adminTitle}
        caption={props.block.demoCaption ?? DEFAULT_DEMO_CAPTION}
        configLines={buildConfigLines({
          fields: state.fields,
          freshField: state.freshField,
          typingField: state.typingField,
          typingRowsRevealed: state.typingRowsRevealed,
        })}
        freshField={state.freshField}
        onTabChange={(nextTab) => {
          setUserPickedTab(true)
          setTab(nextTab)
        }}
        onToggleClick={handleToggleClick}
        paneSplit={{ nudge: nudgePaneSplitAt, reset: () => setFr([...PANE_FR0]) }}
        paneSplitFr={fr}
        rewinding={state.rewinding}
        schemaLines={buildSchemaLines({ fields: state.fields, freshField: state.freshField })}
        status={state.status}
        title={state.fields.includes("title") ? sample.title : ""}
        toggleLabel={togglePlaying ? "Pause" : "Play"}
        togglePlaying={togglePlaying}
      />
      <DemoWallExtras
        fields={state.fields}
        readoutChannel={props.readoutChannel ?? "CH 05"}
        rewinding={state.rewinding}
        terminalChannel={props.terminalChannel ?? "CH 04"}
      />
    </div>
  )
}
