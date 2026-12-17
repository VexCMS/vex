"use client"

import type { CSSProperties } from "react"

import { useEffect, useRef, useState } from "react"

import { cn } from "~/lib/utils"

import { useReducedMotion } from "./useReducedMotion"

interface RailMarquee {
  durationS: number
  overflowPx: number
}

/**
 * One telemetry rail value — a fixed-`ch`-width slot, so a changing value
 * never shifts its neighbours, flashing once on change and, when the value
 * outgrows its slot, scrolling back and forth (a marquee, full text in
 * `title`) instead of clipping — `design/reference/mission-control.css`
 * `.rail .rv`. Both effects are off under reduced motion.
 *
 * Never flashes on its own first mount — only on a value change after that,
 * matching the reference's `if (inner.textContent === txt) return` guard.
 */
export function RailSlot(props: { className?: string; value: string; widthCh: number; }) {
  const reducedMotion = useReducedMotion()
  const innerRef = useRef<HTMLSpanElement>(null)
  const [previousValue, setPreviousValue] = useState(props.value)
  const [flashKey, setFlashKey] = useState(0)
  const [marquee, setMarquee] = useState<null | RailMarquee>(null)

  // Adjusting state from a prop change during render (not in an effect) —
  // React's own recommended pattern for "retrigger on change" — so the
  // flash never fires on first mount, only once `value` actually changes.
  if (props.value !== previousValue) {
    setPreviousValue(props.value)
    if (!reducedMotion) {setFlashKey((key) => key + 1)}
  }

  useEffect(() => {
    const inner = innerRef.current
    const box = inner?.parentElement
    if (!inner || !box) {
      setMarquee(null)
      return
    }
    const overflowPx = inner.scrollWidth - box.clientWidth
    setMarquee(overflowPx > 1 && !reducedMotion ? { overflowPx, durationS: Math.max(4, overflowPx / 12) } : null)
  }, [props.value, reducedMotion])

  return (
    <span
      className={cn(
        "inline-block overflow-hidden rounded-[2px] align-bottom type-readout",
        flashKey > 0 && "console-rail-tick",
        props.className
      )}
      key={flashKey}
      style={{ width: `${props.widthCh}ch` }}
      title={props.value}
    >
      <span
        className={cn("inline-block whitespace-nowrap", marquee && "console-rail-marquee")}
        ref={innerRef}
        style={
          marquee
            ? ({ "--console-ov": `${marquee.overflowPx}px`, "--console-mqt": `${marquee.durationS}s` } as CSSProperties)
            : undefined
        }
      >
        {props.value}
      </span>
    </span>
  )
}
