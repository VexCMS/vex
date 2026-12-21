import { array, defineBlock, group, row, text, textarea } from "@vexcms/core"

import { code, paragraph } from "~/lib/richTextNodes"
import { channelField, checklistIconField, procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_CONFIG_LEDGER } from "../constants"

export const configLedgerBlock = defineBlock({
  slug: BLOCK_SLUG_CONFIG_LEDGER,
  label: "Config Ledger",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Your config" }),
        procLabelRight: procLabelRightField(),
      },
    }),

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
    caption: text({
      label: "Reel Caption",
      description: "Screen-reader caption for the Local API reel.",
      required: true,
      defaultValue:
        "A Convex query that calls the Local API, then its live result. An editor saves, and the new result is pushed to the page.",
    }),
    channelLocal: { ...channelField({ defaultValue: "CH 06" }), label: "Local Write Channel" },
    channelResult: { ...channelField({ defaultValue: "CH 07" }), label: "Live Result Channel" },
    moreLabel: text({
      label: "More Label",
      description: "Text link below the checklist, e.g. \"Explore Features\".",
      defaultValue: "Explore Features",
    }),
    moreHref: text({ label: "More Href", defaultValue: "/features" }),
    rows: array({
      label: "Rows",
      required: true,
      items: group({
        label: "Row",
        fields: {
          icon: checklistIconField({ defaultValue: "Braces", required: true }),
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
          icon: "Braces",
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
              code({ text: "src/vex/api.ts" }),
              " with ",
              code({ text: "vexServerApi()" }),
              ", and called inside your own Convex functions."
            ),
          ],
          code: 'import { find } from "~/vex/api"\nawait find({ ctx, collection: "posts" })',
          linkLabel: "Local API docs",
          linkHref: "https://docs.vexcms.dev/guides/local-api/",
        },
        {
          icon: "Blocks",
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
          icon: "KeyRound",
          title: "An admin you can hand over",
          description: [paragraph("A route in your own app, behind your own auth.")],
          code: "app/(vexcms)/admin/[[...path]]/page.tsx",
        },
        {
          icon: "GitBranch",
          title: "Drafts & live preview",
          description: [paragraph("Publish promotes a draft. Autosave never touches what is live.")],
        },
      ],
    }),
    ...sectionFields(),
  },
  admin: {
    icon: "FileCode",
  },
})
