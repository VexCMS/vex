import type { ReactNode } from "react"

export interface ReelHandle {
  destroy: () => void
  getState: () => ReelState
  setVisible: (visible: boolean) => void
  /** The single Pause/Play(/Resume/Replay) control. */
  toggle: () => void
}

/** One line already sitting in a pane before playback starts. */
export interface ReelLineSource {
  /** Plain source text, tokenized through `./syntax`'s `highlightCodeLine` (the reel's own lightweight look, not `CodePane`'s shiki pass). */
  code?: string
  /** A pre-built rich line (terminal prompt/output styling) — a `ReactNode`, never an HTML string: the script is authored TypeScript, not injected markup. */
  html?: ReactNode
}

export type ReelMode = "ended" | "holding" | "paused" | "playing" | "rewinding" | "settled"

/** One pane's starting chrome and its lines before playback replays the script. */
export interface ReelPaneScript extends Pick<ReelLineSource, never> {
  channel?: string
  end?: string
  file: string
  /** Fixed pane height in px — panes never resize as lines are typed/inserted. */
  heightPx: number
  init?: ReelLineSource[]
  label: string
  /** Renders through the shared `~/components/console/TerminalLog` (scroll-to-bottom, flash-in reveal, rewind fade) instead of the generic typed/code `ReelCodeLine` rendering — for a `vex dev`-style terminal pane. */
  terminal?: boolean
  /** Spans every column in `twoColumn` mode (`.reel.two .wide`) — a full-width pane (e.g. a terminal) under side-by-side code panes. No effect outside `twoColumn`. */
  wide?: boolean
  /** Long lines wrap instead of scrolling sideways (the access/outcomes-style panes). */
  wrap?: boolean
}

export interface ReelRenderedLine extends ReelLineSource {
  /** Character count behind the typing duration (`charMs * charCount`). */
  charCount: number
  cls?: string
  /** Currently flashing (an instant, non-typed reveal). */
  flash: boolean
  /** An added line (not a `replaceAt`) — gets `.demo-rewindable` treatment on rewind. */
  isNew: boolean
  key: string
  /** Currently clip-typing — the caller adds the typing class/`--n` custom property. */
  typing: boolean
}

export interface ReelScript {
  /** Screen-reader caption — `design/brand/BRAND.md` §6, a field on the owning block. */
  caption: string
  /** Loops with a hold + rewind instead of stopping after the last step (Local API, codegen). */
  loop?: boolean
  panes: ReelPaneScript[]
  steps: ReelStep[]
}

export interface ReelState {
  controlLabel: "Pause" | "Replay" | "Resume"
  mode: ReelMode
  paneLines: ReelRenderedLine[][]
  /** Set while the rewind fade/close is in flight — the caller sets `data-rewinding` on the pane ancestor. */
  rewinding: boolean
  stateLabel: string
}

/** One step of the script: reveals/replaces one line in one pane. */
export interface ReelStep extends ReelLineSource {
  /** Extra class on the rendered line (e.g. `"add"` for codegen's added-field tint). */
  cls?: string
  /** Insert before this line index, instead of appending. */
  insertAt?: number
  pane: number
  /** Replace the line at this index in place — never gets the rewind fade (it isn't an added line). */
  replaceAt?: number
  /** Line-at-a-time clip-reveal typing (22–24ms/char) instead of an instant flash. */
  typed?: boolean
  /** Typed-char-count override for an `html` step (`code.length` is used otherwise). */
  typedChars?: number
  /** Extra hold after this step before the next one starts, ms. */
  wait?: number
}

/**
 * The Control Room reel's playback state machine — plays a `ReelScript`
 * once it's visible, loops with a hold + fade/close rewind when `loop` is
 * set, and settles to the finished file under reduced motion. Framework-free
 * (same shape as `HomeHero/demoPlayback.ts`) so it's unit-testable with fake
 * timers with no DOM/React involved; `useReel` wires it into a component.
 *
 * Ported from `design/reference/redesign.js`'s `Reel()`: `step()`/`rewind()`/
 * `play()`/`toggle()`/`setVisible()` below mirror its functions one for one.
 *
 * @param props.charMs - ms per typed character (22–24 per the design; default 22).
 * @param props.holdMs - How long a finished loop holds before rewinding (default 6500).
 */
export function createReelPlayback(props: {
  charMs?: number
  holdMs?: number
  idleLabel: string
  onChange: (state: ReelState) => void
  reducedMotion: boolean
  script: ReelScript
}): ReelHandle {
  const { script, idleLabel, reducedMotion, onChange } = props
  const charMs = props.charMs ?? 22
  const holdMs = props.holdMs ?? 6500

  let state = reelSettledState(script, idleLabel)
  let visible = false
  let started = false
  let stepIndex = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  function clearTimer() {
    clearTimeout(timer)
    timer = undefined
  }

  function setState(next: ReelState) {
    state = next
    onChange(state)
  }

  function reset() {
    state = { ...state, paneLines: initPaneLines(script) }
    stepIndex = 0
  }

  function settle() {
    clearTimer()
    setState(reelSettledState(script, idleLabel))
  }

  function step() {
    if (state.mode !== "playing" || !visible) {return}
    if (stepIndex >= script.steps.length) {
      if (script.loop) {
        setState({ ...state, mode: "holding", controlLabel: controlLabelFor("holding"), stateLabel: idleLabel })
        timer = setTimeout(rewind, holdMs)
      } else {
        setState({ ...state, mode: "ended", controlLabel: controlLabelFor("ended"), stateLabel: idleLabel })
      }
      return
    }
    const thisStep = script.steps[stepIndex]
    stepIndex += 1
    const rendered: ReelRenderedLine = {
      key: `step-${stepIndex - 1}`,
      code: thisStep.code,
      html: thisStep.html,
      cls: thisStep.cls,
      typing: Boolean(thisStep.typed),
      flash: !thisStep.typed,
      isNew: thisStep.replaceAt == null || state.paneLines[thisStep.pane]?.[thisStep.replaceAt]?.isNew === true,
      charCount: stepCharCount(thisStep),
    }
    const pane = [...state.paneLines[thisStep.pane]]
    if (thisStep.replaceAt != null) {pane[thisStep.replaceAt] = rendered}
    else if (thisStep.insertAt != null) {pane.splice(thisStep.insertAt, 0, rendered)}
    else {pane.push(rendered)}
    setState({
      ...state,
      paneLines: state.paneLines.map((existing, index) => (index === thisStep.pane ? pane : existing)),
      stateLabel: "playing",
    })

    const revealMs = thisStep.typed ? Math.max(180, rendered.charCount * charMs) : 90
    const settleDelayMs = thisStep.wait ?? (thisStep.typed ? 140 : 60)
    timer = setTimeout(() => {
      const settledPane = state.paneLines[thisStep.pane].map((line) =>
        line.key === rendered.key ? { ...line, typing: false, flash: false } : line
      )
      setState({ ...state, paneLines: state.paneLines.map((existing, index) => (index === thisStep.pane ? settledPane : existing)) })
      step()
    }, revealMs + settleDelayMs)
  }

  function rewind() {
    if (!visible || state.mode !== "holding") {return}
    setState({ ...state, mode: "rewinding", rewinding: true, controlLabel: controlLabelFor("rewinding"), stateLabel: "rewinding" })
    timer = setTimeout(play, 1100)
  }

  function play() {
    if (reducedMotion) {
      settle()
      return
    }
    clearTimer()
    started = true
    reset()
    setState({ ...state, mode: "playing", rewinding: false, controlLabel: controlLabelFor("playing"), stateLabel: "playing" })
    timer = setTimeout(step, 500)
  }

  function toggle() {
    if (state.mode === "holding" || state.mode === "rewinding") {
      clearTimer()
      setState({ ...state, mode: "ended", rewinding: false, controlLabel: controlLabelFor("ended"), stateLabel: idleLabel })
      return
    }
    if (state.mode === "playing") {
      clearTimer()
      setState({ ...state, mode: "paused", controlLabel: controlLabelFor("paused"), stateLabel: "paused" })
      return
    }
    if (state.mode === "paused") {
      setState({ ...state, mode: "playing", controlLabel: controlLabelFor("playing"), stateLabel: "playing" })
      step()
      return
    }
    play()
  }

  function setVisible(next: boolean) {
    visible = next
    if (!next) {
      clearTimer()
      return
    }
    if (state.mode === "playing") {step()}
    else if (state.mode === "holding") {timer = setTimeout(rewind, 2500)}
    else if (!started) {timer = setTimeout(() => visible && !started && play(), 700)}
  }

  return {
    getState: () => state,
    toggle,
    setVisible,
    destroy: clearTimer,
  }
}

/** The script's finished file — every step applied once, in order. Used for the settled/reduced-motion render and as the base `reset()` returns to. */
export function reelFinalLines(script: ReelScript): ReelRenderedLine[][] {
  const lines = initPaneLines(script)
  script.steps.forEach((step, index) => {
    const rendered: ReelRenderedLine = {
      key: `step-${index}`,
      code: step.code,
      html: step.html,
      cls: step.cls,
      typing: false,
      flash: false,
      isNew: step.replaceAt == null || lines[step.pane]?.[step.replaceAt]?.isNew === true,
      charCount: stepCharCount(step),
    }
    const pane = lines[step.pane]
    if (step.replaceAt != null) {pane[step.replaceAt] = rendered}
    else if (step.insertAt != null) {pane.splice(step.insertAt, 0, rendered)}
    else {pane.push(rendered)}
  })
  return lines
}

/** The settled state a reel renders before any timers run — first paint, and reduced motion forever. */
export function reelSettledState(script: ReelScript, idleLabel: string): ReelState {
  return { mode: "settled", rewinding: false, paneLines: reelFinalLines(script), controlLabel: "Replay", stateLabel: idleLabel }
}

function controlLabelFor(mode: ReelMode): ReelState["controlLabel"] {
  if (mode === "playing" || mode === "holding" || mode === "rewinding") {return "Pause"}
  if (mode === "paused") {return "Resume"}
  return "Replay"
}

function initPaneLines(script: ReelScript): ReelRenderedLine[][] {
  return script.panes.map((pane, paneIndex) =>
    (pane.init ?? []).map((line, lineIndex) => ({
      key: `init-${paneIndex}-${lineIndex}`,
      code: line.code,
      html: line.html,
      typing: false,
      flash: false,
      isNew: false,
      charCount: 0,
    }))
  )
}

function stepCharCount(step: ReelStep): number {
  if (step.typedChars != null) {return step.typedChars}
  return step.code?.length ?? 1
}
