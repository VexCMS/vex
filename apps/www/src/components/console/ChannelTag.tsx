import { cn } from "~/lib/utils"

/**
 * The console's channel tag ("CH 04") on blocks that render panels —
 * `design/reference/mission-control.css` `.ch`. Backed by `channelField()`
 * (`~/vexcms/fields/console`), so the full "CH NN" text is editable copy,
 * not a computed number (unlike PROC, which is always computed).
 */
export function ChannelTag(props: { className?: string; value: string; }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[2px] border border-hairline-strong px-[5px] py-[3px] font-label text-[10px] leading-none font-semibold tracking-[0.06em] text-foreground",
        props.className
      )}
    >
      {props.value}
    </span>
  )
}
