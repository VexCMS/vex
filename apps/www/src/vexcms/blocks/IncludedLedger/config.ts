import { array, defineBlock, group, text, textarea } from "@vexcms/core"

import { code, paragraph } from "~/lib/richTextNodes"
import { inlineRichtext } from "~/vexcms/fields/inlineRichtext"
import { sectionFields } from "~/vexcms/fields/sectionFields"

import { BLOCK_SLUG_INCLUDED_LEDGER } from "../constants"

export const includedLedgerBlock = defineBlock({
  slug: BLOCK_SLUG_INCLUDED_LEDGER,
  label: "Included Ledger",
  fields: {
    eyebrow: text({ label: "Eyebrow", defaultValue: "Everything else" }),
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "What's included today",
    }),
    lead: inlineRichtext({
      label: "Lead",
      required: true,
      defaultValue: [
        paragraph(
          "Everything below is shipped in the published packages and running in this site's admin panel. Anything still in progress lives on the roadmap."
        ),
      ],
    }),
    groups: array({
      label: "Groups",
      required: true,
      items: group({
        label: "Group",
        fields: {
          title: text({ label: "Title", required: true }),
          tag: text({
            label: "Tag",
            description: "Right-aligned mono note on the group's column head, e.g. a package name.",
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
              },
            }),
          }),
        },
      }),
      defaultValue: [
        {
          title: "Content model",
          rows: [
            {
              title: "Schema & type generation",
              description: [
                paragraph(
                  code({ text: "vex generate" }),
                  " and ",
                  code({ text: "vex dev" }),
                  " write ",
                  code({ text: "convex/vex.schema.ts" }),
                  ", your collection types and Zod validators from ",
                  code({ text: "defineCollection" }),
                  "."
                ),
              ],
            },
            {
              title: "Globals",
              description: [
                paragraph(
                  code({ text: "defineGlobal" }),
                  " singletons for site settings, headers and footers, with the same fields, forms and access rules as a collection."
                ),
              ],
              code: 'defineGlobal({ slug: "siteSettings", … })',
            },
            {
              title: "Lifecycle hooks",
              description: [
                paragraph(
                  code({ text: "beforeChange" }),
                  " and ",
                  code({ text: "afterChange" }),
                  ", plus an async ",
                  code({ text: "validate()" }),
                  " typed to your data model."
                ),
              ],
            },
          ],
        },
        {
          title: "Admin",
          rows: [
            {
              title: "Media library",
              description: [
                paragraph("A searchable, paginated picker over Convex file storage, anywhere a document takes an image."),
              ],
            },
            {
              title: "Database-driven themes",
              description: [
                paragraph("32 shadcn tokens per mode, stored as OKLCH and applied on first paint. Every open tab follows."),
              ],
            },
            {
              title: "Versioning & drafts",
              description: [
                paragraph("Reads return the published document; prior versions restore from the edit view."),
              ],
            },
          ],
        },
        {
          title: "Delivery",
          rows: [
            {
              title: "SEO & prerendering",
              description: [
                paragraph(
                  code({ text: "vexMetadata" }),
                  ", ",
                  code({ text: "vexStaticParams" }),
                  ", ",
                  code({ text: "createVexSitemap" }),
                  " and ",
                  code({ text: "createVexRobots" }),
                  " for the public side."
                ),
              ],
            },
            {
              title: "Purge on save",
              description: [
                paragraph("A revalidate route drops the cached page when an editor hits save."),
              ],
            },
            {
              title: "A test kit",
              description: [
                paragraph(
                  code({ text: "@vexcms/react/testing" }),
                  " exports the suites we run against every field input."
                ),
              ],
              code: 'import { runFieldInputContractSuite } from "@vexcms/react/testing"',
            },
          ],
        },
      ],
    }),
    ...sectionFields(),
  },
  admin: {
    icon: "ListChecks",
  },
})
