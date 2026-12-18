import { array, defineBlock, group, text, upload } from "@vexcms/core"

import { TABLE_SLUG_IMAGES } from "~/db/constants"

import { BLOCK_SLUG_FOOTER } from "../constants"

export const footerBlock = defineBlock({
  slug: BLOCK_SLUG_FOOTER,
  label: "Footer",
  fields: {
    logoText: text({
      label: "Logo Text",
      defaultValue: "VexCMS",
    }),
    logoImage: upload({
      label: "Logo Image",
      to: TABLE_SLUG_IMAGES,
    }),
    tagline: text({
      label: "Tagline",
      description: "Line under the logo in the brand column",
      defaultValue: "The content backend for everything Convex.",
    }),
    copyright: text({
      label: "Copyright Text",
      defaultValue: "VexCMS. All rights reserved.",
    }),
    links: array({
      label: "Links",
      items: group({
        label: "Link",
        fields: {
          label: text({ label: "Label", required: true }),
          href: text({ label: "Link", required: true }),
        },
      }),
      defaultValue: [
        { label: "Features", href: "/features" },
        { label: "Roadmap", href: "/roadmap" },
        { label: "Documentation", href: "https://docs.vexcms.dev" },
        { label: "GitHub", href: "https://github.com/VexCMS/vex" },
        { label: "npm", href: "https://www.npmjs.com/package/@vexcms/core" },
        { label: "Convex", href: "https://convex.dev" },
      ],
    }),
    groups: array({
      label: "Groups",
      items: group({
        label: "Group",
        fields: {
          title: text({ label: "Title", required: true }),
          links: array({
            label: "Links",
            items: group({
              label: "Link",
              fields: {
                label: text({ label: "Label", required: true }),
                href: text({ label: "Link", required: true }),
              },
            }),
          }),
        },
      }),
      description: "Replaces the flat `links` list below 768px with one dropdown per group",
      defaultValue: [],
    }),
    socialLinks: array({
      label: "Social Links",
      items: group({
        label: "Social Link",
        fields: {
          platform: text({ label: "Platform", required: true }),
          href: text({ label: "URL", required: true }),
          icon: text({
            label: "Icon",
            description: "Lucide icon name",
          }),
        },
      }),
      defaultValue: [
        { platform: "GitHub", href: "https://github.com/VexCMS/vex", icon: "Github" },
      ],
    }),
  },
  admin: {
    icon: "PanelBottom",
  },
})
