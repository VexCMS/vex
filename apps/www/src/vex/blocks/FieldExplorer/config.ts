import { defineBlock, row, select, text } from "@vexcms/core"

import { procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"

import { BLOCK_SLUG_FIELD_EXPLORER } from "../constants"
import { FIELD_EXPLORER_TYPE_OPTIONS, FIELD_EXPLORER_TYPES } from "./fieldTypeCatalog"

/**
 * Field explorer — the whole "Field types" section on `/features`. Copy
 * only: the twenty types' `field()` snippets and starting sample values
 * live in the component (`fieldTypeCatalog.ts`), matching the design
 * byte-for-byte — editing them isn't a content change, it's a code change.
 * `types` only picks which of the twenty show, and in what order.
 */
export const fieldExplorerBlock = defineBlock({
  slug: BLOCK_SLUG_FIELD_EXPLORER,
  label: "Field Explorer",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ required: true, defaultValue: "Field types" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    heading: text({ label: "Heading", required: true, defaultValue: "Twenty field types, one helper each." }),
    lead: inlineRichtext({ label: "Lead", required: true }),
    footnote: inlineRichtext({ label: "Footnote" }),
    resetLabel: text({ label: "Reset Label", required: true }),
    tryNote: text({ label: "Try Note", required: true }),
    types: select({
      label: "Field Types Shown",
      description: "Which of the twenty types show as chips, and in what order.",
      required: true,
      hasMany: true,
      options: FIELD_EXPLORER_TYPE_OPTIONS,
      defaultValue: [...FIELD_EXPLORER_TYPES],
    }),
  },
  admin: {
    icon: "SlidersHorizontal",
  },
})
