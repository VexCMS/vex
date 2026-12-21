import { api } from "@convex/_generated/api"
import { vexStaticParams } from "@vexcms/next/seo"
import { fetchQuery } from "convex/nextjs"
import { draftMode } from "next/headers"
import { notFound } from "next/navigation"

import type { PagesDocument } from "~/vex.types"

import { getToken } from "~/auth/server"
import { generatePageMetadata } from "~/lib/metadata"
import { highlightPageBlocks } from "~/lib/highlight"
import { resolveDocumentIconNodes } from "~/lib/iconNodes"
import { vex } from "~/lib/vex"

import { PageContent } from "../PageContent"

export const revalidate = 3600

export async function generateStaticParams() {
  const entries = await vexStaticParams({
    client: vex,
    query: api.pages.publishedSlugs,
    paramName: "slug",
    getSlug: (item) => item.slug,
  })

  return entries.filter((entry) => entry.slug !== "home")
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return generatePageMetadata({ slug: slug && slug.length > 0 ? slug : "home" })
}

/**
 * Draft Mode fetches through `pages.getBySlugPreview` with the editor's
 * token so an unpublished page still resolves, matching `PageContent`'s
 * client-side live-preview query from its first render.
 */
export default async function PublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const normalized = slug && slug.length > 0 ? slug : "home"

  const draft = await draftMode()
  if (draft.isEnabled) {
    const token = await getToken()
    let initialData: PagesDocument[] | undefined
    try {
      initialData = await fetchQuery(
        api.pages.getBySlugPreview,
        { slug: normalized },
        token ? { token } : undefined,
      )
    } catch {
      initialData = undefined
    }

    const [codeHighlights, iconNodes] = await Promise.all([
      highlightPageBlocks(initialData?.[0]?.blocks),
      resolveDocumentIconNodes({ documents: initialData ?? [] }),
    ])

    return (
      <>
        <meta name="vex-session" content="1" />
        <PageContent
          codeHighlights={codeHighlights}
          iconNodes={iconNodes}
          initialData={initialData}
          slug={normalized}
          draftMode
        />
      </>
    )
  }

  let initialData: PagesDocument[] | undefined
  let reachable = true
  try {
    initialData = await vex.query(api.pages.getBySlug, { slug: normalized })
  } catch {
    reachable = false
  }

  if (reachable && (!initialData || initialData.length === 0)) {
    notFound()
  }

  const [codeHighlights, iconNodes] = await Promise.all([
    highlightPageBlocks(initialData?.[0]?.blocks),
    resolveDocumentIconNodes({ documents: initialData ?? [] }),
  ])

  return (
    <PageContent codeHighlights={codeHighlights} iconNodes={iconNodes} initialData={initialData} slug={normalized} />
  )
}
