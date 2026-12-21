import { array, defineBlock, group, row, text } from "@vexcms/core"

import { paragraph } from "~/lib/richTextNodes"
import { channelField, checklistIconField, procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_LIVE_DEMO } from "../constants"

export const liveDemoBlock = defineBlock({
  slug: BLOCK_SLUG_LIVE_DEMO,
  label: "Live Demo",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ required: true, defaultValue: "Build tools for your clients" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "A panel you can hand to clients.",
    }),
    lead: inlineRichtext({
      label: "Lead",
      required: true,
      defaultValue: [
        paragraph(
          "The admin panel is a route in your own Next.js app, behind your own auth, on your own domain. Add a field and the form updates with no UI work.",
        ),
      ],
    }),
    channel: channelField({ defaultValue: "CH 03" }),
    bullets: array({
      label: "Bullets",
      required: true,
      items: group({
        label: "Bullet",
        fields: {
          icon: checklistIconField({ required: true }),
          label: text({ label: "Label", required: true }),
          text: inlineRichtext({ label: "Text", required: true }),
          proof: text({
            label: "Proof Code Lines",
            description:
              "Optional. One or more lines, separated by newlines, shown as a code block under the text (e.g. file paths).",
          }),
        },
      }),
      defaultValue: [
        {
          icon: ["Activity"],
          label: "Live lists",
          text: [
            paragraph("Every list view is a Convex subscription; rows and totals update while you watch."),
          ],
        },
        {
          icon: ["Users"],
          label: "Roles",
          text: [paragraph("Decide what each person can see and change, down to the field.")],
        },
        {
          icon: ["Palette"],
          label: "Themes",
          text: [paragraph("Themes live in Convex, so you can rebrand from the UI.")],
        },
        {
          icon: ["Route"],
          label: "Your routes",
          text: [paragraph("Mounted from a page and a layout in your app.")],
          proof: "app/(vexcms)/admin/layout.tsx\napp/(vexcms)/admin/[[...path]]/page.tsx",
        },
      ],
    }),
    // LiveDemo's band surface is fixed in the component per the design —
    // `tone` is intentionally excluded from `sectionFields()` here so it is
    // never exposed as an editable knob.
    joinPrevious: sectionFields().joinPrevious,
    anchorId: sectionFields().anchorId,
  },
  admin: {
    icon: "Table",
  },
})
