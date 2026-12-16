export const DEMO_EVENT = "vx-demo"

const noop = (): void => undefined

export type DemoEventDetail = { state: "typing" | "rest" }

/** Dispatches a `vx-demo` event on `window` — a no-op outside the browser. */
export function emitDemoEvent(props: { state: DemoEventDetail["state"] }): void {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent<DemoEventDetail>(DEMO_EVENT, { detail: { state: props.state } }))
}

/**
 * Subscribes to `vx-demo` events — any demo starting/stopping its own
 * playback (`DemoPipeline` today; `FieldExplorer`/`LiveDemoTable` and
 * `HeroShader`'s pause controller are the other consumers).
 *
 * @returns Unsubscribe function. A no-op outside the browser.
 */
export function onDemoEvent(props: { listener: (detail: DemoEventDetail) => void }): () => void {
  if (typeof window === "undefined") return noop
  const handler = (event: Event) => {
    props.listener((event as CustomEvent<DemoEventDetail>).detail)
  }
  window.addEventListener(DEMO_EVENT, handler)
  return () => window.removeEventListener(DEMO_EVENT, handler)
}
