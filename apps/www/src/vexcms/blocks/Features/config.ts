import { array, defineBlock, group, text } from "@vexcms/core"

import { BLOCK_SLUG_FEATURES } from "../constants"

export const featuresBlock = defineBlock({
  slug: BLOCK_SLUG_FEATURES,
  label: "Features",
  fields: {
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Everything you need to manage content",
    }),
    subheading: text({
      label: "Subheading",
      defaultValue:
        "Built on Convex, so every read is real-time and your content lives with your app data.",
    }),
    features: array({
      label: "Features",
      required: true,
      items: group({
        label: "Feature",
        fields: {
          title: text({ label: "Title", required: true }),
          description: text({ label: "Description", required: true }),
          icon: text({
            label: "Icon",
            description: "Lucide icon name",
          }),
        },
      }),
      defaultValue: [
        {
          title: "Real-time by default",
          description:
            "Every query is a live subscription, so content changes reach every connected client without polling or webhooks.",
          icon: "Zap",
        },
        {
          title: "Type-safe schemas",
          description:
            "Define your collections in TypeScript. Vex generates the Convex schema and Zod validators, and the typed read and write functions ship in the packages.",
          icon: "Shield",
        },
        {
          title: "Code first",
          description:
            "Configuration lives in TypeScript, and the vex CLI generates the schema, types, and validators from it.",
          icon: "Code",
        },
      ],
    }),
  },
  admin: {
    icon: "LayoutGrid",
  },
})
