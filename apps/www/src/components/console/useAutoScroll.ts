"use client"

import type { RefObject } from "react"

import { useEffect, useLayoutEffect, useRef } from "react"

import { useReducedMotion } from "./useReducedMotion"

/**
 * Auto-scrolls a fixed-height, `overflow-auto` pane to keep its "current"
 * line in view — the pane's own bottom by default, or wherever `toward`
 * points. Scrolls ease (`scrollTo({ behavior: "smooth" })`) unless
 * `useReducedMotion` forces them instant; `resetKey` changing smooth-
 * scrolls back to the top (skipped on first render).
 *
 * Stops the moment the user scrolls the pane themselves (wheel/touch, or
 * the pane settling somewhere other than where this hook sent it, which
 * also catches a scrollbar drag) and only resumes once `resetKey` changes.
 *
 * @param scrollRef - The scrollable element's ref (its own `overflow-auto` box).
 * @param options.dependency - Changes on every new/updated line — triggers a scroll attempt.
 * @param options.resetKey - Changes when the run restarts — clears the user's override and scrolls back to the top.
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
  const lastAppliedRef = useRef<null | number>(null)
  const cancelInFlightRef = useRef<(() => void) | null>(null)
  const isFirstResetRef = useRef(true)

  // Keeps refs current without writing during render; layout-timed so a
  // reset and a scroll attempt in the same commit can't straddle a paint.
  useLayoutEffect(() => {
    towardRef.current = options.toward
    reducedMotionRef.current = reducedMotion
  })

  function animateScrollTo(element: HTMLElement, top: number) {
    cancelInFlightRef.current?.()
    // Clamp to what the browser can actually reach, not just floor at 0 —
    // `toward`'s default routinely asks for more than that (developer
    // report 2026-12-20: panes stuck at the top from their first reveal).
    const achievableMax = Math.max(0, element.scrollHeight - element.clientHeight)
    const clamped = Math.min(Math.max(0, top), achievableMax)
    programmaticRef.current = true
    lastAppliedRef.current = clamped
    const instant = reducedMotionRef.current
    scrollElementTo(element, clamped, instant)

    let settled = false
    // Clears in-flight bookkeeping only, no landing-position check — used
    // when the animation finishes on its own, or when a newer target
    // supersedes it (expected, not a sign the reader took over).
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
      // The one case a real user scroll mid-animation looks like our own:
      // only the landing spot reveals the reader took it over.
    }
    // `scrollend` is the precise finish signal; the timeout is a fallback
    // for browsers without it or a scroll that never actually moves.
    element.addEventListener("scrollend", finish)
    const fallback = setTimeout(finish, instant ? 50 : 700)
    cancelInFlightRef.current = () => {
      // Freeze the animation exactly where it is so the reader's own
      // scroll is never fought.
      scrollElementTo(element, element.scrollTop, true)
      cleanup()
    }
  }

  // Declared before the reset effect below so ordering is consistent
  // when both fire in the same commit.
  useLayoutEffect(() => {
    const element = scrollRef.current
    if (!element || overriddenRef.current) {return}
    const nextScrollTop = towardRef.current ? resolveScrollTop(element, towardRef.current) : element.scrollHeight
    if (nextScrollTop == null) {return}
    animateScrollTo(element, nextScrollTop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.dependency])

  // The run restarted — the user's override no longer applies, and
  // (past the first render) the pane scrolls back to its own top.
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
    // Wheel/touch is the direct signal the reader took over — cancel any
    // in-flight animation and hold the override for the rest of this run.
    const onUserInput = () => {
      overriddenRef.current = true
      cancelInFlightRef.current?.()
    }
    element.addEventListener("wheel", onUserInput, { passive: true })
    element.addEventListener("touchstart", onUserInput, { passive: true })
    // A scrollbar drag fires neither — caught once its `scroll` events
    // land away from wherever this hook last put it.
    const onScroll = () => {
      if (programmaticRef.current) {return}
      // Nothing applied yet this run — no target to be "away from".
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
