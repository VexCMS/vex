"use client"

import type { RefObject } from "react"

import { useEffect, useMemo, useRef, useState } from "react"

import { useReducedMotion } from "~/components/console/useReducedMotion"

export interface LaunchLine {
  key: string
  kind: "command" | "note" | "output"
  text: string
}

export type LaunchMode = "ended" | "paused" | "playing" | "settled"

export interface LaunchReelResult {
  /** Index of the line currently revealing (typing/flash), or `null` when nothing is mid-reveal. */
  animatingIndex: null | number
  /** Attach to the reel's own root element — drives the 40%-visible `IntersectionObserver`. */
  containerRef: RefObject<HTMLElement | null>
  mode: LaunchMode
  /** How many of `rows`' lines (flattened, in order) are fully revealed. */
  revealedCount: number
  /** The single Pause/Resume control. */
  toggle: () => void
}

export interface LaunchRow {
  label: string
  lines: LaunchLine[]
}

/** Pause after a command types before its output appears — long enough to read what was just typed before the result lands. */
const PAUSE_AFTER_COMMAND_MS = 500
/** Short gap between a row's own non-command lines (its output, then a trailing note). */
const PAUSE_BETWEEN_ROW_LINES_MS = 400
/** Hold on a row's last line before the next row starts — long enough to read it, not just react to a flash. */
const HOLD_ROW_MS = 1300

/**
 * The launch sequence's own playback: unlike `Reel`/`useReel` (which types
 * new lines into a pane), every line here is already laid out from first
 * paint — `visibility` alone toggles as playback reveals each one in
 * order, lighting its row's `Led` once the row's last line finishes.
 * Settles to every line revealed under reduced motion or before mount
 * (same frame SSR/hydration render, so there is nothing to visibly
 * re-settle into), then — unless reduced motion — resets to unrevealed and
 * replays once it scrolls 40% into view, 700 ms after. Pause/Resume is the
 * only control (no Replay), matching `createReelPlayback`'s own rule: every
 * state change happens from an async callback (the observer, a timer),
 * never synchronously in the effect body itself.
 */
export function useLaunchReel(rows: readonly LaunchRow[]): LaunchReelResult {
  const reducedMotion = useReducedMotion()
  const flat = useMemo(() => rows.flatMap((row) => row.lines), [rows])
  const containerRef = useRef<HTMLElement>(null)
  const [revealedCount, setRevealedCount] = useState(flat.length)
  const [animatingIndex, setAnimatingIndex] = useState<null | number>(null)
  const [mode, setMode] = useState<LaunchMode>("settled")
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const startedRef = useRef(false)
  const rowEndIndices = useMemo(() => {
    const ends = new Set<number>()
    let index = -1
    for (const row of rows) {
      index += row.lines.length
      ends.add(index)
    }
    return ends
  }, [rows])

  function step(index: number): void {
    if (index >= flat.length) {
      setAnimatingIndex(null)
      setRevealedCount(flat.length)
      setMode("ended")
      return
    }
    setAnimatingIndex(index)
    const line = flat[index]
    const isCommand = line?.kind === "command"
    const revealMs = isCommand ? Math.max(180, line.text.length * 22) : 90
    const pauseMs = rowEndIndices.has(index) ? HOLD_ROW_MS : isCommand ? PAUSE_AFTER_COMMAND_MS : PAUSE_BETWEEN_ROW_LINES_MS
    timerRef.current = setTimeout(() => {
      setRevealedCount(index + 1)
      setAnimatingIndex(null)
      timerRef.current = setTimeout(() => step(index + 1), pauseMs)
    }, revealMs)
  }

  useEffect(() => {
    startedRef.current = false
    if (reducedMotion) {return undefined}

    const element = containerRef.current
    if (!element) {return undefined}

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !startedRef.current) {
          startedRef.current = true
          timerRef.current = setTimeout(() => {
            setRevealedCount(0)
            setAnimatingIndex(null)
            setMode("playing")
            step(0)
          }, 700)
        }
      },
      { threshold: 0.4 }
    )
    observer.observe(element)

    return () => {
      observer.disconnect()
      window.clearTimeout(timerRef.current)
    }
    // `rows` is static per instance; only a reduced-motion change rebuilds playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion])

  function toggle(): void {
    if (mode === "playing") {
      window.clearTimeout(timerRef.current)
      setMode("paused")
    } else if (mode === "paused") {
      setMode("playing")
      step(revealedCount)
    }
  }

  return { containerRef, revealedCount, animatingIndex, mode, toggle }
}
