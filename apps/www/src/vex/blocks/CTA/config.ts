import { array, defineBlock, group, row, text } from "@vexcms/core"

import { link, paragraph } from "~/lib/richTextNodes"
import { channelField, procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"

import { BLOCK_SLUG_CTA } from "../constants"

export const ctaBlock = defineBlock({
  slug: BLOCK_SLUG_CTA,
  label: "Call to Action",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Launch sequence" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    channel: channelField({ defaultValue: "CH 08" }),
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Scaffold it and see.",
    }),
    subheading: inlineRichtext({
      label: "Lead",
      description: "Lead paragraph. Inline code and link marks only — e.g. a 'Why Convex →' link at the end.",
      defaultValue: [
        paragraph(
          "One command gives you a Next.js app, a Convex deployment, auth, the admin panel, and a marketing site like this one. Seeded, editable, and yours. Or explore ",
          link({ url: "/admin", text: "/admin" }),
          " running this site. ",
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
    reelCaption: text({
      label: "Launch Reel Caption",
      description: "Screen-reader caption for the launch sequence terminal (only shown when Launch Steps isn't empty).",
      defaultValue:
        "The launch sequence: scaffold, develop, build pages, deploy the backend, deploy the site. Each step sits beside its command.",
    }),
    steps: array({
      label: "Launch Steps",
      description:
        "One row per launch step, in order. The first step's command always follows the package-manager picker. Leave command blank for a note-only row; leave the array empty to hide the launch terminal.",
      items: group({
        label: "Step",
        fields: {
          label: text({ label: "Step Label", required: true }),
          command: text({ label: "Command" }),
          output: text({ label: "Output" }),
          note: text({ label: "Note" }),
        },
      }),
      defaultValue: [
        {
          label: "Scaffold",
          command: "pnpm create vexcms@alpha",
          output: "a Next.js app with Convex, Better Auth and the admin panel, wired",
        },
        {
          label: "Develop",
          command: "vex dev",
          output: "[vex] Watching 8 files for changes...",
        },
        { label: "Build pages", note: "open /admin → Pages and build yours from typed blocks" },
        {
          label: "Deploy the backend",
          command: "npx convex deploy",
          output: "your schema and functions are live on Convex",
        },
        {
          label: "Deploy the site",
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
