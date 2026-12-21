import { array, defineBlock, group, row, text } from "@vexcms/core"

import { code, paragraph } from "~/lib/richTextNodes"
import { channelField, checklistIconField, procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_ACCESS_SPLIT } from "../constants"

/**
 * AccessSplit — the Features page's "Access control" section (PROC 05):
 * the reversed `split rev` layout, now a Control Room checklist (Lucide
 * icon per row, replacing the old tick list) beside `access.ts`, which the
 * component renders at a fixed, byte-identical copy — same code the design
 * hardcodes for this procedure — so the window can fill the checklist
 * column's height without a CMS field driving its line count. The old
 * outcomes/trace panel (round 6 Part D.4) isn't drawn: that feature is a
 * later paid tier.
 */
export const accessSplitBlock = defineBlock({
  slug: BLOCK_SLUG_ACCESS_SPLIT,
  label: "Access Split",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Access control" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Every call returns only what the caller may see.",
    }),
    lead: inlineRichtext({
      label: "Lead",
      required: true,
      defaultValue: [
        paragraph(
          "Access rules live in your config. The Local API enforces them on every ",
          code({ text: "find" }),
          ", ",
          code({ text: "get" }),
          ", ",
          code({ text: "create" }),
          ", ",
          code({ text: "update" }),
          " and ",
          code({ text: "remove" }),
          ". Where a rule names an index range, the narrowing happens inside Convex too."
        ),
      ],
    }),
    channel: { ...channelField({ defaultValue: "CH 07" }), label: "Code Channel" },
    checklist: array({
      label: "Checklist",
      required: true,
      items: group({
        label: "Point",
        fields: {
          icon: checklistIconField({ defaultValue: "Layers", required: true }),
          title: text({ label: "Title", required: true }),
          description: inlineRichtext({ label: "Description", required: true }),
        },
      }),
      defaultValue: [
        {
          icon: "Layers",
          title: "Granular",
          description: [paragraph("Per collection, operation, document and field.")],
        },
        {
          icon: "ShieldX",
          title: "Deny by default",
          description: [paragraph(code({ text: '"*": false' }), " until a rule grants access.")],
        },
        {
          icon: "UserRound",
          title: "Anonymous role",
          description: [paragraph(code({ text: "anonRole" }), " lets public pages read without a session.")],
        },
        {
          icon: "Eye",
          title: "Read-only admin",
          description: [
            paragraph(
              code({ text: "adminPanel: { access: true }" }),
              " lets a visitor browse the admin read-only, which is how this site's Admin button works."
            ),
          ],
        },
      ],
    }),
    ...sectionFields(),
  },
  admin: {
    icon: "ShieldCheck",
  },
})
