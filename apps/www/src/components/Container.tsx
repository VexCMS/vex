import type { ReactNode } from "react"

import { cn } from "~/lib/utils"

/**
 * The site's single content measure. Every block uses it, so the left edge
 * of a heading in one block lines up with the left edge of a card in the
 * next block: `max-w-[1200px]` with 20px gutters below `md`, 32px from `md`
 * on.
 *
 * Nothing changes above `md` except centring — unlike the old 1280px
 * container, there is no further `xl` gutter bump.
 */
export function Container({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("relative mx-auto w-full max-w-[1200px] px-5 md:px-8", className)}>
      {children}
    </div>
  )
}

/**
 * The two hairlines that run the length of the page at `Container`'s own
 * content edges (`calc(50% - 600px)`, half of `Container`'s 1200px measure),
 * visible from `lg` on. Rendered once per `SectionShell`; since sections
 * stack with no gaps, each one's pair of lines abuts the next and the result
 * reads as two continuous rails down the page.
 *
 * Absolutely positioned against the nearest `position: relative` ancestor —
 * `SectionShell`'s own `<section>` — so it must be a sibling of `Container`
 * inside that ancestor, never nested inside `Container` itself (which has no
 * fixed height to anchor to).
 */
export function ContainerRails() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
      <div className="absolute inset-y-0 left-[max(0px,calc(50%-600px))] w-px bg-border" />
      <div className="absolute inset-y-0 right-[max(0px,calc(50%-600px))] w-px bg-border" />
    </div>
  )
}
