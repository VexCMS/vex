import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createReelPlayback, reelFinalLines, type ReelScript, reelSettledState, type ReelState } from "./reelEngine"

const SCRIPT: ReelScript = {
  caption: "A two-step reel.",
  loop: true,
  panes: [{ file: "src/vexcms/collections/testimonials.ts", heightPx: 200, init: [{ code: "export const testimonials = defineCollection({" }, { code: "})" }], label: "You write" }],
  steps: [
    { code: '  quote: text({ required: true }),', insertAt: 1, pane: 0, typed: true },
    { code: '  author: text({ required: true }),', insertAt: 2, pane: 0, typed: true },
  ],
}

describe("reelFinalLines", () => {
  it("applies every step onto the pane's init lines, in order", () => {
    const lines = reelFinalLines(SCRIPT)
    expect(lines[0].map((line) => line.code)).toEqual([
      "export const testimonials = defineCollection({",
      "  quote: text({ required: true }),",
      "  author: text({ required: true }),",
      "})",
    ])
  })

  it("marks inserted/appended lines as new, but never a replaceAt line", () => {
    const script: ReelScript = { ...SCRIPT, steps: [{ ...SCRIPT.steps[0], replaceAt: 1 }] }
    const lines = reelFinalLines(script)
    expect(lines[0][1].isNew).toBe(false)
  })
})

describe("createReelPlayback", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("starts settled, rendering the finished file, with no timers scheduled", () => {
    const states: ReelState[] = []
    const playback = createReelPlayback({ idleLabel: "ready", onChange: (state) => states.push(state), reducedMotion: false, script: SCRIPT })

    expect(playback.getState()).toEqual(reelSettledState(SCRIPT, "ready"))
    expect(vi.getTimerCount()).toBe(0)
    expect(states).toHaveLength(0)
  })

  it("plays once visible, typing each step, then holds and rewinds on a loop", () => {
    const playback = createReelPlayback({ idleLabel: "ready", onChange: () => undefined, reducedMotion: false, script: SCRIPT })
    playback.setVisible(true)
    expect(playback.getState().mode).toBe("settled")

    vi.advanceTimersByTime(700) // the 40%-visible "not started yet" delay
    expect(playback.getState().mode).toBe("playing")
    expect(playback.getState().paneLines[0]).toHaveLength(2) // reset to the init lines

    vi.advanceTimersByTime(500) // play()'s first-step delay
    expect(playback.getState().paneLines[0]).toHaveLength(3)
    expect(playback.getState().paneLines[0][1].typing).toBe(true)

    const firstStepMs = Math.max(180, SCRIPT.steps[0].code!.length * 22) + 140
    vi.advanceTimersByTime(firstStepMs)
    expect(playback.getState().paneLines[0][1].typing).toBe(false)
    expect(playback.getState().paneLines[0]).toHaveLength(4)

    const secondStepMs = Math.max(180, SCRIPT.steps[1].code!.length * 22) + 140
    vi.advanceTimersByTime(secondStepMs)
    expect(playback.getState().mode).toBe("holding")

    vi.advanceTimersByTime(6500) // the loop's hold
    expect(playback.getState().mode).toBe("rewinding")
    expect(playback.getState().rewinding).toBe(true)

    vi.advanceTimersByTime(1100) // the rewind's fade + close, then replay
    expect(playback.getState().mode).toBe("playing")
    expect(playback.getState().paneLines[0]).toHaveLength(2)
  })

  it("stops progressing while not visible, and resumes from where it left off", () => {
    const playback = createReelPlayback({ idleLabel: "ready", onChange: () => undefined, reducedMotion: false, script: SCRIPT })
    playback.setVisible(true)
    vi.advanceTimersByTime(700 + 500)
    expect(playback.getState().paneLines[0]).toHaveLength(3)

    playback.setVisible(false)
    vi.advanceTimersByTime(10_000)
    expect(playback.getState().paneLines[0]).toHaveLength(3) // nothing progressed while hidden

    playback.setVisible(true)
    expect(playback.getState().paneLines[0]).toHaveLength(4) // becoming visible steps immediately
  })

  it("Pause/Play is the only control — pausing mid-play freezes state, resuming continues it", () => {
    const playback = createReelPlayback({ idleLabel: "ready", onChange: () => undefined, reducedMotion: false, script: SCRIPT })
    playback.setVisible(true)
    vi.advanceTimersByTime(700 + 500)
    expect(playback.getState().mode).toBe("playing")

    playback.toggle()
    expect(playback.getState().mode).toBe("paused")
    expect(playback.getState().controlLabel).toBe("Resume")
    vi.advanceTimersByTime(10_000)
    expect(playback.getState().paneLines[0]).toHaveLength(3) // frozen while paused

    playback.toggle()
    expect(playback.getState().mode).toBe("playing")
    expect(playback.getState().controlLabel).toBe("Pause")
  })

  it("under reduced motion, settles to the final file and never schedules a timer", () => {
    const states: ReelState[] = []
    const playback = createReelPlayback({ idleLabel: "ready", onChange: (state) => states.push(state), reducedMotion: true, script: SCRIPT })
    playback.setVisible(true)
    vi.advanceTimersByTime(5000)
    playback.toggle()

    expect(playback.getState()).toEqual(reelSettledState(SCRIPT, "ready"))
    expect(vi.getTimerCount()).toBe(0)
  })
})
