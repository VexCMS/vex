"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Tracks scroll direction for the telemetry/procedure-index rail sitting
 * sticky directly under the header: any scroll down past a small jitter
 * threshold tucks it up behind the header, any scroll up (or being back at
 * the page top) brings it back — shared by `HomeRail` and `ProcIndexRail`
 * so both rails animate identically.
 *
 * The threshold (4px) ignores momentum-scroll micro-deltas so the rail
 * never flickers; `scrollY <= 0` always shows it, so a rubber-band bounce
 * at the top never leaves it hidden.
 */
export function useRailAutoHide(): boolean {
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    lastY.current = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const delta = y - lastY.current
      if (y <= 0) {
        setHidden(false)
      } else if (delta > 4) {
        setHidden(true)
      } else if (delta < -4) {
        setHidden(false)
      }
      lastY.current = y
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return hidden
}
