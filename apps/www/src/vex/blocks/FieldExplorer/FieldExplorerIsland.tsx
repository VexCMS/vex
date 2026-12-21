"use client"

import { lazy, Suspense } from "react"

import { useInView } from "~/lib/useInView"

import { StaticFieldExplorerStage, type StaticFieldExplorerStageProps } from "./StaticFieldExplorerStage"

const FieldExplorerStage = lazy(() =>
  import("./FieldExplorerStage").then((module) => ({ default: module.FieldExplorerStage }))
)

/**
 * Hands off from the server-rendered {@link StaticFieldExplorerStage} to the
 * real, interactive `FieldExplorerStage` once the stage scrolls near the
 * viewport — never during hydration. An earlier version swapped
 * unconditionally on mount (`useHasMounted`), which downloaded and ran the
 * heavy form-leaf chunk (`ArrayField`, `BlocksField` → `ui/dnd`, the
 * richtext/JSON editors, `DndProvider`) immediately after every visit's
 * hydration even though the stage sits far enough down `/features`' PROC 01
 * copy to miss a typical mobile viewport's first paint — a measured
 * contributor to that page's total blocking time. `useInView` starts
 * `false` on the server and the first client render alike, so there is
 * still no hydration mismatch; its `ref` watches the static stage's own
 * root node (no extra wrapper `<div>`), and the SAME static stage keeps
 * rendering as the `Suspense` fallback while the real chunk downloads once
 * in view, so the swap never changes the stage's outer size.
 */
export function FieldExplorerIsland(props: StaticFieldExplorerStageProps) {
  const { inView, ref } = useInView<HTMLDivElement>()

  if (!inView) {
    return <StaticFieldExplorerStage {...props} ref={ref} />
  }

  return (
    <Suspense fallback={<StaticFieldExplorerStage {...props} />}>
      <FieldExplorerStage {...props} />
    </Suspense>
  )
}
