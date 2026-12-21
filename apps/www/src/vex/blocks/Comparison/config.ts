import { array, defineBlock, group, row, text } from "@vexcms/core"

import { procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"

import { BLOCK_SLUG_COMPARISON } from "../constants"

/** Comparison — the Features page's "Coming from Payload" procedure (PROC 06): a ruled Payload-to-Vex term mapping. */
export const comparisonBlock = defineBlock({
  slug: BLOCK_SLUG_COMPARISON,
  label: "Comparison",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Coming from Payload" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    heading: text({ label: "Heading", required: true, defaultValue: "A Payload-level DX" }),
    subheading: text({
      label: "Subheading",
      defaultValue: "Your content modelling carries over. What changes is the layer underneath.",
    }),
    fromLabel: text({ label: "From Label", required: true, defaultValue: "Payload" }),
    toLabel: text({ label: "To Label", required: true, defaultValue: "Vex" }),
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
