import type { RailEventDetail } from "~/lib/demoEvents"

import { demoFieldRowStepMs, demoFieldTypingDurationMs } from "./pipelineData"

export const DEMO_FIELD_ORDER = ["title", "slug", "featured", "cover", "tags", "minutes"] as const

export type DemoFieldKey = (typeof DEMO_FIELD_ORDER)[number]

export interface DemoPlaybackCopy {
  statusDone: string
  statusIdle: string
}

export type DemoPlaybackMode = "holding" | "paused" | "playing" | "rewinding" | "settled"

export interface DemoPlaybackState {
  fields: DemoFieldKey[]
  freshField: DemoFieldKey | null
  mode: DemoPlaybackMode
  /** True only during `"rewinding"` — the caller sets `data-rewinding` on the pane ancestor, driving `.demo-rewindable`'s fade (320ms) then close (420ms). */
  rewinding: boolean
  status: string
  typingField: DemoFieldKey | null
  /** How many of `typingField`'s own rows count toward the tail's position right now — 0 when nothing's typing, 1 the instant typing starts (row 0's first frame counts immediately), then one more at each later row's own first character (`demoFieldRowStepMs`'s schedule) — never a row's *last* character, which left the tail sitting on that row's own line for its whole typing duration (developer review 2026-12-20, a regression of the original per-row fix at 2026-12-21, which first cured jumping the field's full height at typing-start — a floating gap above the tail before any character appeared — and jumping only at save — the tail overlapping whichever row was still typing). */
  typingRowsRevealed: number
}

export const DEMO_PLAYBACK_TIMING = {
  playStartDelayMs: 900,
  /** How long the finished file holds, fully saved, before the loop rewinds and replays — long enough to actually read it (Decision 4 / PROMPT Part D.1: 6.5s). */
  holdMs: 6_500,
  /** The field-line opacity fade (420ms, staggered up to 420ms more across the last reserved slot, see `--demo-slot`) and the trailing-line `.demo-closeup` transform slide (420ms, starts immediately), plus a short settle before the replay starts. Neither animates a real box size — both are a FLIP (opacity + transform only) that the Layout Instability API never scores (CLS fix, developer review 2026-12-16 round 4) — so this no longer needs the long, slow timing rounds 2/3 used to spread a real `max-height` collapse thin. */
  rewindMs: 950,
  saveFlashMs: 240,
  stepGapMs: 750,
} as const

export const WATCHING_STATUS = "watching src/vexcms/collections/posts.ts"
const SAVING_STATUS = "saved · regenerating…"

export interface DemoPlaybackHandle {
  destroy: () => void
  getState: () => DemoPlaybackState
  /**
   * Stops the loop wherever it is: mid-type (dropping the half-typed line —
   * the file on disk is the last save), holding, or mid-rewind (cancelling
   * the collapse so nothing is left half-closed). The admin form is live
   * from here until `resume()`.
   */
  pause: () => void
  /** Restarts the loop from an empty file — the "watching…" beat, then types `title`. Used by the Replay control. */
  play: () => void
  resume: () => void
  setVisible: (visible: boolean) => void
  /** Jumps straight into typing the first field, no "watching…" beat — the frame the SSR placeholder already shows, so hydration has nothing to visibly re-settle into. Used once, on mount. */
  start: () => void
}

/**
 * Pure state machine behind the hero demo's config → schema → admin
 * pipeline. Framework-free (no DOM, no React) so it's unit-testable with
 * fake timers; `DemoPipeline` is the only caller and owns every side effect
 * (rendering, the `vx-demo`/`vx-rail` events).
 *
 * Loops forever while visible: type each field in, save it (flash `✓
 * Saved`), regenerate the schema, hold the finished file for `holdMs`
 * (fully saved, admin form live), rewind (fade then close up — the caller
 * reads `rewinding`/`mode === "rewinding"` to apply `.demo-rewindable`),
 * then start again — every intermediate state matches `generateVexSchema`'s
 * real output (see `pipelineData.ts`'s `buildSchemaLines`): `updatedAt` and
 * its index are always present, and `by_slug` appears once `slug` is saved.
 *
 * @param props.copy - The idle/done status text (`statusIdle`/`statusDone`
 *   block fields); every other status string is mechanical, not CMS-authored.
 * @param props.reducedMotion - When `true`, every method is a no-op — the
 *   handle stays in its initial `"settled"` state forever and schedules no
 *   timer.
 * @param props.onChange - Called with the new state on every transition.
 * @param props.onTyping - Called when the demo starts/stops being "busy" —
 *   true for the whole duration of a loop lap (not just while a line
 *   types), false once paused or scrolled off-screen/tab hidden. Feeds
 *   `vx-demo`.
 * @param props.onRailEvent - Called at the same points the reference's
 *   `Rail()` listens for (`~/lib/demoEvents`'s `RailEventDetail` union),
 *   feeding `HomeRail`'s `vx-rail` events.
 * @returns A handle the owning component drives and tears down on unmount.
 */
export function createDemoPlayback(props: {
  copy: DemoPlaybackCopy
  onChange: (state: DemoPlaybackState) => void
  onRailEvent?: (detail: RailEventDetail) => void
  onTyping: (typing: boolean) => void
  reducedMotion: boolean
}): DemoPlaybackHandle {
  let state: DemoPlaybackState = {
    fields: [...DEMO_FIELD_ORDER],
    freshField: null,
    mode: "settled",
    rewinding: false,
    status: props.copy.statusIdle,
    typingField: null,
    typingRowsRevealed: 0,
  }
  let visible = false
  let lastTyping: boolean | null = null
  // A run of row-step ticks (one per typing field's rows but its last, see
  // `demoFieldRowStepMs`) now fires alongside the field's own save timer —
  // more than one timer in flight at once, all of which pausing/hiding
  // must cancel together, hence an array instead of the one-timer-at-a-time
  // `timer` this used to be.
  let timers: ReturnType<typeof setTimeout>[] = []

  function emit() {
    props.onChange(state)
  }

  function railEvent(detail: RailEventDetail) {
    props.onRailEvent?.(detail)
  }

  function setTyping(next: boolean) {
    if (lastTyping === next) {return}
    lastTyping = next
    props.onTyping(next)
  }

  function clear() {
    for (const timer of timers) {clearTimeout(timer)}
    timers = []
  }

  function schedule(fn: () => void, ms: number) {
    timers.push(setTimeout(fn, ms))
  }

  /** Steps `typingRowsRevealed` up to `rowIndex + 1` the moment `key`'s row `rowIndex` *starts* appearing (its own first character) — counting the row actively typing as revealed from its first frame, not its last, so the tail always sits on the line below it. A no-op if something else (a pause, a save, the next field) already moved on from typing this exact row of this exact field. */
  function tickRow(key: DemoFieldKey, rowIndex: number) {
    if (state.mode !== "playing" || !visible || state.typingField !== key || state.typingRowsRevealed !== rowIndex) {return}
    state = { ...state, typingRowsRevealed: rowIndex + 1 }
    emit()
  }

  function step() {
    if (state.mode !== "playing" || !visible) {
      setTyping(false)
      return
    }
    const nextKey = DEMO_FIELD_ORDER[state.fields.length]
    if (nextKey === undefined) {
      hold()
      return
    }
    // Row 0 counts as revealed from this very frame — it starts typing
    // the instant `typingField` becomes `nextKey`, same as every other
    // row counts from its own first character, not its last.
    state = { ...state, freshField: null, typingField: nextKey, typingRowsRevealed: 1 }
    emit()
    railEvent({ type: "typing" })
    demoFieldRowStepMs(nextKey).forEach((ms, index) => schedule(() => tickRow(nextKey, index + 1), ms))
    schedule(() => save(nextKey), demoFieldTypingDurationMs(nextKey))
  }

  function save(key: DemoFieldKey) {
    state = {
      ...state,
      fields: [...state.fields, key],
      freshField: key,
      status: SAVING_STATUS,
      typingField: null,
      typingRowsRevealed: 0,
    }
    emit()
    railEvent({ type: "save", file: "posts.ts" })
    schedule(() => regenerate(key), DEMO_PLAYBACK_TIMING.saveFlashMs)
  }

  function regenerate(key: DemoFieldKey) {
    state = { ...state, freshField: key, status: regeneratedStatus(state.fields.length) }
    emit()
    railEvent({ type: "regen", ms: regeneratedMs(state.fields.length) })
    schedule(step, DEMO_PLAYBACK_TIMING.stepGapMs)
  }

  /** Every field saved — holds the finished file (admin form live) before the loop rewinds. */
  function hold() {
    state = { ...state, mode: "holding", freshField: null, status: props.copy.statusDone, typingField: null, typingRowsRevealed: 0 }
    emit()
    railEvent({ type: "end" })
    schedule(collapse, DEMO_PLAYBACK_TIMING.holdMs)
  }

  /** Fades the added lines/fields, then closes the brackets back up — `rewinding: true` for the whole beat. */
  function collapse() {
    if (state.mode !== "holding" || !visible) {return}
    state = { ...state, mode: "rewinding", rewinding: true, status: "rewinding" }
    emit()
    schedule(() => playFrom({ typeFirstFieldImmediately: false }), DEMO_PLAYBACK_TIMING.rewindMs)
  }

  function playFrom(opts: { typeFirstFieldImmediately: boolean }) {
    if (props.reducedMotion) {return}
    clear()
    setTyping(true)
    railEvent({ type: "play" })
    if (opts.typeFirstFieldImmediately) {
      const first = DEMO_FIELD_ORDER[0]
      state = {
        fields: [],
        freshField: null,
        mode: "playing",
        rewinding: false,
        status: WATCHING_STATUS,
        typingField: first,
        // Row 0 counts as revealed from this very frame — see `step()`.
        typingRowsRevealed: 1,
      }
      emit()
      railEvent({ type: "typing" })
      demoFieldRowStepMs(first).forEach((ms, index) => schedule(() => tickRow(first, index + 1), ms))
      schedule(() => save(first), demoFieldTypingDurationMs(first))
    } else {
      state = {
        fields: [],
        freshField: null,
        mode: "playing",
        rewinding: false,
        status: WATCHING_STATUS,
        typingField: null,
        typingRowsRevealed: 0,
      }
      emit()
      schedule(step, DEMO_PLAYBACK_TIMING.playStartDelayMs)
    }
  }

  return {
    destroy: clear,
    getState: () => state,
    pause() {
      if (state.mode === "holding" || state.mode === "rewinding") {
        clear()
        setTyping(false)
        state = { ...state, mode: "paused", rewinding: false, status: pausedStatus(state.fields.length) }
        emit()
        railEvent({ type: "pause" })
        return
      }
      if (state.mode !== "playing") {return}
      clear()
      setTyping(false)
      state = {
        ...state,
        freshField: null,
        mode: "paused",
        status: pausedStatus(state.fields.length),
        typingField: null,
        typingRowsRevealed: 0,
      }
      emit()
      railEvent({ type: "pause" })
    },
    play: () => playFrom({ typeFirstFieldImmediately: false }),
    resume() {
      if (props.reducedMotion || state.mode !== "paused") {return}
      const fieldCount = state.fields.length
      if (fieldCount > 0 && fieldCount < DEMO_FIELD_ORDER.length) {
        state = { ...state, mode: "playing", rewinding: false, status: WATCHING_STATUS }
        setTyping(true)
        emit()
        step()
        return
      }
      playFrom({ typeFirstFieldImmediately: false })
    },
    start: () => playFrom({ typeFirstFieldImmediately: true }),
    setVisible(next) {
      const wasVisible = visible
      visible = next
      if (!visible) {
        clear()
        setTyping(false)
        return
      }
      if (props.reducedMotion || wasVisible) {return}
      // Becoming visible again after having been off-screen/tab-hidden —
      // `setVisible(false)` always clears the timer, so there is nothing
      // in flight to double up with. A redundant `true` (the real
      // `IntersectionObserver` firing more than once for the same state)
      // is a no-op (`wasVisible` above), not a second step racing an
      // already-scheduled one into duplicating a field.
      if (state.mode === "playing") {step()}
      else if (state.mode === "holding") {schedule(collapse, 2_500)}
      else if (state.mode === "rewinding") {schedule(() => playFrom({ typeFirstFieldImmediately: false }), 500)}
    },
  }
}

function pausedStatus(fieldCount: number): string {
  return `paused · ${fieldCount} of ${DEMO_FIELD_ORDER.length} fields`
}

function regeneratedMs(fieldCount: number): number {
  return 24 + fieldCount * 3
}

function regeneratedStatus(fieldCount: number): string {
  return `regenerated in ${regeneratedMs(fieldCount)} ms`
}
