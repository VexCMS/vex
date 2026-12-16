import { array, defineBlock, group, select, text } from "@vexcms/core"

import { code, paragraph } from "~/lib/richTextNodes"
import { inlineRichtext } from "~/vexcms/fields/inlineRichtext"
import { sectionFields } from "~/vexcms/fields/sectionFields"

import { BLOCK_SLUG_ACCESS_SPLIT } from "../constants"

/**
 * AccessSplit — the Features page's "Access control" section: the reversed
 * `split rev` layout (code window on the left, copy on the right), with a
 * ruled bullet list whose definitions can carry inline code, same as the
 * lead. Kept separate from `Split` because its bullets need
 * `inlineRichtext` (an inline mark around `"*": false`, `anonRole`, etc.)
 * where `Split`'s bullet text is plain.
 */
export const accessSplitBlock = defineBlock({
  slug: BLOCK_SLUG_ACCESS_SPLIT,
  label: "Access Split",
  fields: {
    eyebrow: text({ label: "Eyebrow", defaultValue: "Access control" }),
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Every call returns only what the caller may see.",
    }),
    lead: inlineRichtext({
      label: "Lead",
      required: true,
      defaultValue: [
        paragraph(
          "Access rules live in your config. The Local API enforces them on every ",
          code({ text: "find" }),
          ", ",
          code({ text: "get" }),
          ", ",
          code({ text: "create" }),
          ", ",
          code({ text: "update" }),
          " and ",
          code({ text: "remove" }),
          ", so a caller only ever gets what they are allowed to see. Where a rule names an index range, the narrowing happens in the database too."
        ),
      ],
    }),
    bullets: array({
      label: "Bullets",
      items: group({
        label: "Bullet",
        fields: {
          label: text({ label: "Label", required: true }),
          text: inlineRichtext({ label: "Text", required: true }),
        },
      }),
      defaultValue: [
        {
          label: "Granular",
          text: [paragraph("Per collection, operation, document and field.")],
        },
        {
          label: "Deny by default",
          text: [paragraph(code({ text: '"*": false' }), " until a rule grants access.")],
        },
        {
          label: "Anonymous role",
          text: [paragraph(code({ text: "anonRole" }), " lets public pages read without a session.")],
        },
        {
          label: "Read-only admin",
          text: [
            paragraph(
              code({ text: "adminPanel: { access: true }" }),
              " lets a visitor browse the admin read-only, which is how this site's Admin button works."
            ),
          ],
        },
      ],
    }),
    code: text({
      label: "Code",
      required: true,
      defaultValue: [
        "export const access = defineAccess({",
        '  roles: ["admin", "editor", "guest"] as const,',
        '  anonRole: "guest",',
        "  resources: [posts],",
        '  userCollectionSlug: "users",',
        '  userRolesField: "roles",',
        "  permissions: {",
        '    admin: { "*": true },',
        '    guest: {',
        '      "*": false,',
        "      posts: {",
        "        read: {",
        "          withIndex: {",
        '            name: "by_status",',
        '            range: (q) => q.eq("status", "published"),',
        "          },",
        "        },",
        "      },",
        "      adminPanel: { access: true },",
        "    },",
        "  },",
        "})",
      ].join("\n"),
    }),
    codeFilename: text({ label: "Code Filename", defaultValue: "src/vexcms/access.ts" }),
    codeLanguage: select({
      label: "Code Language",
      options: [
        { label: "TypeScript", value: "ts" },
        { label: "TSX", value: "tsx" },
        { label: "Shell", value: "bash" },
        { label: "JSON", value: "json" },
      ],
      defaultValue: ["ts"],
    }),
    ...sectionFields(),
  },
  admin: {
    icon: "ShieldCheck",
  },
})
