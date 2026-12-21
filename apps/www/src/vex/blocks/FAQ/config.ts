import { array, defineBlock, group, richtext, row, text } from "@vexcms/core"

import { code, link, paragraph } from "~/lib/richTextNodes"
import { procLabelField, procLabelRightField } from "~/vex/fields/console"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_FAQ } from "../constants"

export const faqBlock = defineBlock({
  slug: BLOCK_SLUG_FAQ,
  label: "FAQ",
  fields: {
    ...sectionFields(),
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Questions" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Questions we keep getting.",
    }),
    supportLink: text({
      label: "Support Link",
      defaultValue: "https://github.com/VexCMS/vex/discussions",
      description: "URL the support link points to. Leave blank to hide the link.",
    }),
    supportLabel: text({
      label: "Support Label",
      defaultValue: "Open a discussion →",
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
              "A headless content management system that runs inside your Convex backend. You define collections in TypeScript and write your own functions; Vex generates the schema and types and gives you and your team a real-time data management solution."
            ),
          ],
        },
        {
          question: "How is this different from other headless CMS platforms?",
          answer: [
            paragraph(
              "If you're building on Convex, every other option requires a separate backend to hold your content, forcing that content to give up Convex's real-time and scaling benefits. Vex keeps your content with your application data. Convex is the backend and your schema is code. Every read is a live subscription, not a request."
            ),
          ],
        },
        {
          question: "Does it generate my queries?",
          answer: [
            paragraph(
              "No. You write your own Convex functions and call the Local API inside them. The only time Vex shapes a result is access control: when it's enabled, a call returns only what the calling user is permitted to see."
            ),
          ],
        },
        {
          question: "I already use Payload. Why would I switch?",
          answer: [
            paragraph(
              "For Convex: a backend platform that scales with your users, with live queries and transactions and no server or cache to run. The familiar config is the footnote. Collections, globals, blocks and access rules carry over; see ",
              link({ url: "/features#comparison", text: "the comparison" }),
              " for more."
            ),
          ],
        },
        {
          question: "Is it production ready?",
          answer: [
            paragraph(
              "Not yet, but close. Lifecycle hooks with server-side validation, live preview, versioning and drafts, the richtext, json, email and textarea fields, the edit- and list-view overhauls and the responsive pass have all landed. ",
              link({ url: "/roadmap", text: "Roadmap" })
            ),
          ],
        },
        {
          question: "Which frameworks does it support?",
          answer: [
            paragraph(
              "The data layer works with any Convex client. The admin panel is Next.js today, through ",
              code({ text: "@vexcms/next" }),
              " and ",
              code({ text: "@vexcms/react" }),
              ". A TanStack Start adapter is on the roadmap. Vote for it in ",
              link({ url: "https://github.com/VexCMS/vex/discussions/97", text: "the feature discussion" }),
              " to move it up the list."
            ),
          ],
        },
        {
          question: "Who builds VexCMS?",
          answer: [
            paragraph(
              "Vex is built and maintained by one developer, @ianyimi, in their free time. New issues are triaged within a week. Sponsorship buys more of that time, going to bug fixes first and then the roadmap."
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
