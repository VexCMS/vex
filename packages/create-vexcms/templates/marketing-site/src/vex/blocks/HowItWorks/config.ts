import { array, defineBlock, group, text } from "@vexcms/core"

import { BLOCK_SLUG_HOW_IT_WORKS } from "../constants"

export const howItWorksBlock = defineBlock({
  slug: BLOCK_SLUG_HOW_IT_WORKS,
  label: "How It Works",
  fields: {
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Four steps to a live site",
    }),
    subheading: text({
      label: "Subheading",
      defaultValue:
        "The scaffolder wires Convex, auth, and the admin panel together. Your part is the field definitions.",
    }),
    steps: array({
      label: "Steps",
      required: true,
      items: group({
        label: "Step",
        fields: {
          icon: text({
            label: "Icon",
            description: "Lucide icon name",
          }),
          title: text({ label: "Title", required: true }),
          description: text({ label: "Description", required: true }),
        },
      }),
      defaultValue: [
        {
          icon: "Terminal",
          title: "Scaffold your project",
          description:
            "Run npx create-vexcms@alpha to get a Next.js app with Convex, authentication, and the admin panel pre-configured.",
        },
        {
          icon: "Code",
          title: "Define your schema",
          description:
            "Use defineCollection() and the field helpers to declare your content model in TypeScript. Vex generates the Convex schema, types, and Zod validators from it.",
        },
        {
          icon: "LayoutGrid",
          title: "Build with blocks",
          description:
            "Compose pages from reusable content blocks. Each block pairs a typed config with a React component, and editors manage them from the admin panel.",
        },
        {
          icon: "Rocket",
          title: "Deploy and go live",
          description:
            "Push to Convex and deploy your Next.js app. Every read is a subscription, so content changes reach connected clients on their own.",
        },
      ],
    }),
  },
  admin: {
    icon: "ListOrdered",
  },
})
