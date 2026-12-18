import type { ComponentType, ReactNode, SVGProps } from "react"

import {
  Activity,
  Blocks,
  Braces,
  Check,
  Clock,
  Database,
  Eye,
  FileCode,
  GitBranch,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Palette,
  Route,
  ShieldCheck,
  ShieldX,
  Sparkles,
  UserRound,
  Users,
  Webhook,
  Zap,
} from "lucide-react"
import Link from "next/link"

import { readSelect } from "~/lib/readSelect"
import { cn } from "~/lib/utils"
import { LUCIDE_CHECKLIST_ICONS } from "~/vexcms/fields/console"

export interface ChecklistRow {
  description: ReactNode
  /** Raw `checklistIconField()` value — a `select` always stores an array (`["Braces"]`), so this takes that shape directly instead of making every caller unwrap it first. */
  icon: null | string | string[] | undefined
  /** An optional link under `description`/`proof` — `design/reference/mission-control.css` `.ck .more` (e.g. ConfigLedger's "Local API docs →"). */
  more?: { href: string; label: ReactNode }
  /** An optional code sample under `description` — `design/reference/mission-control.css` `.ck .proof` (e.g. LiveDemo's "Your routes" file paths). */
  proof?: ReactNode
  title: ReactNode
}

type LucideIconComponent = ComponentType<SVGProps<SVGSVGElement>>

/**
 * One entry per {@link LUCIDE_CHECKLIST_ICONS} name, each a real named import
 * above rather than `import * as LucideIcons from "lucide-react"` — the
 * namespace form pulled all 1703 `lucide-react` icon modules into every
 * page's first-load JS (measured: the site bundle budget's own `lucide-react`
 * deny-list check), when a checklist row only ever needs one of these 22.
 * The `satisfies` keeps this exhaustive: adding a name to
 * `LUCIDE_CHECKLIST_ICONS` without a matching import/entry here is a type
 * error, not a silently-missing icon.
 */
const CHECKLIST_ICONS = {
  Activity,
  Blocks,
  Braces,
  Check,
  Clock,
  Database,
  Eye,
  FileCode,
  GitBranch,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Palette,
  Route,
  ShieldCheck,
  ShieldX,
  Sparkles,
  UserRound,
  Users,
  Webhook,
  Zap,
} satisfies Record<(typeof LUCIDE_CHECKLIST_ICONS)[number], LucideIconComponent>

/**
 * The checklist's Lucide icon per row, replacing the old tick box —
 * `design/reference/mission-control.css` `.ck .ic`. Falls back to `Braces`
 * for a row whose stored `icon` fell out of `LUCIDE_CHECKLIST_ICONS` (the
 * select is validated against it, but existing data can predate a removed
 * name) — `CHECKLIST_ICONS`'s own `satisfies` already guarantees every name
 * still in the list maps to a real `lucide-react` import, so that half of
 * the old fallback is now a compile-time guarantee, not a runtime check.
 */
export function Checklist(props: { className?: string; rows: readonly ChecklistRow[]; }) {
  return (
    <ul className={cn("mt-7 border-b border-border", props.className)}>
      {props.rows.map((row, index) => {
        const iconName = readSelect({ fallback: "Braces", options: LUCIDE_CHECKLIST_ICONS, value: row.icon })
        const Icon = CHECKLIST_ICONS[iconName]
        return (
          <li className="grid grid-cols-[18px_minmax(0,1fr)] gap-3.5 border-t border-border py-3.5" key={index}>
            <span aria-hidden className="mt-0.5 grid place-items-start text-foreground">
              <Icon className="size-[17px]" />
            </span>
            <div className="min-w-0">
              <b className="block text-[15px] leading-[1.6] font-medium text-foreground">{row.title}</b>
              <span className="text-[14px] leading-[1.6] text-pretty text-muted-foreground">{row.description}</span>
              {row.proof ? (
                <code className="mt-2 block overflow-x-auto rounded-[3px] border border-border bg-code px-2.5 py-2 font-mono text-[11.5px] leading-[1.6] whitespace-pre">
                  {row.proof}
                </code>
              ) : null}
              {row.more ? (
                <Link
                  className="mt-1.5 inline-block font-mono text-[12.5px] font-medium text-primary no-underline hover:underline"
                  href={row.more.href}
                >
                  {row.more.label}
                </Link>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
