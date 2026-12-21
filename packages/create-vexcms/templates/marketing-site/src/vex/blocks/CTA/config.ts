import { array, defineBlock, group, text } from "@vexcms/core"

import { BLOCK_SLUG_CTA } from "../constants"

export const ctaBlock = defineBlock({
  slug: BLOCK_SLUG_CTA,
  label: "Call to Action",
  fields: {
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Ready to build with Vex?",
    }),
    subheading: text({
      label: "Subheading",
      defaultValue:
        "Scaffold a project with create-vexcms. Your content lives in Convex and updates in real time.",
    }),
    actions: array({
      label: "Actions",
      items: group({
        label: "Action",
        fields: {
          label: text({ label: "Button Label", required: true }),
          href: text({ label: "Button Link", required: true }),
        },
      }),
      defaultValue: [
        { label: "Get started", href: "https://docs.vexcms.dev/guides/quickstart/" },
        { label: "View on GitHub", href: "https://github.com/VexCMS/vex" },
      ],
    }),
  },
  admin: {
    icon: "Megaphone",
  },
})
