"use client"

import { convexQuery } from "@convex-dev/react-query"
import { api } from "@convex/_generated/api"
import { keepPreviousData } from "@tanstack/react-query"
import { IconNodeProvider, RenderBlocks, useIsLivePreviewActive, useLivePreviewQuery } from "@vexcms/react"

import type { CodeHighlightMap } from "~/lib/highlight"
import type { IconNodeMap } from "@vexcms/react"
import type { PagesDocument } from "~/vex.types"

import { CodeHighlightProvider } from "~/context/CodeHighlightContext"
import { WelcomePage } from "~/components/WelcomePage"
import { blockComponents } from "~/vex/blocks"

export interface PageContentProps {
  /** Server-highlighted code panes for `initialData`, keyed by `codeHighlightKey`. */
  codeHighlights?: CodeHighlightMap
  /** Server-resolved icon nodes for `initialData`. */
  iconNodes?: IconNodeMap
  /** Server-fetched `pages.getBySlug`/`getBySlugPreview` result, used as the query's initial data. */
  initialData?: PagesDocument[]
  /** URL slug to render. Omit (or empty) for the home page. */
  slug?: string
  /** True when the server already rendered the live-preview branch (Draft Mode). */
  draftMode?: boolean
}

/**
 * Renders one marketing page's blocks via `RenderBlocks`, or falls back to
 * `WelcomePage` when no `home` page document exists yet.
 */
export function PageContent({ codeHighlights, iconNodes, slug, initialData, draftMode }: PageContentProps) {
  const normalizedSlug = slug && slug.length > 0 ? slug : "home"
  const previewModeActive = useIsLivePreviewActive() || Boolean(draftMode)

  const { data: page } = useLivePreviewQuery(
    {
      ...convexQuery(previewModeActive ? api.pages.getBySlugPreview : api.pages.getBySlug, {
        slug: normalizedSlug,
      }),
      initialData,
      placeholderData: keepPreviousData,
    },
    "pages",
  )

  if (!page) {
    return <WelcomePage />
  }

  return (
    <IconNodeProvider nodes={iconNodes ?? {}}>
      <CodeHighlightProvider highlights={codeHighlights ?? {}}>
        <RenderBlocks
          blocks={page.blocks}
          components={blockComponents}
        />
      </CodeHighlightProvider>
    </IconNodeProvider>
  )
}
