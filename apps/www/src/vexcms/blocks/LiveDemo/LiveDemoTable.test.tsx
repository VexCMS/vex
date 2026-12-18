import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { ConvexProvider } from "convex/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { VexAuthProvider, VexConfigProvider } from "@vexcms/react"
import { defineConfig } from "@vexcms/core"

import { LiveDemoTable } from "./LiveDemoTable"
import { liveDemoSampleCollection, LIVE_DEMO_SAMPLE_ROWS } from "./sampleRows"

const testConfig = defineConfig({ collections: [liveDemoSampleCollection] })

/**
 * Mounts `LiveDemoTable` behind the real providers its own `ListViewLayout`/
 * `ListViewToolbar` need outside a real admin route — `ListViewModifiedControls`
 * calls `useSavedListViews()`/`useSaveView()` unconditionally regardless of
 * `tabsSlot`. A mocked `convex/react`/`@tanstack/react-query`/
 * `@convex-dev/react-query` (the package's own `ListViewLayout.test.tsx`
 * pattern) never takes effect here: `@vexcms/react`'s deep imports of those
 * specifiers resolve to a DIFFERENT module instance than the one this test
 * file's own `vi.mock` intercepts (confirmed live — the mocked `useConvex`/
 * `convexQuery` run fine when called directly from this file, but the real,
 * unmocked implementation is what `ListViewModifiedControls` still gets).
 * Real providers sidestep the whole problem: a real `ConvexProvider` (no
 * network calls happen — nothing here ever calls a query/mutation function)
 * and a real `QueryClient` with a `defaultOptions.queries.queryFn` that
 * resolves every query to an empty array (the "no saved views" case,
 * harmless since `tabsSlot` already replaces `SavedListViewTabs`).
 */
function renderTable() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { queryFn: () => [] } } })
  return render(
    <ConvexProvider client={{ url: "https://example.convex.cloud" } as never}>
      <QueryClientProvider client={queryClient}>
        <NuqsTestingAdapter>
          <VexConfigProvider config={testConfig}>
            <VexAuthProvider value={{ user: { _id: "u1", roles: "admin" } } as never}>
              <LiveDemoTable />
            </VexAuthProvider>
          </VexConfigProvider>
        </NuqsTestingAdapter>
      </QueryClientProvider>
    </ConvexProvider>,
  )
}

let intersectionCallback: ((entries: Pick<IntersectionObserverEntry, "isIntersecting">[]) => void) | undefined

class FakeIntersectionObserver {
  disconnect = vi.fn()
  observe = vi.fn()
  unobserve = vi.fn()

  constructor(callback: (entries: Pick<IntersectionObserverEntry, "isIntersecting">[]) => void) {
    intersectionCallback = callback
  }
}

function setReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
  setReducedMotion(false)
  Object.defineProperty(document, "hidden", { configurable: true, get: () => false })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  intersectionCallback = undefined
})

describe("LiveDemoTable", () => {
  it("renders all 7 sample rows with the 'Showing 7 of 7' footer", async () => {
    renderTable()
    await act(async () => undefined)

    for (const row of LIVE_DEMO_SAMPLE_ROWS) {
      expect(screen.getByText(row.title)).toBeInTheDocument()
    }
    expect(screen.getByText((_, node) => node?.textContent === "Showing 7 of 7")).toBeInTheDocument()
  })

  it("ticks an Updated At cell forward every 2.6s once visible", async () => {
    renderTable()
    await act(async () => undefined)

    act(() => {
      intersectionCallback?.([{ isIntersecting: true }])
    })

    const before = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)

    await act(async () => {
      vi.advanceTimersByTime(2600)
      await Promise.resolve()
    })

    const after = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)
    expect(after).not.toEqual(before)
  })

  it("never ticks under prefers-reduced-motion", async () => {
    setReducedMotion(true)
    renderTable()
    await act(async () => undefined)

    act(() => {
      intersectionCallback?.([{ isIntersecting: true }])
    })

    const before = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)

    await act(async () => {
      vi.advanceTimersByTime(10_000)
      await Promise.resolve()
    })

    const after = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)
    expect(after).toEqual(before)
  })

  it("stops ticking while the tab is hidden", async () => {
    renderTable()
    await act(async () => undefined)

    act(() => {
      intersectionCallback?.([{ isIntersecting: true }])
    })

    Object.defineProperty(document, "hidden", { configurable: true, get: () => true })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })

    const before = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)

    await act(async () => {
      vi.advanceTimersByTime(10_000)
      await Promise.resolve()
    })

    const after = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)
    expect(after).toEqual(before)
  })

  it("stops ticking while off-screen (IntersectionObserver reports not intersecting)", async () => {
    renderTable()
    await act(async () => undefined)

    act(() => {
      intersectionCallback?.([{ isIntersecting: false }])
    })

    const before = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)

    await act(async () => {
      vi.advanceTimersByTime(10_000)
      await Promise.resolve()
    })

    const after = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)
    expect(after).toEqual(before)
  })

  it("stops ticking once the visible Pause button is pressed", async () => {
    renderTable()
    await act(async () => undefined)

    act(() => {
      intersectionCallback?.([{ isIntersecting: true }])
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pause" }))
    })
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument()

    const before = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)
    await act(async () => {
      vi.advanceTimersByTime(10_000)
      await Promise.resolve()
    })
    const after = screen.getAllByText(/\d{4} \d{1,2}:\d{2} (AM|PM)/).map((node) => node.textContent)
    expect(after).toEqual(before)
  })
})
