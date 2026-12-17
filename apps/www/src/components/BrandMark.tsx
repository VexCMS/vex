/**
 * The VexCMS mark, inline in the layout rather than in the media library.
 *
 * A freshly scaffolded project has an empty media library, so the mark cannot
 * be an upload — the header and footer would render a wordmark with a hole
 * next to it on first run. `logoImage` overrides this when an editor sets one.
 *
 * `variant` selects between:
 * - `trace` (default) — the V drawn as one circuit trace: flat in, down into
 *   the V, flat tip, flat out. Used in the header, footer and `Wordmark`.
 * - `key` — the same trace cut straight through a square tile (two filled
 *   pieces, no mask — unlike the earlier stroke-based version, a filled
 *   shape needs no `useId` to inline more than once without collisions).
 *   Used for the favicon, app icon and avatars.
 *
 * Both variants are filled shapes, not strokes, so they render identically
 * everywhere (this component, `next/og`, RealFaviconGenerator, email).
 * Geometry and colour come from the `vexcms-brand-assets` masters
 * (`geometry.json`, `svg/vex-trace.svg`, `svg/vex-key.svg`): ember via
 * `currentColor`.
 */
export type BrandMarkVariant = "trace" | "key"

const TRACE_PATH_D = "M0 3 5.392 3 8 10.582 10.608 3 16 3 16 5.5 12.392 5.5 9.468 14 6.532 14 3.608 5.5 0 5.5Z"
const KEY_PATH_D =
  "M1 1 15 1 15 4 10.684 4 8 10.101 5.316 4 1 4ZM1 6.5 3.684 6.5 6.632 13.2 9.368 13.2 12.316 6.5 15 6.5 15 15 1 15Z"

export function BrandMark({
  className,
  variant = "trace",
}: {
  className?: string
  variant?: BrandMarkVariant
}) {
  return (
    <svg
      aria-hidden
      className={className}
      height="16"
      viewBox="0 0 16 16"
      width="16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={variant === "key" ? KEY_PATH_D : TRACE_PATH_D} fill="currentColor" />
    </svg>
  )
}
