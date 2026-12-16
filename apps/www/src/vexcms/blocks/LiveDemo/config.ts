import { array, defineBlock, group, text } from "@vexcms/core"

import { code, paragraph } from "~/lib/richTextNodes"
import { inlineRichtext } from "~/vexcms/fields/inlineRichtext"
import { sectionFields } from "~/vexcms/fields/sectionFields"

import { BLOCK_SLUG_LIVE_DEMO } from "../constants"

export const liveDemoBlock = defineBlock({
  slug: BLOCK_SLUG_LIVE_DEMO,
  label: "Live Demo",
  fields: {
    eyebrow: text({ label: "Eyebrow", defaultValue: "Build tools for your clients" }),
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "A panel you can hand to a client.",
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
    bullets: array({
      label: "Bullets",
      required: true,
      items: group({
        label: "Bullet",
        fields: {
          label: text({ label: "Label", required: true }),
          text: inlineRichtext({ label: "Text", required: true }),
        },
      }),
      defaultValue: [
        {
          label: "Live lists",
          text: [
            paragraph("Every list view is a Convex subscription; rows and totals update while you watch."),
          ],
        },
        {
          label: "Roles",
          text: [paragraph("Decide what each person can see and change, down to the field.")],
        },
        {
          label: "Themes",
          text: [paragraph("Themes live in the database, so you rebrand the panel from the admin.")],
        },
        {
          label: "One route",
          text: [paragraph(code({ text: "app/(vexcms)/admin/[[...path]]/page.tsx" }))],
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
