/**
 * The VexCMS chevron, inline in the layout rather than in the media library.
 *
 * A freshly scaffolded project has an empty media library, so the mark cannot
 * be an upload — the header and footer would render a wordmark with a hole
 * next to it on first run. `logoImage` overrides this when an editor sets one.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      height="16"
      viewBox="0 0 16 16"
      width="16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M0 3 5.392 3 8 10.582 10.608 3 16 3 16 5.5 12.392 5.5 9.468 14 6.532 14 3.608 5.5 0 5.5Z"
        fill="currentColor"
      />
    </svg>
  )
}
