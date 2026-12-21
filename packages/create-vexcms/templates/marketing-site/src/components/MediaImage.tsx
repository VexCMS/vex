"use client"

import { convexQuery } from "@convex-dev/react-query"
import { api } from "@convex/_generated/api"
import { useQuery } from "@tanstack/react-query"
import Image from "next/image"

/**
 * Renders an `upload()` field value (an array of media ids) as a `next/image`,
 * resolving the id to a public URL first. Renders nothing until the URL (and,
 * when `alt` is omitted, the media document's own `alt`) has resolved, and
 * nothing if the media document is gone.
 *
 * @param props.value - Raw `upload()` field value.
 * @param props.alt - Accessible name. Omit to use the media document's own
 *   `alt` field; pass `""` to force decorative.
 * @param props.width - Intrinsic width hint for `next/image`.
 * @param props.height - Intrinsic height hint for `next/image`.
 * @param props.sizes - `next/image` `sizes`. Required when rendered width
 *   tracks the viewport.
 * @param props.className - Classes applied to the rendered image.
 */
export function MediaImage({
  alt,
  className,
  height,
  sizes,
  value,
  width,
}: {
  alt?: string
  className?: string
  height: number
  sizes?: string
  value: string | string[] | undefined
  width: number
}) {
  const mediaId = Array.isArray(value) ? value[0] : value
  const needsAlt = alt === undefined && Boolean(mediaId)

  const { data } = useQuery({
    ...convexQuery(
      api.vex.media.getUrl,
      mediaId ? { adapter: "convex", mediaId } : "skip"
    ),
    enabled: Boolean(mediaId),
  })

  const { data: doc, isPending: altPending } = useQuery({
    ...convexQuery(
      api.images.getById,
      needsAlt && mediaId ? { id: mediaId } : "skip"
    ),
    enabled: needsAlt,
  })

  const url = (data as undefined | { url?: string })?.url
  if (!url) {return null}
  if (needsAlt && altPending) {return null}

  const resolvedAlt = alt ?? (doc as undefined | { alt?: string })?.alt ?? ""

  return (
    <Image alt={resolvedAlt} className={className} height={height} sizes={sizes} src={url} width={width} />
  )
}
