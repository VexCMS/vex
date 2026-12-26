import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { DemoPipeline } from "./DemoPipeline"
import { DEMO_FIELD_ORDER, DEMO_PLAYBACK_TIMING } from "./demoPlayback"
import { demoFieldTypingDurationMs } from "./pipelineData"

/** The wall-clock length of one full loop lap, up to (not including) the hold. */
function lapDurationMs(): number {
  let total = DEMO_PLAYBACK_TIMING.playStartDelayMs
  for (const [index, key] of DEMO_FIELD_ORDER.entries()) {
    if (index > 0) {total += DEMO_PLAYBACK_TIMING.stepGapMs}
    total += demoFieldTypingDurationMs(key) + DEMO_PLAYBACK_TIMING.saveFlashMs
  }
  // The last field's `regenerate()` schedules one more `step()` after
  // `stepGapMs` — that's the call that finds no next field and holds.
  return total + DEMO_PLAYBACK_TIMING.stepGapMs
}

const BLOCK = {
  adminPreview: "Live preview",
  adminSample: {
    cover: "true",
    featured: "true",
    minutes: "6",
    slug: "shipping-the-alpha",
    tags: "release, convex",
    title: "Shipping the alpha",
  },
  adminTitle: "Post",
  statusDone: "Every field is saved.",
  statusIdle: "regenerated in 38 ms · 6 fields",
}

class FakeIntersectionObserver implements IntersectionObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  readonly root = null
  readonly rootMargin = ""
  readonly thresholds: number[] = []
  unobserve = vi.fn()
  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
}

function stubMatchMedia(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => undefined,
    matches: reduced && query.includes("prefers-reduced-motion"),
    media: query,
    removeEventListener: () => undefined,
  }))
}

describe("DemoPipeline", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  // `DemoPipeline` mounts three `useAutoScrollToBottom` instances plus the
  // admin pane's full `@tanstack/react-form` tree; alone that settles in
  // well under 250ms, but under `pnpm test`'s parallel turbo run (2733
  // concurrently-running `@vexcms/react` tests) it passed 5000ms — the
  // same full-suite contention the `convex` project's 15s timeout and
  // `highlightClient.test.ts`'s 15s timeout cover.
  it(
    "under reduced motion renders the settled final state",
    { timeout: 20_000 },
    async () => {
      stubMatchMedia(true)
      vi.useFakeTimers()
      render(<DemoPipeline block={BLOCK} />)
      await act(async () => undefined)
      // Not `vi.getTimerCount()).toBe(0)`: @tanstack/react-form schedules its
      // own internal state-throttle timer on every form instance regardless
      // of reduced motion — demoPlayback.test.ts is the real "no timer" check
      // for the demo's own scheduling.
      expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument()
    }
  )

  it("starts playing immediately on mount — no visible 'Try the form'/hand-off control", async () => {
    stubMatchMedia(false)
    render(<DemoPipeline block={BLOCK} />)
    await act(async () => undefined)
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()
    expect(screen.queryByText(/try the form/i)).not.toBeInTheDocument()
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
  })

  // Same full-suite contention as above — `userEvent`'s own real timers
  // can likewise land past 5000ms under the parallel run.
  it(
    "Pause stops the loop and shows Play; Play resumes it",
    { timeout: 20_000 },
    async () => {
      stubMatchMedia(false)
      const user = userEvent.setup()
      render(<DemoPipeline block={BLOCK} />)
      const pauseButton = await screen.findByRole("button", { name: "Pause" })
      await user.click(pauseButton)
      const playButton = await screen.findByRole("button", { name: "Play" })
      await user.click(playButton)
      expect(await screen.findByRole("button", { name: "Pause" })).toBeInTheDocument()
    }
  )

  it("the Admin pane is built from real read-only form leaves, inert, growing field by field", async () => {
    stubMatchMedia(true)
    render(<DemoPipeline block={BLOCK} />)
    const title = await screen.findByLabelText("Title", { exact: false })
    expect(title).toHaveValue("Shipping the alpha")
    expect(title).toBeDisabled()
    expect(title.closest("[inert]")).not.toBeNull()
    expect(screen.getByLabelText("Reading minutes")).toHaveValue(6)
  })

  // Same full-suite contention as above.
  it(
    "the admin form is live (not readOnly/inert) once the loop holds, and Play resumes it",
    { timeout: 20_000 },
    async () => {
      stubMatchMedia(false)
      vi.useFakeTimers()
      render(<DemoPipeline block={BLOCK} />)
      await act(async () => undefined)
      await act(async () => {
        vi.advanceTimersByTime(lapDurationMs())
      })
      expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()

      await act(async () => fireEvent.click(screen.getByRole("button", { name: "Pause" })))
      expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument()
      const title = screen.getByLabelText("Title", { exact: false })
      expect(title).not.toBeDisabled()
      expect(title.closest("[inert]")).toBeNull()

      await act(async () => fireEvent.click(screen.getByRole("button", { name: "Play" })))
      expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()
    }
  )

  // Same full-suite contention as above.
  it(
    "focusing the live form while the loop holds pauses it",
    { timeout: 20_000 },
    async () => {
      stubMatchMedia(false)
      vi.useFakeTimers()
      render(<DemoPipeline block={BLOCK} />)
      await act(async () => undefined)
      await act(async () => {
        vi.advanceTimersByTime(lapDurationMs())
      })
      expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()

      await act(async () => fireEvent.focus(screen.getByLabelText("Title", { exact: false })))
      expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument()
    }
  )

  it("never issues a network request", async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)
    stubMatchMedia(true)
    render(<DemoPipeline block={BLOCK} />)
    await act(async () => undefined)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
