import type { ReactNode } from "react"

import { cn } from "~/lib/utils"

export interface ReadoutItem {
  label: string
  value: ReactNode
}

/**
 * The 2-column readout panel — "Lines you wrote", "Schema lines generated"
 * — `design/reference/mission-control.css` `.ro`. Values are always
 * computed (line/field counts), never a field.
 */
export function Readout(props: { className?: string; items: readonly ReadoutItem[]; }) {
  return (
    <dl className={cn("m-0 grid grid-cols-2", props.className)}>
      {props.items.map((item, index) => (
        <div
          className={cn(
            "border-t border-border px-3.5 py-3",
            index < 2 && "border-t-0",
            index % 2 === 0 && "border-r border-border"
          )}
          key={index}
        >
          <dt
            className="font-medium text-[10px] leading-[1.3] tracking-[0.06em] text-muted-foreground uppercase [font-family:var(--font-label)] [font-variant-ligatures:none]"
            style={{ fontVariationSettings: '"wdth" 87.5' }}
          >
            {item.label}
          </dt>
          <dd className="mt-1.5 text-[26px] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
