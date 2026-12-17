import { defineBlock, text } from "@vexcms/core"

import { paragraph } from "~/lib/richTextNodes"
import { procLabelField } from "~/vexcms/fields/console"
import { inlineRichtext } from "~/vexcms/fields/inlineRichtext"

import { BLOCK_SLUG_PAGE_HERO } from "../constants"

export const pageHeroBlock = defineBlock({
  slug: BLOCK_SLUG_PAGE_HERO,
  label: "Page Hero",
  fields: {
    procLabel: procLabelField({ required: true, defaultValue: "Features" }),
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Everything you get from one config.",
    }),
    lead: inlineRichtext({
      label: "Lead",
      description: "Lead paragraph. Inline code and link marks only.",
      defaultValue: [
        paragraph(
          "The Convex tables, the collection types, the Zod validators, the admin forms, the access rules, and the Local API that enforces them. Written once, in TypeScript."
        ),
      ],
    }),
    statusChip: text({
      label: "Status Chip",
      description:
        'Optional live chip, e.g. "Live · edited {updatedAt}". The literal token `{updatedAt}` fills from this page\'s own last-saved time.',
    }),
    primaryCtaLabel: text({
      label: "Primary CTA Label",
    }),
    primaryCtaHref: text({
      label: "Primary CTA Link",
    }),
    secondaryCtaLabel: text({
      label: "Secondary CTA Label",
    }),
    secondaryCtaHref: text({
      label: "Secondary CTA Link",
    }),
  },
  admin: {
    icon: "PanelTop",
  },
})
