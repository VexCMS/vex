"use client"

import { useCallback, useRef, useState } from "react"

/** {@link useInView}'s return value. */
export interface UseInViewResult<T extends Element> {
  /** Whether the watched element has intersected (or `rootMargin`'s zone)
   *  at least once. One-shot: never flips back to `false`. */
  inView: boolean
  /** Callback ref — attach to the element to watch. */
  ref: (node: null | T) => void
}

/**
 * One-shot "has this element come near the viewport yet" gate, for
 * deferring a heavy `React.lazy` import until the block that needs it is
 * actually worth paying for — `LiveDemoIsland`/`FieldExplorerIsland`'s own
 * swap signal, replacing an unconditional "import on mount" that ran the
 * heavy chunk's parse/hydrate cost during every page's load regardless of
 * whether the block was ever visible (measured contributor to `/features`'
 * total blocking time).
 *
 * `inView` starts `false` on the server and the first client render alike
 * (no `IntersectionObserver` access before mount), so there is nothing to
 * visibly re-settle into — same hydration-safety property `useHasMounted`
 * had, now gated on real proximity instead of "any commit at all". Once
 * `true`, it stays `true`: the caller already paid for the chunk, and
 * unmounting it again if the element scrolls back out would just pay twice.
 *
 * Environments with no `IntersectionObserver` (older browsers, most test
 * environments) never flip to `true` — the caller's static fallback keeps
 * rendering forever there, which is the same degrade `useHasMounted`-based
 * callers already accepted.
 *
 * @param options.rootMargin - Passed straight to `IntersectionObserver` —
 *   positive values start loading a little before the element is actually
 *   visible, so there is no pop-in once it scrolls the rest of the way in.
 *   Defaults to `"200px"`.
 * @returns `ref` to attach to the watched element, and `inView`.
 */
export function useInView<T extends Element>(options?: { rootMargin?: string }): UseInViewResult<T> {
  const [inView, setInView] = useState(false)
  const observerRef = useRef<IntersectionObserver | null>(null)
  const rootMargin = options?.rootMargin ?? "200px"

  const ref = useCallback(
    (node: null | T) => {
      observerRef.current?.disconnect()
      observerRef.current = null
      if (!node || inView || typeof IntersectionObserver === "undefined") {
        return
      }

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) {
            return
          }
          setInView(true)
          observer.disconnect()
        },
        { rootMargin }
      )
      observer.observe(node)
      observerRef.current = observer
    },
    [inView, rootMargin]
  )

  return { inView, ref }
}
