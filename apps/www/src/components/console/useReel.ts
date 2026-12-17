"use client"

import type { RefObject } from "react"

import { useEffect, useRef, useState } from "react"

import type { ReelHandle, ReelScript, ReelState } from "./reelEngine"

import { createReelPlayback, reelSettledState } from "./reelEngine"
import { useReducedMotion } from "./useReducedMotion"

export interface UseReelResult {
  /** Attach to the reel's own root element — drives the 40%-visible `IntersectionObserver`. */
  containerRef: RefObject<HTMLElement | null>
  state: ReelState
  /** The single Pause/Play(/Resume/Replay) control. */
  toggle: () => void
}

/**
 * Wires `createReelPlayback` into a component: first paint renders the
 * settled/finished file (same frame the engine starts in, so hydration has
 * nothing to visibly re-settle into — `HomeHero/DemoPipeline`'s own
 * convention), then an `IntersectionObserver` at the design's 40% threshold
 * starts playback once the reel scrolls into view.
 */
export function useReel(props: { charMs?: number; holdMs?: number; idleLabel: string; script: ReelScript; }): UseReelResult {
  const reducedMotion = useReducedMotion()
  const containerRef = useRef<HTMLElement>(null)
  const playbackRef = useRef<null | ReelHandle>(null)
  const [state, setState] = useState<ReelState>(() => reelSettledState(props.script, props.idleLabel))

  useEffect(() => {
    const playback = createReelPlayback({
      script: props.script,
      idleLabel: props.idleLabel,
      reducedMotion,
      charMs: props.charMs,
      holdMs: props.holdMs,
      onChange: setState,
    })
    playbackRef.current = playback

    const element = containerRef.current
    const observer =
      element &&
      new IntersectionObserver(([entry]) => playback.setVisible(entry.isIntersecting), { threshold: 0.4 })
    observer?.observe(element as Element)

    return () => {
      observer?.disconnect()
      playback.destroy()
    }
    // `script`/`idleLabel` are static per reel instance; only a reduced-motion
    // change should tear down and rebuild the engine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion])

  return { state, toggle: () => playbackRef.current?.toggle(), containerRef }
}
