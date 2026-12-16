import { array, defineBlock, group, text, textarea } from "@vexcms/core"

import { code, paragraph } from "~/lib/richTextNodes"
import { inlineRichtext } from "~/vexcms/fields/inlineRichtext"
import { sectionFields } from "~/vexcms/fields/sectionFields"

import { BLOCK_SLUG_CONFIG_LEDGER } from "../constants"

export const configLedgerBlock = defineBlock({
  slug: BLOCK_SLUG_CONFIG_LEDGER,
  label: "Config Ledger",
  fields: {
    eyebrow: text({ label: "Eyebrow", defaultValue: "Your config" }),
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "One config. Your entire backend.",
    }),
    lead: inlineRichtext({
      label: "Lead",
      required: true,
      defaultValue: [
        paragraph(
          code({ text: "vex.config.ts" }),
          " is the only place you write your content model. Vex maintains the Convex tables, Zod validators, admin forms, and TypeScript types from your config."
        ),
      ],
    }),
    columnHeading: text({
      label: "Column Heading",
      required: true,
      defaultValue: "What you call from your app",
    }),
    columnTag: text({
      label: "Column Tag",
      description: "Right-aligned mono note on the ledger column head, e.g. a package name.",
      defaultValue: "@vexcms/core",
    }),
    rows: array({
      label: "Rows",
      required: true,
      items: group({
        label: "Row",
        fields: {
          title: text({ label: "Title", required: true }),
          description: inlineRichtext({ label: "Description", required: true }),
          code: textarea({
            label: "Code",
            description: "Optional proof in mono, one or more lines of real user code.",
          }),
          linkLabel: text({ label: "Link Label" }),
          linkHref: text({ label: "Link Href" }),
        },
      }),
      defaultValue: [
        {
          title: "The Local API",
          description: [
            paragraph(
              code({ text: "find" }),
              ", ",
              code({ text: "get" }),
              ", ",
              code({ text: "create" }),
              ", ",
              code({ text: "update" }),
              " and ",
              code({ text: "remove" }),
              ", created once in ",
              code({ text: "src/vexcms/api.ts" }),
              " with ",
              code({ text: "vexServerApi()" }),
              ", and called inside your own Convex functions."
            ),
          ],
          code: 'import { find } from "~/vexcms/api"\nawait find({ ctx, collection: "posts" })',
          linkLabel: "Local API docs",
          linkHref: "https://docs.vexcms.dev/guides/local-api/",
        },
        {
          title: "Pages from typed blocks",
          description: [
            paragraph(
              "A ",
              code({ text: "blocks" }),
              " field is a discriminated union: one config and one renderer per block."
            ),
          ],
          code: "PageBlock = Hero | LiveDemo | FAQ | CTA",
        },
        {
          title: "An admin you can hand over",
          description: [paragraph("A route in your own app, behind your own auth.")],
          code: "app/(vexcms)/admin/[[...path]]/page.tsx",
        },
        {
          title: "Drafts & live preview",
          description: [
            paragraph("Publish promotes a draft. Autosave never touches what is live."),
          ],
        },
      ],
    }),
    ...sectionFields(),
  },
  admin: {
    icon: "FileCode",
  },
})
