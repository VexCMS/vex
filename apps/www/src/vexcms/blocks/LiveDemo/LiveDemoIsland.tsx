"use client"

import { lazy, Suspense } from "react"

import { useInView } from "~/lib/useInView"

import { StaticLiveDemoTable } from "./StaticLiveDemoTable"

const LiveDemoTable = lazy(() => import("./LiveDemoTable").then((module) => ({ default: module.LiveDemoTable })))

/**
 * Hands off from the server-rendered {@link StaticLiveDemoTable} to the
 * real, interactive `LiveDemoTable` once the block scrolls near the
 * viewport — never during hydration, and (below the fold, as it is on
 * `/features`) never during the page's own load/interactive window either.
 * An earlier version swapped unconditionally on mount (`useHasMounted`),
 * which downloaded and ran the real admin table's whole chunk — tanstack
 * table, the resize/pin/column-menu machinery — immediately after every
 * visit's hydration regardless of scroll position, a measured contributor
 * to `/features`' total blocking time. `useInView` starts `false` on the
 * server and the first client render alike, so there is still no hydration
 * mismatch; its `ref` watches the static table's own root node (no extra
 * wrapper `<div>`), and the SAME static table keeps rendering as the
 * `Suspense` fallback while the real admin chunk downloads once in view, so
 * the swap never changes the table's outer size.
 */
export function LiveDemoIsland(props: { channel?: string }) {
  const { inView, ref } = useInView<HTMLDivElement>()

  if (!inView) {
    return <StaticLiveDemoTable channel={props.channel} ref={ref} />
  }

  return (
    <Suspense fallback={<StaticLiveDemoTable channel={props.channel} />}>
      <LiveDemoTable channel={props.channel} />
    </Suspense>
  )
}
