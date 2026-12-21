import { array, checkbox, defineBlock, group, row, text } from "@vexcms/core"

import { procLabelField, procLabelRightField } from "~/vex/fields/console"

import { BLOCK_SLUG_ROADMAP_STATS } from "../constants"

export const roadmapStatsBlock = defineBlock({
  slug: BLOCK_SLUG_ROADMAP_STATS,
  label: "Roadmap Stats",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "By the numbers" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    items: array({
      label: "Stats",
      required: true,
      items: group({
        label: "Stat",
        fields: {
          value: text({
            label: "Value",
            required: true,
            description:
              'Free text, not a number — "0.1.0-alpha" and "20" both render. Any unit belongs in the string.',
          }),
          label: text({ label: "Label", required: true }),
          note: text({ label: "Note" }),
          monoNote: checkbox({
            label: "Note In Monospace",
            description: "For a note that lists package or field names, e.g. \"core · react · next\".",
          }),
        },
      }),
      defaultValue: [],
    }),
  },
  admin: {
    icon: "Gauge",
  },
})
