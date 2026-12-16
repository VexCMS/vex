import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { DemoPipeline } from "./DemoPipeline"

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
  statusDone: "Every field is saved. Rewinding…",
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

  it("under reduced motion renders the settled final state", async () => {
    stubMatchMedia(true)
    vi.useFakeTimers()
    render(<DemoPipeline block={BLOCK} />)
    await act(async () => undefined)
    // Not `vi.getTimerCount()).toBe(0)`: @tanstack/react-form schedules its
    // own internal state-throttle timer on every form instance regardless
    // of reduced motion — demoPlayback.test.ts is the real "no timer" check
    // for the demo's own scheduling.
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument()
  })

  it("starts playing immediately on mount — no visible 'Try the form'/hand-off control", async () => {
    stubMatchMedia(false)
    render(<DemoPipeline block={BLOCK} />)
    await act(async () => undefined)
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()
    expect(screen.queryByText(/try the form/i)).not.toBeInTheDocument()
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
  })

  it("Pause stops the loop and shows Play; Play resumes it", async () => {
    stubMatchMedia(false)
    const user = userEvent.setup()
    render(<DemoPipeline block={BLOCK} />)
    const pauseButton = await screen.findByRole("button", { name: "Pause" })
    await user.click(pauseButton)
    const playButton = await screen.findByRole("button", { name: "Play" })
    await user.click(playButton)
    expect(await screen.findByRole("button", { name: "Pause" })).toBeInTheDocument()
  })

  it("the Admin pane is built from real read-only form leaves, inert, growing field by field", async () => {
    stubMatchMedia(true)
    render(<DemoPipeline block={BLOCK} />)
    const title = await screen.findByLabelText("Title", { exact: false })
    expect(title).toHaveValue("Shipping the alpha")
    expect(title).toBeDisabled()
    expect(title.closest("[inert]")).not.toBeNull()
    expect(screen.getByLabelText("Reading minutes")).toHaveValue(6)
  })

  it("never issues a network request", async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)
    stubMatchMedia(true)
    render(<DemoPipeline block={BLOCK} />)
    await act(async () => undefined)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
