/**
 * The VexCMS mark, inline rather than in the media library (a fresh scaffold
 * has no uploads). `variant="trace"` (default) draws the V as one circuit
 * trace; `variant="key"` cuts the same trace through a square tile, for the
 * favicon, app icon and avatars.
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
