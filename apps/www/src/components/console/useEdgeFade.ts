"use client"

import type { RefObject } from "react"

import { useEffect, useState } from "react"

export interface EdgeFade {
  left: boolean
  right: boolean
}

const NONE: EdgeFade = { left: false, right: false }

/**
 * Tracks whether a horizontally-scrollable track (`HomeRail`'s and
 * `ProcIndexRail`'s hidden-scrollbar ticker) has more content past its
 * left/right edge, so the caller can mask that edge to a fade instead of a
 * hard mid-text cut — both rails hide their native scrollbar
 * (`scrollbar-width: none`), so an overflowing last cell otherwise looks
 * broken rather than scrollable.
 *
 * Re-measures on scroll and on the track's own resize (a value changing
 * width, or the viewport itself), so it stays correct across breakpoints
 * without a resize listener of its own.
 */
export function useEdgeFade(ref: RefObject<HTMLElement | null>): EdgeFade {
  const [fade, setFade] = useState<EdgeFade>(NONE)

  useEffect(() => {
    const track = ref.current
    if (!track) {return}

    const update = () => {
      setFade({
        left: track.scrollLeft > 1,
        right: track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
      })
    }

    update()
    track.addEventListener("scroll", update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(track)
    return () => {
      track.removeEventListener("scroll", update)
      observer.disconnect()
    }
  }, [ref])

  return fade
}

/** 24px — wide enough to read as a fade, narrow enough not to dim a whole cell. */
const FADE_WIDTH = "24px"

/**
 * The `mask-image` (and its `-webkit-` twin, for Safari) matching a fade
 * state — `undefined` when nothing overflows, so the track renders with no
 * mask at all rather than a no-op gradient.
 */
export function edgeFadeMaskImage(fade: EdgeFade): string | undefined {
  if (fade.left && fade.right) {
    return `linear-gradient(to right, transparent, black ${FADE_WIDTH}, black calc(100% - ${FADE_WIDTH}), transparent)`
  }
  if (fade.right) {
    return `linear-gradient(to right, black calc(100% - ${FADE_WIDTH}), transparent)`
  }
  if (fade.left) {
    return `linear-gradient(to left, black calc(100% - ${FADE_WIDTH}), transparent)`
  }
  return undefined
}
