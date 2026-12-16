import { array, defineBlock, group, text } from "@vexcms/core"

import { link, paragraph } from "~/lib/richTextNodes"
import { inlineRichtext } from "~/vexcms/fields/inlineRichtext"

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
    subheading: inlineRichtext({
      label: "Lead",
      description: "Lead paragraph. Inline code and link marks only — e.g. a 'Why Convex →' link at the end.",
      defaultValue: [
        paragraph(
          "One command gives you a Next.js app, a Convex deployment, auth, the admin panel, and a marketing site like this one. Seeded, editable, and yours. Or explore the admin panel running this site. ",
          link({ url: "https://docs.convex.dev/realtime", text: "Why Convex →" })
        ),
      ],
    }),
    actions: array({
      label: "Actions",
      description: "The first action renders as the primary button; the rest render as outline buttons.",
      items: group({
        label: "Action",
        fields: {
          label: text({ label: "Button Label", required: true }),
          href: text({ label: "Button Link", required: true }),
        },
      }),
      defaultValue: [
        { label: "Explore the admin", href: "/admin" },
        { label: "View on GitHub", href: "https://github.com/VexCMS/vex" },
      ],
    }),
    steps: array({
      label: "Terminal Steps",
      description:
        "Lines after the install command, in order. Leave command blank for a note-only line (e.g. the /admin aside). Leave empty to hide the terminal.",
      items: group({
        label: "Step",
        fields: {
          command: text({ label: "Command" }),
          output: text({ label: "Output" }),
          note: text({ label: "Note" }),
        },
      }),
      defaultValue: [
        {
          command: "vex dev",
          output: "watching your collections · schema, types and validators as you type",
        },
        { note: "open /admin → Pages and build yours from typed blocks" },
        {
          command: "npx convex deploy",
          output: "your schema and functions are live on Convex",
        },
        {
          command: "npx vercel --prod",
          output: "your site is live on your domain, with the admin panel at /admin",
          note: "any Next.js host works; give it your CONVEX_DEPLOY_KEY",
        },
      ],
    }),
  },
  admin: {
    icon: "Megaphone",
  },
})
