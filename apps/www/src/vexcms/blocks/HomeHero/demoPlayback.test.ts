import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createDemoPlayback, DEMO_FIELD_ORDER, DEMO_PLAYBACK_TIMING, type DemoPlaybackState } from "./demoPlayback"
import { demoFieldTypingDurationMs } from "./pipelineData"

const COPY = { statusDone: "Every field is saved. Rewinding…", statusIdle: "regenerated in 38 ms · 6 fields" }

function advanceThroughOneLap(
  playback: ReturnType<typeof createDemoPlayback>,
  options?: { skipFirstFieldGap?: boolean }
) {
  for (const [index, key] of DEMO_FIELD_ORDER.entries()) {
    vi.advanceTimersByTime(
      index === 0 && !options?.skipFirstFieldGap ? DEMO_PLAYBACK_TIMING.playStartDelayMs : DEMO_PLAYBACK_TIMING.stepGapMs
    )
    expect(playback.getState()).toMatchObject({ mode: "playing", typingField: key })
    vi.advanceTimersByTime(demoFieldTypingDurationMs(key))
    vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.saveFlashMs)
  }
  // The last field's `regenerate()` schedules one more `step()` after
  // `stepGapMs` — that's the call that finds no next field and rests.
  vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.stepGapMs)
}

describe("createDemoPlayback", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("starts settled with every field and schedules nothing under reduced motion", () => {
    const states: DemoPlaybackState[] = []
    const typing: boolean[] = []
    const playback = createDemoPlayback({
      copy: COPY,
      onChange: (state) => states.push(state),
      onTyping: (value) => typing.push(value),
      reducedMotion: true,
    })

    expect(playback.getState()).toEqual({
      fields: [...DEMO_FIELD_ORDER],
      freshField: null,
      mode: "settled",
      status: COPY.statusIdle,
      typingField: null,
    })

    playback.setVisible(true)
    playback.start()
    playback.play()
    playback.resume()

    expect(vi.getTimerCount()).toBe(0)
    expect(states).toHaveLength(0)
    expect(typing).toHaveLength(0)
  })

  it("start() jumps straight into typing the first field, no watching gap", () => {
    const playback = createDemoPlayback({ copy: COPY, onChange: () => undefined, onTyping: () => undefined, reducedMotion: false })
    playback.setVisible(true)
    playback.start()
    expect(playback.getState()).toMatchObject({ fields: [], mode: "playing", typingField: "title" })
  })

  it("the save delay is derived from the line's own length, not a flat timer — a save can't land mid-character", () => {
    const playback = createDemoPlayback({ copy: COPY, onChange: () => undefined, onTyping: () => undefined, reducedMotion: false })
    playback.setVisible(true)
    playback.start()

    const titleDuration = demoFieldTypingDurationMs("title")
    // `featured`'s line is shorter than `title`'s — if the delay were a
    // flat per-field constant instead of `length * 24ms + settle`, the
    // two would be equal.
    expect(demoFieldTypingDurationMs("featured")).toBeLessThan(titleDuration)

    vi.advanceTimersByTime(titleDuration - 1)
    expect(playback.getState().fields).toEqual([])
    vi.advanceTimersByTime(1)
    expect(playback.getState().fields).toEqual(["title"])
  })

  it("plays one lap field by field, holds the finished file for the full rest beat, then rewinds — forever", () => {
    const typing: boolean[] = []
    const playback = createDemoPlayback({
      copy: COPY,
      onChange: () => undefined,
      onTyping: (value) => typing.push(value),
      reducedMotion: false,
    })
    playback.setVisible(true)
    playback.play()
    expect(typing).toEqual([true])

    advanceThroughOneLap(playback)
    expect(playback.getState()).toEqual({
      fields: [...DEMO_FIELD_ORDER],
      freshField: null,
      mode: "playing",
      status: COPY.statusDone,
      typingField: null,
    })
    // Still "busy" through the rest beat — the loop hasn't stopped, it's resting.
    expect(typing).toEqual([true])

    // The whole hold (DEMO_PLAYBACK_TIMING.restMs, ~8s) elapses with the
    // finished file still on screen, not rewound early.
    vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.restMs - 1)
    expect(playback.getState()).toMatchObject({ fields: [...DEMO_FIELD_ORDER], status: COPY.statusDone })
    vi.advanceTimersByTime(1)
    expect(playback.getState()).toMatchObject({ fields: [], mode: "playing", typingField: null })

    // Second lap, straight through again.
    advanceThroughOneLap(playback)
    expect(playback.getState()).toMatchObject({ fields: [...DEMO_FIELD_ORDER], status: COPY.statusDone })
    expect(typing).toEqual([true])
  })

  it("pause() stops the loop (drops a half-typed field) and resume() continues from where it left off", () => {
    const typing: boolean[] = []
    const playback = createDemoPlayback({
      copy: COPY,
      onChange: () => undefined,
      onTyping: (value) => typing.push(value),
      reducedMotion: false,
    })
    playback.setVisible(true)
    playback.start()
    expect(playback.getState().typingField).toBe("title")

    playback.pause()
    expect(playback.getState()).toMatchObject({ fields: [], mode: "paused", typingField: null })
    expect(typing).toEqual([true, false])

    vi.advanceTimersByTime(10_000)
    expect(playback.getState().fields).toEqual([])

    playback.resume()
    expect(playback.getState()).toMatchObject({ mode: "playing", typingField: "title" })
    expect(typing).toEqual([true, false, true])
  })

  it("setVisible(false) pauses progress without changing mode, resuming the same field when visible again", () => {
    const playback = createDemoPlayback({ copy: COPY, onChange: () => undefined, onTyping: () => undefined, reducedMotion: false })
    playback.setVisible(true)
    playback.start()
    expect(playback.getState().typingField).toBe("title")

    playback.setVisible(false)
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(10_000)
    expect(playback.getState().typingField).toBe("title")

    playback.setVisible(true)
    expect(playback.getState().typingField).toBe("title")
    vi.advanceTimersByTime(demoFieldTypingDurationMs("title"))
    expect(playback.getState().fields).toEqual(["title"])
  })

  it("a redundant setVisible(true) while already visible and playing never double-steps (no duplicate field)", () => {
    const playback = createDemoPlayback({ copy: COPY, onChange: () => undefined, onTyping: () => undefined, reducedMotion: false })
    playback.setVisible(true)
    playback.start()
    // Real `IntersectionObserver`s can fire more than once for the same
    // intersection state — a second `true` must be a no-op, not a second
    // `step()` racing the already-scheduled one into typing `title` twice.
    playback.setVisible(true)
    playback.setVisible(true)
    vi.advanceTimersByTime(demoFieldTypingDurationMs("title") + DEMO_PLAYBACK_TIMING.saveFlashMs)
    expect(playback.getState().fields).toEqual(["title"])
  })

  it("play() resets to an empty file and plays again, even mid-lap (Replay)", () => {
    const playback = createDemoPlayback({ copy: COPY, onChange: () => undefined, onTyping: () => undefined, reducedMotion: false })
    playback.setVisible(true)
    playback.start()
    vi.advanceTimersByTime(demoFieldTypingDurationMs("title"))
    expect(playback.getState().fields).toEqual(["title"])

    playback.play()
    expect(playback.getState()).toMatchObject({ fields: [], mode: "playing", typingField: null })
  })
})
