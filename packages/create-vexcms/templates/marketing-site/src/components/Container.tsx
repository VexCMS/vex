import type { ReactNode } from "react"

import { cn } from "@vexcms/react"

/** The site's single container. `max-w-[1280px]` with 20/32/40px gutters. */
export function Container({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[1280px] px-5 md:px-8 xl:px-10", className)}>
      {children}
    </div>
  )
}
