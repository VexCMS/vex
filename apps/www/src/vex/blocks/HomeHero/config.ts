import { array, defineBlock, group, row, text } from "@vexcms/core"

import { paragraph } from "~/lib/richTextNodes"
import { channelField, procLabelField, procLabelRightField } from "~/vex/fields/console"
import { inlineRichtext } from "~/vex/fields/inlineRichtext"

import { DEFAULT_DEMO_CAPTION } from "./pipelineData"

/**
 * `home_hero` — PROC 00 Overview: the pill/heading/lead/CTAs/install, the
 * wall (the config → schema → admin pipeline demo, the `vex dev` terminal
 * and the readout), and the home rail's fact fields, as ONE block — all of
 * it lives inside `crHome()`'s single `<section class="crh">` in the
 * design (`design/reference/redesign.js`), sharing one spacing scale a
 * generic `SectionShell` can't reproduce. Fields hold only visible copy —
 * the demo's own fixed `posts` collection (field source lines, generated
 * schema, sample document) lives in `pipelineData.ts`, not here; the PROC
 * number, the version/procedure-count meta, the terminal's CLI lines and
 * the readout's counts are all computed in `index.tsx`.
 *
 * `slug` is the literal `"home_hero"`, not an import from `../constants` —
 * this block owns no file in `blocks/constants.ts`; the lead adds
 * `BLOCK_SLUG_HOME_HERO` there to match.
 */
export const homeHeroBlock = defineBlock({
  slug: "home_hero",
  label: "Home Hero",
  fields: {
    procLabelRow: row({
      fields: {
        procLabel: procLabelField({ defaultValue: "Overview" }),
        procLabelRight: procLabelRightField(),
      },
    }),

    pillText: text({
      label: "Pill Text",
      defaultValue: "Public alpha — now on npm",
    }),
    pillHref: text({
      label: "Pill Link",
      defaultValue: "https://www.npmjs.com/package/@vexcms/core",
      description: "Optional. Without it the pill renders as plain text, not a link.",
    }),
    heading: text({
      label: "Heading",
      required: true,
      defaultValue: "Mission control for your content.",
    }),
    lead: inlineRichtext({
      label: "Lead",
      description: "Inline code and link marks only — no headings, no lists.",
      defaultValue: [
        paragraph(
          "Define your collections in TypeScript. Vex generates the Convex schema and collection types. The Local API in the core package keeps every read and write fully typed. You and your clients get a real-time admin panel. No API layer. No separate backend."
        ),
      ],
    }),
    primaryCtaLabel: text({ label: "Primary CTA Label", defaultValue: "Get started" }),
    primaryCtaHref: text({
      label: "Primary CTA Link",
      defaultValue: "https://docs.vexcms.dev/guides/quickstart/",
    }),
    secondaryCtaLabel: text({ label: "Secondary CTA Label", defaultValue: "View on GitHub" }),
    secondaryCtaHref: text({ label: "Secondary CTA Link", defaultValue: "https://github.com/VexCMS/vex" }),
    installCommand: text({
      label: "Install Command",
      defaultValue: "pnpm create vexcms@alpha",
      description: "Renders a copy-to-clipboard command row under the CTAs.",
    }),
    facts: array({
      label: "Facts",
      required: true,
      description: "The home rail's own facts (20 field types, 8 npm packages, 0 API layers to run, Apache-2.0 core licence) — shown in the telemetry rail above the hero from `md` on.",
      items: group({
        label: "Fact",
        fields: {
          value: text({ label: "Value", required: true }),
          label: text({ label: "Label", required: true }),
        },
      }),
    }),
    demoCaption: text({
      label: "Demo — Screen-reader Caption",
      description: "The pipeline demo's accessible description (its figcaption) — describe the loop, the hold/pause and that the admin form is live and resizable panes exist, not just its visuals.",
      defaultValue: DEFAULT_DEMO_CAPTION,
    }),
    demoAdminTitle: text({
      label: "Demo — Admin Collection Label",
      description:
        'Singular label for the demo\'s fictional collection, used as "Edit {label} - …" in its Admin pane.',
      defaultValue: "Post",
    }),
    demoAdminPreview: text({
      label: "Demo — Admin Preview Chip",
      defaultValue: "Live preview",
    }),
    demoStatusIdle: text({
      label: "Demo — Status (Idle)",
      description: "Status bar text before playback starts (and under reduced motion).",
      defaultValue: "regenerated in 38 ms · 6 fields",
    }),
    demoStatusDone: text({
      label: "Demo — Status (Holding)",
      description: "Status bar text while the finished file holds before the loop rewinds.",
      defaultValue: "Every field is saved.",
    }),
    terminalChannel: channelField({ defaultValue: "CH 04" }),
    readoutChannel: channelField({ defaultValue: "CH 05" }),
  },
  admin: {
    icon: "Sparkles",
  },
})
