import { array, defineBlock, group, select, text } from "@vexcms/core"

import { BLOCK_SLUG_ROADMAP } from "../constants"

export const roadmapBlock = defineBlock({
  slug: BLOCK_SLUG_ROADMAP,
  label: "Roadmap",
  fields: {
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Roadmap",
    }),
    subheading: text({
      label: "Subheading",
      defaultValue:
        "What's shipped and what's coming next.",
    }),
    items: array({
      label: "Roadmap Items",
      required: true,
      items: group({
        label: "Roadmap Item",
        fields: {
          feature: text({ label: "Feature Name", required: true }),
          description: text({ label: "Description" }),
          status: select({
            label: "Status",
            required: true,
            options: [
              { label: "Shipped", value: "shipped" },
              { label: "In progress", value: "in-progress" },
              { label: "Planned", value: "planned" },
              { label: "Exploring", value: "exploring" },
              { label: "Future", value: "future" },
            ],
            defaultValue: ["shipped"],
          }),
        },
      }),
      defaultValue: [
        {
          feature: "20 field types",
          description:
            "text, url, color, number, checkbox, date, select, relationship, array, group, blocks, upload, richtext, json, email, textarea, keyValue, bytes, variant, and commitTs.",
          status: "shipped",
        },
        {
          feature: "Convex schema codegen",
          description:
            "vex dev / vex generate write your Convex schema, TypeScript types, and Zod validators from defineCollection() — no hand-written schema.ts.",
          status: "shipped",
        },
        {
          feature: "Real-time admin panel",
          description:
            "DataTable with pagination, live totalDocs, and bulk operations — every list view is a Convex subscription.",
          status: "shipped",
        },
        {
          feature: "Media library",
          description:
            "Convex file storage adapter with a searchable, paginated media picker built into every upload field.",
          status: "shipped",
        },
        {
          feature: "RBAC & access control",
          description:
            "Document-level access rules with withIndex ranges and where predicates applied inside the query itself, per-call access.action/bypass overrides, and an anonRole fallback for public reads.",
          status: "shipped",
        },
        {
          feature: "Custom theme system",
          description:
            "Database-driven themes with light/dark mode, 32 shadcn tokens per mode, and OKLCH colors. Changes apply live, without a page reload.",
          status: "shipped",
        },
        {
          feature: "Better Auth integration",
          description:
            "Email/password and OAuth out of the box, with organizations and API keys as opt-in plugins.",
          status: "shipped",
        },
        {
          feature: "CLI & scaffolder",
          description:
            "vex dev, vex generate, and create-vexcms, which scaffolds a bare project or a full marketing-site template.",
          status: "shipped",
        },
        {
          feature: "Live preview",
          description:
            "Unsaved form state, streamed onto your real route — the preview is your production page, not a parallel render path. Collections and globals alike, with the preview URL declared centrally or per collection, and resolvable on the server when the path lives in the database. Origin-allowlisted and gated per request.",
          status: "shipped",
        },
        {
          feature: "Versioning & drafts",
          description: "Draft/publish workflow with autosave, version history, restore, and unpublish.",
          status: "shipped",
        },
        {
          feature: "Lifecycle hooks & validation",
          description:
            "beforeChange/beforeDelete and afterChange/afterDelete, plus an async validate() that receives a ctx typed to your own data model — min and max are enforced on every write, not only in the admin form.",
          status: "shipped",
        },
        {
          feature: "Conditional fields, tabs & layout fields",
          description:
            "admin.condition shows or hides any field on the client and server. tabs, collapsible, row, and ui organize and extend the edit form.",
          status: "shipped",
        },
        {
          feature: "Input masks & admin extension points",
          description:
            "admin.mask with project-wide defaults for text, email, number, and url. Experimental component overrides and action-menu contributions for custom admin UI.",
          status: "shipped",
        },
        {
          feature: "Field input consistency pass",
          description:
            "Touch-ups across field inputs — relationship, upload, array, and blocks — for consistent interaction patterns in the admin panel.",
          status: "shipped",
        },
        {
          feature: "List views",
          description:
            "Search, sort, filter builder, pinned and resizable columns, page size, and local or shared saved views — all URL-driven and server-prerendered.",
          status: "shipped",
        },
        {
          feature: "Team management & API keys",
          description: "Invite users, assign roles, and issue scoped read-only API tokens for external integrations.",
          status: "planned",
        },
      ],
    }),
  },
  admin: {
    icon: "Map",
  },
})
