import type { ReactNode } from "react"

/**
 * A `<details>` that is a closed dropdown under 768px and a plain,
 * always-open column at 768px+ — CSS-only, no JS.
 *
 * Renders CLOSED by default: correct for phones out of the box, no
 * pre-paint script and no layout shift. From `md` (768px) up,
 * `globals.css`'s `details[data-phone-closed]::details-content` rule forces
 * the content visible regardless of the `open` attribute, and the
 * `<summary>` goes inert (`md:pointer-events-none`) so it reads as a
 * heading, not a toggle.
 *
 * Not for FAQs: FAQ answers are plain closed `<details>` at every width, no
 * `data-phone-closed`/CSS override involved.
 *
 * @param props - Component props.
 * @param props.children - The collapsible body.
 * @param props.className - Applied to the `<details>`.
 * @param props.defaultOpenOnPhone - Render `open` and skip the
 *   `data-phone-closed` override (e.g. roadmap's "Next, in order", which
 *   stays open everywhere). Default `false`.
 * @param props.summary - The `<summary>` content.
 */
export function PhoneDetails({
  children,
  className,
  defaultOpenOnPhone = false,
  summary,
}: {
  children: ReactNode
  className?: string
  defaultOpenOnPhone?: boolean
  summary: ReactNode
}) {
  return (
    <details className={className} data-phone-closed={defaultOpenOnPhone ? undefined : ""} open={defaultOpenOnPhone}>
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden md:pointer-events-none md:cursor-default">
        {summary}
      </summary>
      {children}
    </details>
  )
}
