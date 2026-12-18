export const DEMO_EVENT = "vx-demo"

const noop = (): void => undefined

export type DemoEventDetail = { state: "rest" | "typing" }

/** Dispatches a `vx-demo` event on `window` — a no-op outside the browser. */
export function emitDemoEvent(props: { state: DemoEventDetail["state"] }): void {
  if (typeof window === "undefined") {return}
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
  if (typeof window === "undefined") {return noop}
  const handler = (event: Event) => {
    props.listener((event as CustomEvent<DemoEventDetail>).detail)
  }
  window.addEventListener(DEMO_EVENT, handler)
  return () => window.removeEventListener(DEMO_EVENT, handler)
}

export const RAIL_EVENT = "vx-rail"

/**
 * The hero demo's telemetry, for `HomeRail` (`~/components/console/HomeRail`)
 * — mirrors `design/reference/redesign.js`'s `Rail()` event union one for
 * one. The hero's own playback engine (`HomeHero`) emits these at the same
 * points `Rail()` does: `play` on loop restart, `typing` while a field
 * types, `save` on each save (with the file the rail shows as "last save"),
 * `regen` once `vex dev` regenerates (with the schema ms), `pause`/`end`
 * when the loop stops/finishes.
 */
export type RailEventDetail =
  | { file: string; type: "save"; }
  | { ms: number; type: "regen"; }
  | { type: "end" }
  | { type: "pause" }
  | { type: "play" }
  | { type: "typing" }

/** Dispatches a `vx-rail` event on `window` — a no-op outside the browser. */
export function emitRailEvent(detail: RailEventDetail): void {
  if (typeof window === "undefined") {return}
  window.dispatchEvent(new CustomEvent<RailEventDetail>(RAIL_EVENT, { detail }))
}

/**
 * Subscribes to `vx-rail` events.
 *
 * @returns Unsubscribe function. A no-op outside the browser.
 */
export function onRailEvent(listener: (detail: RailEventDetail) => void): () => void {
  if (typeof window === "undefined") {return noop}
  const handler = (event: Event) => {
    listener((event as CustomEvent<RailEventDetail>).detail)
  }
  window.addEventListener(RAIL_EVENT, handler)
  return () => window.removeEventListener(RAIL_EVENT, handler)
}
