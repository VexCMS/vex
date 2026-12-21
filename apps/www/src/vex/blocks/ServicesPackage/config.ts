import { array, defineBlock, group, row, text, textarea } from "@vexcms/core"

import { channelField, checklistIconField, procLabelField, procLabelRightField } from "~/vex/fields/console"
import { sectionFields } from "~/vex/fields/sectionFields"

import { BLOCK_SLUG_SERVICES_PACKAGE } from "../constants"

export const servicesPackageBlock = defineBlock({
  slug: BLOCK_SLUG_SERVICES_PACKAGE,
  label: "Services Package",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "A fixed-price starting point" }),
        procLabelRight: procLabelRightField(),
      },
    }),
    heading: text({ label: "Heading", required: true, defaultValue: "A marketing site at a fixed price" }),
    channel: channelField({ defaultValue: "CH 05" }),
    packageEyebrow: text({ label: "Package Eyebrow", required: true, defaultValue: "Marketing site" }),
    price: text({ label: "Price", required: true, defaultValue: "$6,500" }),
    priceUnit: text({ label: "Price Unit", defaultValue: "fixed" }),
    note: textarea({
      label: "Note",
      defaultValue:
        "Fixed price, for about 30 hours of work. Work beyond that scope, such as extra pages, custom integrations or anything outside the template, is quoted at $150–175 an hour before it starts.",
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
      defaultValue: [{ label: "Start a project", href: "mailto:agency@vexcms.dev" }],
    }),
    includedHeading: text({ label: "Included Heading", defaultValue: "What's in it" }),
    included: array({
      label: "Included Items",
      items: group({
        label: "Item",
        fields: {
          label: text({ label: "Label", required: true }),
          icon: checklistIconField({ defaultValue: "Check" }),
        },
      }),
      defaultValue: [
        { label: "Schema design" },
        { label: "Collections for pages, blocks and media" },
        { label: "A themed Next.js frontend" },
        { label: "Your content, seeded" },
        { label: "Handed over to you" },
      ],
    }),
    paymentHeading: text({ label: "Payment Heading", defaultValue: "How do payment and sign-off work?" }),
    paymentSteps: array({
      label: "Payment Steps",
      items: group({
        label: "Step",
        fields: {
          text: textarea({ label: "Text", required: true }),
        },
      }),
      defaultValue: [
        { text: "50% when the agreement is signed, 50% on delivery." },
        {
          text: "After delivery you have 10 business days to sign off. If you haven't by then, the build counts as accepted.",
        },
        {
          // LAWYER REVIEW: services payment and auto-acceptance
          text: "Invoices come directly from VexCMS LLC through Stripe. Services aren't sold through Paddle and Paddle's terms don't apply to them; the agreement we sign governs the project.",
        },
      ],
    }),
    alsoHeading: text({
      label: "Also Heading",
      defaultValue: "Everything else is quoted after a conversation",
    }),
    also: array({
      label: "Also Items",
      items: group({
        label: "Item",
        fields: {
          label: text({ label: "Label", required: true }),
          tag: text({ label: "Tag", required: true }),
        },
      }),
      defaultValue: [
        { label: "Internal tools", tag: "quoted" },
        { label: "Migrations from Payload", tag: "quoted" },
        { label: "Vex on an existing Convex app", tag: "quoted" },
        { label: "Paid feature development", tag: "hourly" },
      ],
    }),
    ...sectionFields(),
  },
  admin: {
    icon: "PackageCheck",
  },
})
