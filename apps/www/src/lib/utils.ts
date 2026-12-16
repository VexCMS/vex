import { type ClassValue, clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * `twMerge`, extended with this app's own custom utilities so they
 * dedupe/override exactly like the stock classes they stand in for.
 * `@vexcms/react`'s own `cn` (the admin's) stays plain — these are
 * marketing-site-only class names, not part of the published package.
 *
 * - `py-section`/`py-section-md`/`py-section-xl` (`SectionShell`'s section
 *   rhythm, `globals.css`) join a new `section-py` group, with an explicit
 *   two-way conflict against `pt`/`pb`/`py` — so a caller's explicit
 *   `pt-*`/`pb-*`/`py-*` override (passed through `className`) actually
 *   evicts the section default instead of both landing in the generated
 *   class list with the cascade left to decide (previously only reliable
 *   with `!important`, e.g. `PageHero`'s old `!pt-12 !pb-10 …`). Stock
 *   `py-*`/`pt-*`/`pb-*` pairs that were never conflicting by default (e.g.
 *   `py-8` + `pt-2`, a deliberate partial override) are untouched — only
 *   the two custom groups gained a new conflict, not `py`/`pt`/`pb`
 *   themselves.
 * - `type-display`/`type-h2`/`type-h3`/`type-lead`/`type-small`
 *   (`globals.css`'s type-scale utilities) join the stock `font-size`
 *   group, so a later `text-*` size utility (or an earlier one) merges
 *   with them the same way two `text-*` classes would.
 */
const twMerge = extendTailwindMerge<"section-py">({
  extend: {
    classGroups: {
      "section-py": ["py-section", "py-section-md", "py-section-xl"],
      "font-size": ["type-display", "type-h2", "type-h3", "type-lead", "type-small"],
    },
    conflictingClassGroups: {
      pb: ["section-py"],
      pt: ["section-py"],
      py: ["section-py"],
      "section-py": ["pb", "pt", "py"],
    },
  },
})

/**
 * Merges Tailwind CSS class names with conflict resolution, this app's own
 * utilities included (see module doc comment).
 *
 * @param inputs - Class names, arrays, or conditional objects
 * @returns Merged, deduplicated class string
 *
 * @example
 * ```ts
 * cn("px-2 py-1", isActive && "bg-blue-500", className)
 * ```
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
