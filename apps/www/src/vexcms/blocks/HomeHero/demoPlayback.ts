import { demoFieldTypingDurationMs } from "./pipelineData"

export const DEMO_FIELD_ORDER = ["title", "slug", "featured", "cover", "tags", "minutes"] as const

export type DemoFieldKey = (typeof DEMO_FIELD_ORDER)[number]

export type DemoPlaybackMode = "settled" | "playing" | "paused"

export interface DemoPlaybackState {
  fields: DemoFieldKey[]
  freshField: DemoFieldKey | null
  mode: DemoPlaybackMode
  status: string
  typingField: DemoFieldKey | null
}

export interface DemoPlaybackCopy {
  statusDone: string
  statusIdle: string
}

export const DEMO_PLAYBACK_TIMING = {
  playStartDelayMs: 900,
  /** How long the finished file holds, fully saved, before the loop rewinds and replays — long enough to actually read it. */
  restMs: 8_000,
  saveFlashMs: 240,
  stepGapMs: 750,
} as const

export const WATCHING_STATUS = "watching src/vexcms/collections/posts.ts"
const SAVING_STATUS = "saved · regenerating…"

function regeneratedStatus(fieldCount: number): string {
  return `regenerated in ${24 + fieldCount * 3} ms`
}

function pausedStatus(fieldCount: number): string {
  return `paused · ${fieldCount} of ${DEMO_FIELD_ORDER.length} fields`
}

export interface DemoPlaybackHandle {
  destroy: () => void
  getState: () => DemoPlaybackState
  pause: () => void
  /** Restarts the loop from an empty file — the "watching…" beat, then types `title`. Used by the Replay control. */
  play: () => void
  resume: () => void
  /** Jumps straight into typing the first field, no "watching…" beat — the frame the SSR placeholder already shows, so hydration has nothing to visibly re-settle into. Used once, on mount. */
  start: () => void
  setVisible: (visible: boolean) => void
}

/**
 * Pure state machine behind the hero demo's config → schema → admin
 * pipeline. Framework-free (no DOM, no React) so it's unit-testable with
 * fake timers; `DemoPipeline` is the only caller and owns every side effect
 * (rendering, the `vx-demo` event).
 *
 * Loops forever while visible: type each field in, save it (flash `✓
 * Saved`), regenerate the schema, rest once the whole file is saved, then
 * rewind to an empty file and start again — every intermediate state
 * matches `generateVexSchema`'s real output (see `pipelineData.ts`'s
 * `buildSchemaLines`): `updatedAt` and its index are always present, and
 * `by_slug` appears once `slug` is saved.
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
 * @returns A handle the owning component drives and tears down on unmount.
 */
export function createDemoPlayback(props: {
  copy: DemoPlaybackCopy
  onChange: (state: DemoPlaybackState) => void
  onTyping: (typing: boolean) => void
  reducedMotion: boolean
}): DemoPlaybackHandle {
  let state: DemoPlaybackState = {
    fields: [...DEMO_FIELD_ORDER],
    freshField: null,
    mode: "settled",
    status: props.copy.statusIdle,
    typingField: null,
  }
  let visible = false
  let lastTyping: boolean | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  function emit() {
    props.onChange(state)
  }

  function setTyping(next: boolean) {
    if (lastTyping === next) return
    lastTyping = next
    props.onTyping(next)
  }

  function clear() {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function step() {
    if (state.mode !== "playing" || !visible) {
      setTyping(false)
      return
    }
    const nextKey = DEMO_FIELD_ORDER[state.fields.length]
    if (nextKey === undefined) {
      rest()
      return
    }
    state = { ...state, freshField: null, typingField: nextKey }
    emit()
    timer = setTimeout(() => save(nextKey), demoFieldTypingDurationMs(nextKey))
  }

  function save(key: DemoFieldKey) {
    state = {
      ...state,
      fields: [...state.fields, key],
      freshField: key,
      status: SAVING_STATUS,
      typingField: null,
    }
    emit()
    timer = setTimeout(() => regenerate(key), DEMO_PLAYBACK_TIMING.saveFlashMs)
  }

  function regenerate(key: DemoFieldKey) {
    state = { ...state, freshField: key, status: regeneratedStatus(state.fields.length) }
    emit()
    timer = setTimeout(step, DEMO_PLAYBACK_TIMING.stepGapMs)
  }

  /** Every field saved — a beat on the finished file before the loop rewinds. */
  function rest() {
    state = { ...state, freshField: null, status: props.copy.statusDone, typingField: null }
    emit()
    timer = setTimeout(rewind, DEMO_PLAYBACK_TIMING.restMs)
  }

  function rewind() {
    if (state.mode !== "playing" || !visible) {
      setTyping(false)
      return
    }
    state = { ...state, fields: [], freshField: null, status: WATCHING_STATUS, typingField: null }
    emit()
    timer = setTimeout(step, DEMO_PLAYBACK_TIMING.playStartDelayMs)
  }

  function playFrom(opts: { typeFirstFieldImmediately: boolean }) {
    if (props.reducedMotion) return
    clear()
    setTyping(true)
    if (opts.typeFirstFieldImmediately) {
      const first = DEMO_FIELD_ORDER[0]
      state = { fields: [], freshField: null, mode: "playing", status: WATCHING_STATUS, typingField: first }
      emit()
      timer = setTimeout(() => save(first), demoFieldTypingDurationMs(first))
    } else {
      state = { fields: [], freshField: null, mode: "playing", status: WATCHING_STATUS, typingField: null }
      emit()
      timer = setTimeout(step, DEMO_PLAYBACK_TIMING.playStartDelayMs)
    }
  }

  return {
    destroy: clear,
    getState: () => state,
    pause() {
      if (state.mode !== "playing") return
      clear()
      setTyping(false)
      state = {
        ...state,
        freshField: null,
        mode: "paused",
        status: pausedStatus(state.fields.length),
        typingField: null,
      }
      emit()
    },
    play: () => playFrom({ typeFirstFieldImmediately: false }),
    resume() {
      if (props.reducedMotion || state.mode !== "paused") return
      state = { ...state, mode: "playing", status: WATCHING_STATUS }
      setTyping(true)
      emit()
      step()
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
      if (props.reducedMotion || wasVisible) return
      // Becoming visible again after having been off-screen/tab-hidden —
      // `setVisible(false)` always clears the timer, so there is nothing
      // in flight to double up with. A redundant `true` (the real
      // `IntersectionObserver` firing more than once for the same state)
      // is a no-op (`wasVisible` above), not a second `step()` racing an
      // already-scheduled one into duplicating a field.
      if (state.mode === "playing") step()
    },
  }
}
