"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { emitDemoEvent } from "~/lib/demoEvents"

import { AdminFieldsPreview } from "./AdminFieldsPreview"
import { createDemoPlayback, DEMO_FIELD_ORDER, WATCHING_STATUS, type DemoPlaybackState } from "./demoPlayback"
import { PipelineFrame, type DemoPipelinePane } from "./PipelineFrame"
import {
  buildConfigLines,
  buildSchemaLines,
  DEFAULT_ADMIN_PREVIEW,
  DEFAULT_ADMIN_TITLE,
  DEFAULT_STATUS_DONE,
  DEFAULT_STATUS_IDLE,
  parseDemoAdminSample,
  type DemoPipelineBlockData,
} from "./pipelineData"

function useReducedMotionPreference(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const handleChange = () => setReduced(query.matches)
    query.addEventListener("change", handleChange)
    return () => query.removeEventListener("change", handleChange)
  }, [])
  return reduced
}

/**
 * The hero demo's interactive island — mounted client-side only, after
 * hydration, by `index.tsx`'s `next/dynamic(…, { ssr: false })`. Drives
 * `demoPlayback`'s pure state machine (starting it immediately, the same
 * frame the SSR placeholder already shows, so hydration has nothing to
 * visibly re-settle into) and renders the same `PipelineFrame` the
 * server's placeholder uses, with `AdminFieldsPreview` growing by one
 * field as each save lands.
 */
export function DemoPipeline(props: { block: DemoPipelineBlockData }) {
  const sample = useMemo(() => parseDemoAdminSample(props.block.adminSample), [props.block.adminSample])
  const statusIdle = props.block.statusIdle ?? DEFAULT_STATUS_IDLE
  const statusDone = props.block.statusDone ?? DEFAULT_STATUS_DONE
  const adminTitle = props.block.adminTitle ?? DEFAULT_ADMIN_TITLE
  const adminPreview = props.block.adminPreview ?? DEFAULT_ADMIN_PREVIEW

  const reducedMotion = useReducedMotionPreference()
  const [state, setState] = useState<DemoPlaybackState>(() =>
    reducedMotion
      ? { fields: [...DEMO_FIELD_ORDER], freshField: null, mode: "settled", status: statusIdle, typingField: null }
      : { fields: [], freshField: null, mode: "playing", status: WATCHING_STATUS, typingField: DEMO_FIELD_ORDER[0] }
  )
  const [activeTab, setActiveTab] = useState<DemoPipelinePane>("config")
  const userPickedTabRef = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const playbackRef = useRef<ReturnType<typeof createDemoPlayback> | null>(null)

  useEffect(() => {
    const playback = createDemoPlayback({
      copy: { statusDone, statusIdle },
      onChange: setState,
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
    if (!node || reducedMotion) return
    const observer = new IntersectionObserver(
      (entries) => playbackRef.current?.setVisible((entries[0]?.isIntersecting ?? false) && !document.hidden),
      { threshold: 0.35 }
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

  useEffect(() => {
    if (userPickedTabRef.current || state.mode !== "playing") return
    setActiveTab(state.typingField ? "config" : "admin")
  }, [state.mode, state.typingField])

  function handleToggleClick() {
    if (state.mode === "playing") {
      playbackRef.current?.pause()
      return
    }
    playbackRef.current?.resume()
  }

  function handleReplayClick() {
    userPickedTabRef.current = false
    playbackRef.current?.play()
  }

  return (
    <div ref={containerRef}>
      <PipelineFrame
        activeTab={activeTab}
        adminPreview={adminPreview}
        adminSlot={<AdminFieldsPreview fields={state.fields} sample={sample} />}
        adminTitle={adminTitle}
        configLines={buildConfigLines({
          fields: state.fields,
          freshField: state.freshField,
          typingField: state.typingField,
        })}
        freshField={state.freshField}
        onReplayClick={handleReplayClick}
        onTabChange={(tab) => {
          userPickedTabRef.current = true
          setActiveTab(tab)
        }}
        onToggleClick={handleToggleClick}
        schemaLines={buildSchemaLines({ fields: state.fields, freshField: state.freshField })}
        status={state.status}
        title={state.fields.includes("title") ? sample.title : ""}
        toggleLabel={state.mode === "playing" ? "Pause" : "Play"}
        togglePlaying={state.mode === "playing"}
      />
    </div>
  )
}
