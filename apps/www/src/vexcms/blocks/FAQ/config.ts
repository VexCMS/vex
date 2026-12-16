import { array, defineBlock, group, richtext, text } from "@vexcms/core"

import { link, paragraph } from "~/lib/richTextNodes"

import { BLOCK_SLUG_FAQ } from "../constants"

export const faqBlock = defineBlock({
  slug: BLOCK_SLUG_FAQ,
  label: "FAQ",
  fields: {
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Frequently asked questions",
    }),
    supportLink: text({
      label: "Support Link",
      defaultValue: "https://github.com/VexCMS/vex/issues",
      description: "URL the support link points to. Leave blank to hide the link.",
    }),
    supportLabel: text({
      label: "Support Label",
      defaultValue: "Open an issue →",
      description: "Visible text of the support link, including any trailing arrow.",
    }),
    items: array({
      label: "FAQ Items",
      required: true,
      items: group({
        label: "Question",
        fields: {
          question: text({ label: "Question", required: true }),
          answer: richtext({ label: "Answer", required: true }),
        },
      }),
      defaultValue: [
        {
          question: "What is VexCMS?",
          answer: [
            paragraph(
              "A headless content management system that runs inside your Convex backend. You define collections in TypeScript. Vex generates the Convex schema and types and exports typed read and write functions, giving you and your team a real-time data management solution."
            ),
          ],
        },
        {
          question: "How is this different from other headless CMS platforms?",
          answer: [
            paragraph(
              "If you build on Convex, other headless CMSs keep your content in a second database, so that content loses Convex's real-time updates and scaling. Vex keeps your content with your application data. Convex is the database and your schema is code. Every read is a live subscription, not a request."
            ),
          ],
        },
        {
          question: "Does it generate my queries?",
          answer: [
            paragraph(
              "No. vex dev generates the Convex schema, the TypeScript types, and the Zod validators. You write your own queries and mutations and call the ",
              link({ url: "https://docs.vexcms.dev/guides/local-api/", text: "Local API" }),
              " (find, get, create, update, remove) inside them. Vex only steps into a query when access control is on: then the Local API returns only the documents the caller is allowed to read, and rejects writes they aren't allowed to make."
            ),
          ],
        },
        {
          question: "Do I need to know Convex?",
          answer: [
            paragraph(
              "It helps, and it pays off. Everything you learn about Convex applies to your app, not to a CMS abstraction. Day to day, you write field definitions and the CLI does the rest."
            ),
          ],
        },
        {
          question: "Who builds Vex?",
          answer: [
            paragraph(
              "VexCMS is built and maintained by one developer, @ianyimi, in their free time. New issues are triaged within a week; how fast a fix lands depends on its severity and on sponsorship. ",
              link({ url: "https://github.com/sponsors/ianyimi", text: "Sponsoring" }),
              " buys more of that time, which goes to bug fixes first and then the free roadmap."
            ),
          ],
        },
      ],
    }),
  },
  admin: {
    icon: "CircleQuestionMark",
  },
})
