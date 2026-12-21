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
  /** How many of {@link closeupShift}'s reserved units are already revealed right now — `closeupShift - closeupRevealed` is the live gap still to close. Pairs with `closeupShift` the same way HomeHero's `pipelineData.ts` does: a pure `transform` on the group's wrapper (see `renderReelLines`), never a box-size change, so it costs no layout shift. */
  closeupRevealed?: number
  /** This line is part of a trailing closer group that sits directly under the last-revealed line above it and steps down (one grouped `transform: translateY`, not a reflow) as more is revealed — like a real editor's closing brace. The group's fixed total reserved-unit count (HomeHero's `closeupShift` scheme, Local API reel, developer review 2026-12-21); every consecutive line in a pane sharing the same value renders as one wrapper. */
  closeupShift?: number
  /** Plain source text, tokenized through `./syntax`'s `highlightCodeLine` (the reel's own lightweight look, not `CodePane`'s shiki pass). */
  code?: string
  /** A pre-built rich line (terminal prompt/output styling) — a `ReactNode`, never an HTML string: the script is authored TypeScript, not injected markup. */
  html?: ReactNode
  /** An `init` line not yet revealed — pre-rendered at its final position (opacity 0, `aria-hidden`) so a later `replaceAt` step only ever fades it in, never inserts/shifts a sibling (no reflow/pop — Local API reel, developer review 2026-12-20). Cleared automatically once a step replaces the line. */
  pending?: boolean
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
  /** Currently opacity-fading in (a staged-reveal step, no caret/clip) — the caller adds the fade class. */
  fading: boolean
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
  /** Opacity-fades the line in (no caret, no clip-reveal) instead of an instant flash or typed clip-reveal — staged semantic-chunk reveals (Local API reel). A quick, fixed-duration fade, so a run of consecutive `fade` steps with no explicit `wait` reads as one chunk appearing together; an explicit `wait` on the chunk's last step is what separates it from the next chunk. */
  fade?: boolean
  /** Chains this step into the same simultaneous reveal batch as the next step(s) — a run of `group: true` steps (ending at the first step without it) applies as one state update with one timer, instead of each line fading in on its own tick. */
  group?: boolean
  /** Insert before this line index, instead of appending. */
  insertAt?: number
  pane: number
  /** Silently updates a line already on screen (e.g. a closer group's `closeupRevealed` stepping down) with no fade/flash/typing effect — only the group wrapper's own `transform` transition is visible. Suppresses the default flash a non-`typed`/non-`fade` step would otherwise get. */
  quiet?: boolean
  /** Replace the line at this index in place — never gets the rewind fade (it isn't an added line), unless `rewindFade` overrides that. */
  replaceAt?: number
  /** Forces the rewind-fade (`isNew`/`.demo-rewindable`) treatment on a `replaceAt` step that wouldn't normally get it — for a pane whose `init` pre-reserves every line as a `pending` placeholder and only ever `replaceAt`s it into view (never `insertAt`/push), so every reveal still fades out on rewind like an inserted line would. */
  rewindFade?: boolean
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
    // A `group: true` step chains into the next one(s) as a single simultaneous
    // reveal batch (one state update, one timer) instead of each line fading
    // in on its own tick — the batch ends at the first step without `group`.
    const batchIndices: number[] = []
    let cursor = stepIndex
    for (;;) {
      batchIndices.push(cursor)
      const grouped = script.steps[cursor].group
      cursor += 1
      if (!grouped || cursor >= script.steps.length) {break}
    }
    stepIndex = cursor

    const nextPaneLines = state.paneLines.map((lines) => [...lines])
    const renderedKeys: string[] = []
    for (const index of batchIndices) {
      const thisStep = script.steps[index]
      const rendered: ReelRenderedLine = {
        key: `step-${index}`,
        code: thisStep.code,
        html: thisStep.html,
        cls: thisStep.cls,
        closeupShift: thisStep.closeupShift,
        closeupRevealed: thisStep.closeupRevealed,
        typing: Boolean(thisStep.typed),
        flash: !thisStep.typed && !thisStep.fade && !thisStep.quiet,
        fading: Boolean(thisStep.fade),
        isNew:
          thisStep.rewindFade === true ||
          thisStep.replaceAt == null ||
          nextPaneLines[thisStep.pane]?.[thisStep.replaceAt]?.isNew === true,
        charCount: stepCharCount(thisStep),
      }
      renderedKeys.push(rendered.key)
      const pane = [...nextPaneLines[thisStep.pane]]
      if (thisStep.replaceAt != null) {pane[thisStep.replaceAt] = rendered}
      else if (thisStep.insertAt != null) {pane.splice(thisStep.insertAt, 0, rendered)}
      else {pane.push(rendered)}
      nextPaneLines[thisStep.pane] = pane
    }
    setState({ ...state, paneLines: nextPaneLines, stateLabel: "playing" })

    const lastStep = script.steps[batchIndices[batchIndices.length - 1]]
    const revealMs = lastStep.typed ? Math.max(180, stepCharCount(lastStep) * charMs) : lastStep.fade ? 420 : 90
    const settleDelayMs = lastStep.wait ?? (lastStep.typed ? 140 : lastStep.fade ? 60 : 60)
    timer = setTimeout(() => {
      const keys = new Set(renderedKeys)
      const settledPaneLines = state.paneLines.map((lines) =>
        lines.map((line) => (keys.has(line.key) ? { ...line, typing: false, flash: false, fading: false } : line))
      )
      setState({ ...state, paneLines: settledPaneLines })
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
      closeupShift: step.closeupShift,
      closeupRevealed: step.closeupRevealed,
      typing: false,
      flash: false,
      fading: false,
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
      pending: line.pending,
      closeupShift: line.closeupShift,
      closeupRevealed: line.closeupRevealed,
      typing: false,
      flash: false,
      fading: false,
      isNew: false,
      charCount: 0,
    }))
  )
}

function stepCharCount(step: ReelStep): number {
  if (step.typedChars != null) {return step.typedChars}
  return step.code?.length ?? 1
}
