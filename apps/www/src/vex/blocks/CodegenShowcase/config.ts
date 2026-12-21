import { defineBlock, row, text } from "@vexcms/core"

import { code, paragraph } from "~/lib/richTextNodes"
import { channelField, procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_CODEGEN_SHOWCASE } from "../constants"

/**
 * CodegenShowcase — the Features page's "Codegen" procedure (PROC 04): a
 * looping `Reel` (two added fields, their generated schema columns, and
 * the `vex dev` terminal lines they trigger). The reel's script — the
 * collection/schema/terminal starting files and every step that adds a
 * field to them — is component/computed per Decision 4 (must stay valid
 * code and match the CLI), so only the chrome around it is fields here:
 * the proc label, the lead, the three panes' `CH` tags, and the reel's
 * screen-reader caption.
 */
export const codegenShowcaseBlock = defineBlock({
  slug: BLOCK_SLUG_CODEGEN_SHOWCASE,
  label: "Codegen Showcase",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Codegen" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "A collection and the schema it generates",
    }),
    lead: inlineRichtext({
      label: "Lead",
      required: true,
      defaultValue: [
        paragraph(
          "Add fields to a collection and save. ",
          code({ text: "vex dev" }),
          " writes the columns, and an index when a field names one."
        ),
      ],
    }),
    caption: text({
      label: "Reel Caption",
      description: "Screen-reader caption for the codegen reel.",
      required: true,
      defaultValue:
        "Two fields are added to a testimonials collection. After each save, vex dev rewrites the Convex table: a new column, and an index for the indexed field.",
    }),
    configChannel: { ...channelField({ defaultValue: "CH 04" }), label: "Config Channel" },
    schemaChannel: { ...channelField({ defaultValue: "CH 05" }), label: "Schema Channel" },
    terminalChannel: { ...channelField({ defaultValue: "CH 06" }), label: "Terminal Channel" },
    ...sectionFields(),
  },
  admin: {
    icon: "FileCode",
  },
})
