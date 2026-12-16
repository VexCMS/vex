import { array, defineBlock, group, text } from "@vexcms/core"

import { paragraph } from "~/lib/richTextNodes"
import { inlineRichtext } from "~/vexcms/fields/inlineRichtext"

/**
 * `home_hero` — the landing page's hero, demo and facts row as ONE block:
 * all three live inside a single `<section class="hero">` in the design
 * (`design/redesign.js`'s `heroFull()` + `pipeline()`), sharing one shader
 * background and one spacing scale that a generic `SectionShell` can't
 * reproduce. Fields hold only visible copy — the demo's own fixed `posts`
 * collection (field source lines, generated schema, sample document) lives
 * in `pipelineData.ts`, not here.
 *
 * `slug` is the literal `"home_hero"`, not an import from `../constants` —
 * this block owns no file in `blocks/constants.ts`; the lead adds
 * `BLOCK_SLUG_HOME_HERO` there to match.
 */
export const homeHeroBlock = defineBlock({
  slug: "home_hero",
  label: "Home Hero",
  fields: {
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
      defaultValue: "The content backend for everything Convex.",
    }),
    lead: inlineRichtext({
      label: "Lead",
      description: "Inline code and link marks only — no headings, no lists.",
      defaultValue: [
        paragraph(
          "Define your collections in TypeScript. Vex generates the Convex schema and collection types. The Local API in the core package keeps every read and write fully typed. You and your clients get a real-time admin panel. No API layer. No second database."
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
      description: "The 2×2 (mobile) / 4-across (desktop) row under the demo.",
      items: group({
        label: "Fact",
        fields: {
          value: text({ label: "Value", required: true }),
          label: text({ label: "Label", required: true }),
        },
      }),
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
      label: "Demo — Status (Lap Done)",
      description: "Status bar text while the finished file holds before the loop rewinds.",
      defaultValue: "Every field is saved. Rewinding…",
    }),
  },
  admin: {
    icon: "Sparkles",
  },
})
