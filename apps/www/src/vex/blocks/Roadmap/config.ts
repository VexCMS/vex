import { array, defineBlock, group, row, select, text } from "@vexcms/core"

import { procLabelField, procLabelRightField } from "~/vex/fields/console"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_ROADMAP } from "../constants"

export const ROADMAP_STATUSES = ["shipped", "in-progress", "planned", "exploring", "future"] as const
export const ROADMAP_PHASES = ["1", "2", "3", "4"] as const

export const roadmapBlock = defineBlock({
  slug: BLOCK_SLUG_ROADMAP,
  label: "Roadmap",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Shipped & planned" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    heading: text({ label: "Heading", required: true, defaultValue: "Roadmap" }),
    subheading: text({
      label: "Subheading",
      defaultValue: "What's shipped and what's coming next.",
    }),
    filterNote: text({
      label: "Filter Note",
      description: "Short mono caption beside the filter, e.g. \"Your votes shape what comes after\".",
    }),
    plannedHeading: text({ label: "Planned Heading", defaultValue: "Next, in order" }),
    laterHeading: text({ label: "Later Heading", defaultValue: "Later, in no particular order" }),
    shippedHeading: text({ label: "Shipped Heading", defaultValue: "Shipped" }),
    shippedStateLabel: text({ label: "Shipped State Label", defaultValue: "shipped" }),
    voteLabel: text({
      label: "Vote Label",
      defaultValue: "Vote on what ships first, or suggest something new, in GitHub Discussions",
    }),
    voteHref: text({ label: "Vote Href", defaultValue: "https://github.com/VexCMS/vex/discussions/97" }),
    items: array({
      label: "Roadmap Items",
      required: true,
      items: group({
        label: "Roadmap Item",
        fields: {
          feature: text({ label: "Feature Name", required: true }),
          description: text({
            label: "Description",
            description: "Shown on the Next timeline node and the Later row.",
          }),
          summary: text({
            label: "Summary",
            description: "One-line version used in the Shipped ledger row.",
          }),
          phase: select({
            label: "Phase",
            description: "1–4 orders a non-shipped item on the Next timeline. Blank falls into Later, whatever the status.",
            options: [
              { label: "1", value: "1" },
              { label: "2", value: "2" },
              { label: "3", value: "3" },
              { label: "4", value: "4" },
            ],
          }),
          status: select({
            label: "Status",
            required: true,
            options: [
              { label: "Shipped", value: "shipped" },
              { label: "In progress", value: "in-progress" },
              { label: "Planned", value: "planned" },
              { label: "Exploring", value: "exploring" },
              { label: "Future", value: "future" },
            ],
            defaultValue: ["shipped"],
          }),
          linkLabel: text({ label: "Link Label" }),
          linkHref: text({ label: "Link Href" }),
        },
      }),
      defaultValue: [],
    }),
    ...sectionFields(),
  },
  admin: {
    icon: "Map",
  },
})
