"use client"

import { convexQuery } from "@convex-dev/react-query"
import { api } from "@convex/_generated/api"
import { RenderBlocks, useLivePreviewDocumentQuery } from "@vexcms/react"

import type { HeadersDocument } from "~/vex.types"

import { blockComponents } from "~/vex/blocks"

export function SiteHeader({
  initialData,
}: {
  initialData?: HeadersDocument | null
}) {
  const { data: header } = useLivePreviewDocumentQuery(
    {
      ...convexQuery(api.headers.getFirst, {}),
      initialData: initialData ?? undefined,
    },
    "headers",
  )

  const content = header?.content
  if (!content) {return null}

  return (
    <RenderBlocks
      blocks={content}
      components={blockComponents}
    />
  )
}
