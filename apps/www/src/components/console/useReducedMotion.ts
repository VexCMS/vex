"use client"

import { useEffect, useState } from "react"

/**
 * `prefers-reduced-motion: reduce`, live-updated. Every console part that
 * animates (`Reel`/`useReel`, `RailSlot`'s flash/marquee) reads this instead
 * of hand-rolling its own `matchMedia` listener, so "reduced motion settles
 * to the finished state" behaves identically everywhere.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const listener = () => setReduced(query.matches)
    listener()
    query.addEventListener("change", listener)
    return () => query.removeEventListener("change", listener)
  }, [])

  return reduced
}
