import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { RailEventDetail } from "~/lib/demoEvents"

import {
  createDemoPlayback,
  DEMO_FIELD_ORDER,
  DEMO_PLAYBACK_TIMING,
  type DemoPlaybackHandle,
  type DemoPlaybackState,
  WATCHING_STATUS,
} from "./demoPlayback"
import { demoFieldTypingDurationMs } from "./pipelineData"

const COPY = { statusDone: "Every field is saved.", statusIdle: "regenerated in 38 ms · 6 fields" }

function advanceThroughOneLap(playback: DemoPlaybackHandle, options?: { skipFirstFieldGap?: boolean }) {
  for (const [index, key] of DEMO_FIELD_ORDER.entries()) {
    vi.advanceTimersByTime(
      index === 0 && !options?.skipFirstFieldGap ? DEMO_PLAYBACK_TIMING.playStartDelayMs : DEMO_PLAYBACK_TIMING.stepGapMs
    )
    expect(playback.getState()).toMatchObject({ mode: "playing", typingField: key })
    vi.advanceTimersByTime(demoFieldTypingDurationMs(key))
    vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.saveFlashMs)
  }
  // The last field's `regenerate()` schedules one more `step()` after
  // `stepGapMs` — that's the call that finds no next field and holds.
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
      rewinding: false,
      status: COPY.statusIdle,
      typingField: null,
      typingRowsRevealed: 0,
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

  it("plays one lap, holds the finished file for 6.5s, rewinds (fade+close), then replays — forever", () => {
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
      mode: "holding",
      rewinding: false,
      status: COPY.statusDone,
      typingField: null,
      typingRowsRevealed: 0,
    })
    // Still "busy" through the hold — the loop hasn't stopped, it's holding.
    expect(typing).toEqual([true])

    // The whole hold (DEMO_PLAYBACK_TIMING.holdMs, 6.5s) elapses with the
    // finished file still on screen, not rewound early.
    vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.holdMs - 1)
    expect(playback.getState()).toMatchObject({ fields: [...DEMO_FIELD_ORDER], mode: "holding", status: COPY.statusDone })
    vi.advanceTimersByTime(1)
    // Rewinding: the fields stay on screen (fading, then closing up via
    // `.demo-rewindable`/`rewinding: true`) for `rewindMs` before the file
    // actually empties and the next lap's "watching" gap starts.
    expect(playback.getState()).toEqual({
      fields: [...DEMO_FIELD_ORDER],
      freshField: null,
      mode: "rewinding",
      rewinding: true,
      status: "rewinding",
      typingField: null,
      typingRowsRevealed: 0,
    })
    vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.rewindMs - 1)
    expect(playback.getState()).toMatchObject({ fields: [...DEMO_FIELD_ORDER], mode: "rewinding" })
    vi.advanceTimersByTime(1)
    expect(playback.getState()).toMatchObject({ fields: [], mode: "playing", rewinding: false, typingField: null })

    // Second lap, straight through again.
    advanceThroughOneLap(playback)
    expect(playback.getState()).toMatchObject({ fields: [...DEMO_FIELD_ORDER], mode: "holding", status: COPY.statusDone })
    expect(typing).toEqual([true])
  })

  it("emits the rail events a loop lap produces, in order", () => {
    const events: RailEventDetail[] = []
    const playback = createDemoPlayback({
      copy: COPY,
      onChange: () => undefined,
      onRailEvent: (detail) => events.push(detail),
      onTyping: () => undefined,
      reducedMotion: false,
    })
    playback.setVisible(true)
    playback.play()
    advanceThroughOneLap(playback)

    expect(events[0]).toEqual({ type: "play" })
    expect(events[1]).toEqual({ type: "typing" })
    expect(events[2]).toEqual({ file: "posts.ts", type: "save" })
    expect(events[3]).toMatchObject({ type: "regen" })
    expect(events.at(-1)).toEqual({ type: "end" })
  })

  it("pause() during the hold stops immediately — no waiting for the rewind — and the form is live", () => {
    const typing: boolean[] = []
    const playback = createDemoPlayback({
      copy: COPY,
      onChange: () => undefined,
      onTyping: (value) => typing.push(value),
      reducedMotion: false,
    })
    playback.setVisible(true)
    playback.play()
    advanceThroughOneLap(playback)
    expect(playback.getState().mode).toBe("holding")

    playback.pause()
    expect(playback.getState()).toMatchObject({
      fields: [...DEMO_FIELD_ORDER],
      mode: "paused",
      rewinding: false,
      status: `paused · ${DEMO_FIELD_ORDER.length} of ${DEMO_FIELD_ORDER.length} fields`,
    })
    expect(typing).toEqual([true, false])

    // Nothing left running — the hold's own timer was cleared, not just raced.
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.holdMs)
    expect(playback.getState().mode).toBe("paused")
  })

  it("pause() stops the loop (drops a half-typed field); resuming before any field saved restarts the lap", () => {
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

    // Nothing was saved before the pause, so resume() restarts the lap from
    // scratch (the same "watching" gap `play()` itself uses), not mid-type.
    playback.resume()
    expect(playback.getState()).toMatchObject({ mode: "playing", status: WATCHING_STATUS, typingField: null })
    expect(typing).toEqual([true, false, true])
    vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.playStartDelayMs)
    expect(playback.getState().typingField).toBe("title")
  })

  it("resume() after a field was already saved continues mid-lap, no watching gap", () => {
    const playback = createDemoPlayback({ copy: COPY, onChange: () => undefined, onTyping: () => undefined, reducedMotion: false })
    playback.setVisible(true)
    playback.start()
    vi.advanceTimersByTime(demoFieldTypingDurationMs("title"))
    expect(playback.getState().fields).toEqual(["title"])

    vi.advanceTimersByTime(DEMO_PLAYBACK_TIMING.saveFlashMs)
    playback.pause()
    expect(playback.getState()).toMatchObject({ fields: ["title"], mode: "paused" })

    playback.resume()
    expect(playback.getState()).toMatchObject({ mode: "playing", typingField: "slug" })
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
