/**
 * Size override for every marketing CTA button, layered on top of
 * `buttonVariants({ size: "lg" })` (`@vexcms/react`) via `cn()` — the admin
 * button scale (`lg` = 36px) runs taller than the design's own `.btn`
 * (`design/redesign.css`: 38px height, 0 14px padding, 8px icon gap, 13px/1
 * mono). `cn`'s `tailwind-merge` config already knows the standard `h-*`/
 * `px-*`/`gap-*`/`text-*`/`leading-*` groups, so these literal utilities
 * evict `lg`'s own (`h-9`, `gap-1.5`, `text-sm`) cleanly — no custom
 * registration needed, unlike `py-section`/`type-*` (see this app's own
 * `~/lib/utils.ts`'s `cn`), which aren't stock utility names.
 *
 * Variant/colour (default · outline · …) stays whatever `buttonVariants`
 * already renders; this only touches size.
 *
 * @example
 * ```tsx
 * <Link className={cn(buttonVariants({ size: "lg" }), MARKETING_BUTTON_SIZE)} href={href}>
 *   {label}
 * </Link>
 * ```
 */
export const MARKETING_BUTTON_SIZE = "h-[38px] gap-2 px-3.5 text-[13px] leading-none"
