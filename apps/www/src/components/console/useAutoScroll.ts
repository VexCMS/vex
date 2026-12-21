"use client"

import type { RefObject } from "react"

import { useEffect, useLayoutEffect, useRef } from "react"

import { useReducedMotion } from "./useReducedMotion"

/**
 * Auto-scrolls a fixed-height, `overflow-auto` pane to keep its "current"
 * line in view as new content is revealed — the pane's own bottom by
 * default (`scrollTop = scrollHeight`, right for a pane that only ever
 * grows downward: `Reel`'s code panes, `TerminalLog`), or wherever
 * `toward` points (for a pane whose full height is reserved from first
 * paint and whose "current" row isn't the last DOM child — e.g. the
 * hero's CH 01/CH 02, where a field's row stays fixed and only its
 * tone/opacity changes as the lap moves through it top to bottom).
 *
 * Every programmatic scroll eases (`scrollTo({ behavior: "smooth" })`),
 * not an instant jump, and `resetKey` changing also smooth-scrolls the
 * pane back to its own top as part of the loop's own reset — restoring
 * it before the next lap's first line lands there — except on the very
 * first render, where there's nothing to animate away from and no jump
 * belongs on initial page load. `useReducedMotion` forces every scroll
 * here instant instead (developer request 2026-12-20).
 *
 * Both effects that can issue a scroll are declared in dependency-then-
 * reset order deliberately: if a single commit both resets (the loop
 * restarting) *and* has a new `dependency` (e.g. a pane that pre-reserves
 * its whole final height, so both can legitimately change together),
 * effects run in declaration order — the reset's "scroll to top" needs to
 * be the one issued *last* so it's the one that actually wins that commit
 * (`scrollTo` doesn't queue; the latest call always wins). The next
 * commit, content actually starting to reveal a moment later, is a
 * separate commit where the dependency-effect runs alone and carries the
 * pane back down as it streams in — two discrete moments in sequence,
 * never fighting (coordinated fix, developer request 2026-12-20).
 *
 * Stops the moment the user scrolls the pane themselves — wheel/touch is
 * the direct signal (cancels whatever programmatic animation is still in
 * flight immediately, so it never fights the reader's own scroll — a
 * scrollbar drag, which fires neither, is still caught by the `scroll`-
 * delta fallback below), as is the pane settling somewhere other than
 * where this hook sent it (the one way a real scroll mid-animation can
 * look just like our own: the browser hands an in-flight smooth scroll
 * to whichever input—ours or the reader's wheel/touch—moves it last, so
 * only the *landing* position tells them apart) — away from wherever
 * this hook last put it, not a hardcoded "away from the bottom", which
 * would be wrong for a non-bottom `toward`. The override holds for the
 * rest of that run and only resumes once `resetKey` changes (a loop
 * rewinding and starting over). Shared by every reel/demo pane that
 * auto-scrolls, so there's one auto-scroll-with-override convention, not
 * a second one per caller (developer review 2026-12-22).
 *
 * `scrollTop`/`scrollTo` never show up in the Layout Instability API
 * (confirmed empirically: scrolling moves an element's position relative
 * to the viewport, which Chrome excludes from layout-shift scoring), so
 * none of this — eased or instant — costs any measured CLS.
 *
 * @param scrollRef - The scrollable element's ref (its own `overflow-auto` box).
 * @param options.dependency - Changes on every new/updated line — triggers a scroll attempt.
 * @param options.resetKey - Changes when the run restarts (e.g. the loop's `rewinding` flag) — clears the user's override so the next run auto-follows again, and (past the first render) scrolls back to the top.
 * @param options.toward - Resolves this cycle's scroll target; defaults to the pane's own bottom (`scrollHeight`).
 */
export function useAutoScrollToBottom<T extends HTMLElement>(
  scrollRef: RefObject<null | T>,
  options: { dependency: unknown; resetKey?: unknown; toward?: () => Element | null | number | undefined }
): void {
  const reducedMotion = useReducedMotion()
  const overriddenRef = useRef(false)
  const programmaticRef = useRef(false)
  const towardRef = useRef(options.toward)
  const reducedMotionRef = useRef(reducedMotion)
  /** The exact `scrollTop` this hook last set out to reach, so "did the user move away" means away from *that*, not a hardcoded bottom. `null` until the first scroll attempt actually runs. */
  const lastAppliedRef = useRef<null | number>(null)
  /** Cancels (freezes in place) whatever programmatic scroll is currently animating, if any — set only while one's in flight. */
  const cancelInFlightRef = useRef<(() => void) | null>(null)
  /** The reset effect's own first render is "nothing to reset yet", not a lap boundary — it only clears the override then, no scroll-to-top call. */
  const isFirstResetRef = useRef(true)

  // Keeps `towardRef`/`reducedMotionRef` current without writing a ref
  // during render (an inline `towardRef.current = options.toward` in the
  // function body trips `Cannot access refs during render`) — runs after
  // every commit, before the two layout effects below (same-order
  // guarantee: React runs layout effects in declaration order, before
  // paint), so both always read this render's `toward`/`reducedMotion`
  // before the scroll-issuing effects fire. Layout-timed (not
  // `useEffect`) so a reset and a scroll attempt landing in the same
  // commit can't straddle a paint between them.
  useLayoutEffect(() => {
    towardRef.current = options.toward
    reducedMotionRef.current = reducedMotion
  })

  function animateScrollTo(element: HTMLElement, top: number) {
    cancelInFlightRef.current?.()
    // Clamped to what the browser can actually reach (`scrollHeight -
    // clientHeight`), not just floored at 0 — `toward`'s default
    // (`scrollHeight` itself) and the hero's own lookahead both routinely
    // ask for more than that, relying on the browser's own silent
    // clamping to land at the real max. Comparing a *settled* position
    // against that unclamped ask (rather than the real max) read as the
    // reader having scrolled away on literally the first attempt, every
    // time nothing had overflowed far enough yet to reach it — silently
    // disabling auto-scroll for the rest of the run before a single real
    // user scroll ever happened (developer report 2026-12-20: CH 04's
    // terminal, CH 06's reel both stuck at the top from their very first
    // reveal).
    const achievableMax = Math.max(0, element.scrollHeight - element.clientHeight)
    const clamped = Math.min(Math.max(0, top), achievableMax)
    programmaticRef.current = true
    lastAppliedRef.current = clamped
    const instant = reducedMotionRef.current
    scrollElementTo(element, clamped, instant)

    let settled = false
    // Clears the in-flight bookkeeping only — no landing-position check.
    // Used both when the animation finishes on its own (wrapped by
    // `finish` below, which adds that check) and when a *newer*
    // programmatic target supersedes this one before it got there: being
    // frozen mid-flight, short of its own target, is expected and not a
    // sign the reader took over (`onUserInput` already marks the
    // override itself before calling this) — checking the landing spot
    // here mistook "we moved on to a newer target" for "the reader
    // scrolled away", permanently disabling auto-scroll the first time
    // two updates landed closer together than one scroll's own settle
    // time (developer report 2026-12-20, diagnosed live on the Local API
    // reel's CH 06/CH 07).
    const cleanup = () => {
      if (settled) {return}
      settled = true
      programmaticRef.current = false
      cancelInFlightRef.current = null
      element.removeEventListener("scrollend", finish)
      clearTimeout(fallback)
    }
    const finish = () => {
      if (settled) {return}
      cleanup()
      // The one case a real user scroll mid-animation looks exactly like
      // our own: the browser can hand an in-flight smooth scroll to
      // whichever input moves it last. Only the actual landing spot
      // reveals that happened — if it isn't where we sent it (within the
      // same achievable-max clamping its own target got), the reader
      // took it over, not us.
      if (Math.abs(element.scrollTop - clamped) > 2) {overriddenRef.current = true}
    }
    // `scrollend` (supported in current Chromium/WebKit) is the precise
    // "the animation actually finished" signal; the timeout is a fallback
    // for browsers without it, or a scroll that never actually moves (already
    // there) and so never fires it — generous headroom over how long a
    // smooth scroll across this pane's own height ever takes.
    element.addEventListener("scrollend", finish)
    const fallback = setTimeout(finish, instant ? 50 : 700)
    cancelInFlightRef.current = () => {
      // Freezes the animation exactly where it is right now — an instant
      // re-scroll to the current position cancels the in-flight smooth
      // one without jumping anywhere new, so the reader's own scroll
      // (about to happen or already happening) is never fought. Plain
      // `cleanup`, not `finish` — see `cleanup`'s own doc comment above.
      scrollElementTo(element, element.scrollTop, true)
      cleanup()
    }
  }

  // Declared *before* the reset effect below — see the function doc
  // comment on why the order matters when both fire in the same commit.
  useLayoutEffect(() => {
    const element = scrollRef.current
    if (!element || overriddenRef.current) {return}
    const nextScrollTop = towardRef.current ? resolveScrollTop(element, towardRef.current) : element.scrollHeight
    if (nextScrollTop == null) {return}
    animateScrollTo(element, nextScrollTop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.dependency])

  // The run restarted (e.g. the loop rewound) — the user's override no
  // longer applies to the new pass, and (past the first render) the pane
  // itself scrolls back to its own top as part of that reset.
  useLayoutEffect(() => {
    overriddenRef.current = false
    const element = scrollRef.current
    if (element && !isFirstResetRef.current) {animateScrollTo(element, 0)}
    isFirstResetRef.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.resetKey])

  useEffect(() => {
    const element = scrollRef.current
    if (!element) {return}
    // Wheel/touch is the direct, immediate signal that the reader just
    // took over — cancels any in-flight programmatic animation right
    // away (so it stops fighting them) and the override holds for the
    // rest of this run.
    const onUserInput = () => {
      overriddenRef.current = true
      cancelInFlightRef.current?.()
    }
    element.addEventListener("wheel", onUserInput, { passive: true })
    element.addEventListener("touchstart", onUserInput, { passive: true })
    // A scrollbar drag fires neither — caught here instead, once its own
    // `scroll` events land away from wherever this hook last put it.
    const onScroll = () => {
      if (programmaticRef.current) {return}
      // Nothing applied yet this run — there's no target to be "away
      // from", so let the first auto-scroll attempt happen normally.
      if (lastAppliedRef.current == null) {return}
      if (Math.abs(element.scrollTop - lastAppliedRef.current) > 2) {overriddenRef.current = true}
    }
    element.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      element.removeEventListener("wheel", onUserInput)
      element.removeEventListener("touchstart", onUserInput)
      element.removeEventListener("scroll", onScroll)
    }
  }, [scrollRef])
}

/**
 * Resolves `toward`'s result into a `scrollTop` value: a number is used
 * as-is, an `Element` is resolved to the offset that brings its *bottom*
 * edge flush with the container's bottom edge (the row currently filling/
 * active, wherever it sits in the pane — not necessarily the last DOM
 * child), `null`/`undefined` skips the scroll this cycle.
 */
function resolveScrollTop(container: HTMLElement, toward: () => Element | null | number | undefined): null | number {
  const target = toward()
  if (target == null) {return null}
  if (typeof target === "number") {return target}
  const targetRect = target.getBoundingClientRect()
  const containerRect = container.getBoundingClientRect()
  return container.scrollTop + (targetRect.bottom - containerRect.bottom)
}

/** `Element.scrollTo` itself (test environments, jsdom included, don't implement it) — falls back to a direct `scrollTop` write, instant either way. */
function scrollElementTo(element: HTMLElement, top: number, instant: boolean) {
  if (typeof element.scrollTo !== "function") {
    element.scrollTop = top
    return
  }
  element.scrollTo({ behavior: instant ? "instant" : "smooth", top })
}
