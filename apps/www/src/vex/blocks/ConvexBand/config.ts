import { array, defineBlock, group, row, text } from "@vexcms/core"

import { code, link, paragraph } from "~/lib/richTextNodes"
import { procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_CONVEX_BAND } from "../constants"

export const convexBandBlock = defineBlock({
  slug: BLOCK_SLUG_CONVEX_BAND,
  label: "Convex Band",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Under the hood" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "What your project gets from Convex",
    }),
    lead: inlineRichtext({
      label: "Lead",
      required: true,
      defaultValue: [
        paragraph(
          "Vex is built for Convex and nothing else. Everything below comes from Convex, and your project gets it by default. See ",
          link({ url: "https://convex.dev", text: "convex.dev" }),
          " for more."
        ),
      ],
    }),
    stateLabel: text({
      label: "State Label",
      description: 'The status board\'s per-row state word, e.g. "on by default".',
      required: true,
      defaultValue: "on by default",
    }),
    moreLabel: text({
      label: "More Label",
      defaultValue: "See everything Vex adds",
    }),
    moreHref: text({ label: "More Href", defaultValue: "/features" }),
    rows: array({
      label: "Rows",
      required: true,
      items: group({
        label: "Row",
        fields: {
          title: text({ label: "Title", required: true }),
          description: inlineRichtext({ label: "Description", required: true }),
        },
      }),
      defaultValue: [
        {
          title: "Scheduling & crons",
          description: [paragraph("Publish at a time, expire a banner, reindex overnight.")],
        },
        {
          title: "File storage",
          description: [
            paragraph(
              "The media library is Convex storage behind an ",
              code({ text: "upload" }),
              " field."
            ),
          ],
        },
        {
          title: "Full-text & vector search",
          description: [paragraph("Over your content, from the backend that stores it.")],
        },
        {
          title: "Components",
          description: [
            paragraph("Workflows, work pools and agents as drop-in building blocks, on the same backend."),
          ],
        },
        {
          title: "Security & compliance",
          description: [paragraph("Convex's security and compliance cover your content too.")],
        },
      ],
    }),
    // ConvexBand's band surface is fixed in the component per the design —
    // `tone` is intentionally excluded from `sectionFields()` here so it is
    // never exposed as an editable knob.
    joinPrevious: sectionFields().joinPrevious,
    anchorId: sectionFields().anchorId,
  },
  admin: {
    icon: "Database",
  },
})
