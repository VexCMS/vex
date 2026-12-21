import { checkbox, select, text } from "@vexcms/core"

/** Every tone a `SectionShell` supports; the block config's `tone` select is built from this. */
export const SECTION_TONES = ["default", "band"] as const

/**
 * The three fields every section-level block (anything rendered through
 * `SectionShell`) adds beside its own content, so a shared full-width "Tone"
 * / "Join Previous" / "Anchor ID" trio never drifts between blocks.
 *
 * Spread into a block's own `fields`, never nested under a `group()` — the
 * three read directly off `block` in the renderer, same as every other
 * top-level field.
 *
 * @example
 * ```ts
 * fields: {
 *   ...sectionFields(),
 *   heading: text({ label: "Heading" }),
 * }
 * ```
 */
export function sectionFields() {
  return {
    tone: select({
      label: "Tone",
      description:
        "Band gives the section a card surface with hairlines top and bottom, for alternating rhythm down the page.",
      options: [
        { label: "Default", value: "default" },
        { label: "Band", value: "band" },
      ],
      defaultValue: ["default"],
    }),
    joinPrevious: checkbox({
      label: "Join Previous",
      description: "Removes this section's top padding and divider, so it reads as one with the block above it.",
    }),
    anchorId: text({
      label: "Anchor ID",
      description: "Optional. Lets another block's link jump straight to this section (e.g. a footer link to \"#pricing\").",
    }),
  }
}
