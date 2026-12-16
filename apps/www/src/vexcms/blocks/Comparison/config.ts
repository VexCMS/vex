import { array, defineBlock, group, text } from "@vexcms/core"

import { inlineRichtext } from "~/vexcms/fields/inlineRichtext"

import { BLOCK_SLUG_COMPARISON } from "../constants"

export const comparisonBlock = defineBlock({
  slug: BLOCK_SLUG_COMPARISON,
  label: "Comparison",
  fields: {
    eyebrow: text({ label: "Eyebrow" }),
    heading: text({ label: "Heading", required: true }),
    subheading: text({ label: "Subheading" }),
    fromLabel: text({ label: "From Label", required: true, defaultValue: "In Payload" }),
    toLabel: text({ label: "To Label", required: true, defaultValue: "In Vex" }),
    rows: array({
      label: "Rows",
      required: true,
      description: "One row per Payload concept. Ruled from 768px up; a closed accordion (Payload term as summary) on phones.",
      items: group({
        label: "Row",
        fields: {
          from: text({ label: "From (Payload)", required: true }),
          to: text({ label: "To (Vex)", required: true }),
          note: inlineRichtext({ label: "Note" }),
        },
      }),
    }),
  },
  admin: {
    icon: "ArrowRightLeft",
  },
})
