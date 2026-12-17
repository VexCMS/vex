import { cn } from "~/lib/utils"

/**
 * The console's square state LED — `design/reference/mission-control.css`
 * `.led`/`.led.on`: 7px, never round, always paired with a word next to it
 * (a channel's "live", a checklist row's status, a rail/proc-index link's
 * first-item marker). Uses the `led`/`led-on` utilities from `globals.css`
 * (R6) so a theme edit recolours every LED at once.
 *
 * @param props.on - Lit (ember, with its halo) vs off (the dim square).
 */
export function Led(props: { className?: string; on?: boolean; }) {
  return <span aria-hidden className={cn("led", props.on && "led-on", props.className)} />
}
