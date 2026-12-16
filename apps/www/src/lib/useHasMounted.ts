"use client"

import { useSyncExternalStore } from "react"

function subscribe(): () => void {
  return () => undefined
}

/**
 * Whether the component has hydrated on the client — `false` during SSR and
 * the first client render (so they match, avoiding a hydration mismatch),
 * `true` from the next commit on. Uses `useSyncExternalStore`'s
 * client/server snapshot split rather than a `useEffect` + `setState`, so
 * there is no extra render pass once mounted.
 *
 * @returns `true` once hydrated on the client, `false` before.
 */
export function useHasMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}
