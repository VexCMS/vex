"use client"

import { lazy, Suspense } from "react"

import { useHasMounted } from "~/lib/useHasMounted"

import { StaticLiveDemoTable } from "./StaticLiveDemoTable"

const LiveDemoTable = lazy(() => import("./LiveDemoTable").then((module) => ({ default: module.LiveDemoTable })))

/**
 * Hands off from the server-rendered {@link StaticLiveDemoTable} to the
 * real, interactive `LiveDemoTable` after hydration — never during it. The
 * first client render stays on the static table (matching what the server
 * sent, so there is no hydration mismatch); `useHasMounted` then flips to
 * the lazy import on the next commit, which keeps rendering the SAME static
 * table as its `Suspense` fallback while the real admin chunk downloads, so
 * the swap never changes the table's outer size.
 */
export function LiveDemoIsland(props: { channel?: string }) {
  const mounted = useHasMounted()

  if (!mounted) {
    return <StaticLiveDemoTable channel={props.channel} />
  }

  return (
    <Suspense fallback={<StaticLiveDemoTable channel={props.channel} />}>
      <LiveDemoTable channel={props.channel} />
    </Suspense>
  )
}
