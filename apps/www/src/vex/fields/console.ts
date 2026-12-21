import { select, text } from "@vexcms/core"

/**
 * Every Lucide icon a checklist row can carry — Decision 4's "validated
 * Lucide name list". `checklistIconField()`'s `select` options come straight
 * from this; `console.test.ts` checks every name is a real `lucide-react`
 * export, so a typo here fails CI instead of rendering a blank icon.
 *
 * The first twelve are PROMPT Part D.5's exact mapping (The Local API →
 * `Braces`, … Read-only admin → `Eye`); the rest are common extras for
 * checklists this spec doesn't enumerate (Roadmap, Founding, Services).
 */
export const LUCIDE_CHECKLIST_ICONS = [
  "Braces",
  "Blocks",
  "KeyRound",
  "GitBranch",
  "Activity",
  "Users",
  "Palette",
  "Route",
  "Layers",
  "ShieldX",
  "UserRound",
  "Eye",
  "Lock",
  "Zap",
  "Database",
  "FileCode",
  "Globe",
  "Sparkles",
  "Check",
  "ShieldCheck",
  "Clock",
  "Webhook",
] as const

export type LucideChecklistIcon = (typeof LUCIDE_CHECKLIST_ICONS)[number]

/**
 * The CH tag on a panel-rendering block — `ChannelTag`. Stores the full
 * displayed text (e.g. `"CH 04"`), not a bare number: channels aren't
 * computed/sequential like PROC numbers are.
 */
export function channelField(props?: { defaultValue?: string }) {
  return text({
    label: "Channel",
    description: 'CH tag shown on this panel\'s chrome, e.g. "CH 04".',
    defaultValue: props?.defaultValue,
  })
}

/**
 * A checklist row's icon — `Checklist`'s per-row Lucide icon, replacing the
 * old tick box. Options are generated from, and so always match,
 * `LUCIDE_CHECKLIST_ICONS`.
 */
export function checklistIconField(props?: { defaultValue?: LucideChecklistIcon; required?: boolean }) {
  return select({
    label: "Icon",
    description: "The Lucide icon this point's row renders.",
    required: props?.required,
    options: LUCIDE_CHECKLIST_ICONS.map((name) => ({ label: name, value: name })),
    defaultValue: props?.defaultValue ? [props.defaultValue] : undefined,
  })
}

/**
 * The PROC label every Control Room section carries instead of an eyebrow
 * — `ProcHeader`'s `.pt`. Migrated from the old `eyebrow` field 1:1: same
 * text field, new name.
 */
export function procLabelField(props?: { defaultValue?: string; required?: boolean }) {
  return text({
    label: "Procedure Label",
    description: 'Short label after the PROC number, e.g. "Your config". Replaces the old eyebrow.',
    required: props?.required,
    defaultValue: props?.defaultValue,
  })
}

/**
 * Right-aligned text at the far end of a `ProcHeader` line — a version tag
 * ("0.1.0-alpha.46") or a procedure count ("6 procedures"). Optional: most
 * sections compute or omit this; set it to override that default (e.g. to
 * hand-bump the alpha version string at release time) without touching code.
 */
export function procLabelRightField(props?: { defaultValue?: string }) {
  return text({
    label: "Procedure Label (right)",
    description: 'Right-aligned text at the end of the PROC header line, e.g. "0.1.0-alpha.46". Optional.',
    defaultValue: props?.defaultValue,
  })
}
