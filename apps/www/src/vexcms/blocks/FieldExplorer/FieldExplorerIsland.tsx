"use client"

import { lazy, Suspense } from "react"

import { useHasMounted } from "~/lib/useHasMounted"

import { StaticFieldExplorerStage, type StaticFieldExplorerStageProps } from "./StaticFieldExplorerStage"

const FieldExplorerStage = lazy(() =>
  import("./FieldExplorerStage").then((module) => ({ default: module.FieldExplorerStage }))
)

/**
 * Hands off from the server-rendered {@link StaticFieldExplorerStage} to the
 * real, interactive `FieldExplorerStage` after hydration — never during it.
 * The first client render stays on the static stage (matching what the
 * server sent, so there is no hydration mismatch); `useHasMounted` then
 * flips to the lazy import on the next commit, which keeps rendering the
 * SAME static stage as its `Suspense` fallback while the heavy form-leaf
 * chunk (`ArrayField`, `BlocksField` → `ui/dnd`, the richtext/JSON editors)
 * downloads, so the swap never changes the stage's outer size.
 */
export function FieldExplorerIsland(props: StaticFieldExplorerStageProps) {
  const mounted = useHasMounted()

  if (!mounted) {
    return <StaticFieldExplorerStage {...props} />
  }

  return (
    <Suspense fallback={<StaticFieldExplorerStage {...props} />}>
      <FieldExplorerStage {...props} />
    </Suspense>
  )
}
