import type { Metadata } from "next"

import { api } from "@convex/_generated/api"
import { vexMetadata } from "@vexcms/next/seo"

import { env } from "~/env.mjs"
import { vex } from "~/lib/vex"

const TITLE_SUFFIX = " | VexCMS"

function firstNonBlank(...candidates: unknown[]): string | undefined {
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate
    }
  }
  return undefined
}

/** Generates Next.js `Metadata` for a page, merging page-level overrides over `siteSettings` defaults. */
export async function generatePageMetadata(props: { slug?: string }): Promise<Metadata> {
  try {
    const settings = await vex.query(api.siteSettings.get)
    if (!settings) {
      return { title: "Untitled" }
    }

    const pageData = props.slug
      ? (await vex.query(api.pages.getBySlug, { slug: props.slug }))?.[0]
      : undefined

    const pageTitle = firstNonBlank(pageData?.metaTitle, pageData?.title)
    const siteName = firstNonBlank(settings.name)
    const title =
      (firstNonBlank(pageTitle, settings.metaTitle, siteName) ?? "Untitled") + TITLE_SUFFIX
    const description = firstNonBlank(pageData?.metaDescription, settings.metaDescription, settings.description)

    const pageOgImageId = pageData?.ogImage?.[0]
    const siteOgImageId = settings.ogImage?.[0]
    const ogImageId = pageOgImageId ?? siteOgImageId
    const ogImageUrl = ogImageId ? await resolveMediaUrl(ogImageId) : undefined

    const twitterHandle = firstNonBlank(settings.twitterHandle)
    const canonicalPath = props.slug && props.slug !== "home" ? `/${props.slug}` : "/"

    const metadata = vexMetadata({
      title,
      description,
      siteUrl: env.NEXT_PUBLIC_SITE_URL,
      path: canonicalPath,
      imageUrl: ogImageUrl,
    })

    if (ogImageUrl || twitterHandle) {
      metadata.twitter = {
        card: ogImageUrl ? "summary_large_image" : "summary",
        ...(twitterHandle ? { site: twitterHandle } : {}),
      }
    }

    return metadata
  } catch {
    return { title: "VexCMS" }
  }
}

async function resolveMediaUrl(mediaId: string): Promise<string | undefined> {
  try {
    const result = (await vex.query(api.vex.media.getUrl, {
      adapter: "convex",
      mediaId,
    })) as { error?: string; url?: string }
    return result.url
  } catch {
    return undefined
  }
}
