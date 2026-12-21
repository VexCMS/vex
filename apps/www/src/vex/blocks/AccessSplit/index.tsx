import type { BlockComponentProps } from "@vexcms/react"

import type { AccessSplitBlock } from "~/vex.types"

import { Checklist } from "~/components/console/Checklist"
import { Container } from "~/components/Container"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"
import { readSelect } from "~/lib/readSelect"
import { LUCIDE_CHECKLIST_ICONS } from "~/vex/fields/console"

import { AccessCodeWindow } from "./AccessCodeWindow"

export { accessSplitBlock } from "./config"

/**
 * `src/vex/access.ts` as the design hardcodes it for this procedure —
 * component/computed per Decision 4 (reel/demo scripts stay valid code in
 * the component, not a field), so it can't drift from the Local API reel's
 * own access shape elsewhere on the site.
 */
const ACCESS_TS_CODE = [
  "export const access = defineAccess({",
  '  roles: ["admin", "editor", "guest"] as const,',
  '  anonRole: "guest",',
  "  resources: [posts],",
  '  userCollectionSlug: "users",',
  '  userRolesField: "roles",',
  "  permissions: {",
  '    admin: { "*": true },',
  "    guest: {",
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
].join("\n")

/**
 * AccessSplit — the Features page's "Access control" procedure (PROC 05):
 * a Control Room checklist (Lucide icon per row) beside `access.ts`, a
 * `5fr/7fr` split from `lg` (`mission-control.css` `.crs-grid` fires its
 * container query at 1024px, Tailwind's `lg`) — copy stays first in DOM
 * and on screen, code second, same order as the design's own markup; below
 * `lg` it's the single-column stack.
 *
 * `access.ts` fills the checklist column's height from `lg` on: the grid
 * defaults to stretch (no `items-center`), so both columns share the
 * taller one's height, and `AccessCodeWindow`'s own `lg:h-full` fills it.
 */
export default function AccessSplitBlock({ block }: BlockComponentProps<AccessSplitBlock>) {
  const { channel, checklist, heading, lead, procLabel, procLabelRight, ...section } = block
  const rows = checklist ?? []

  return (
    <SectionShell
      anchorId={section.anchorId}
      blockId={section.id}
      joinPrevious={section.joinPrevious}
      procLabel={procLabel}
      procMeta={procLabelRight}
      tone={section.tone}
    >
      <Container>
        <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-14">
          <div className="min-w-0">
            <h2 className="text-foreground type-h2">{heading}</h2>
            <RichTextContent className="mt-[18px] type-lead richtext-tight" content={lead} inline />
            <Checklist
              className="mt-7"
              rows={rows.map((row) => ({
                icon: readSelect({ value: row.icon, options: LUCIDE_CHECKLIST_ICONS, fallback: "Braces" }),
                title: row.title,
                description: <RichTextContent className="richtext-tight" content={row.description} inline />,
              }))}
            />
          </div>
          <div className="min-w-0 lg:h-full">
            <AccessCodeWindow channel={channel ?? undefined} code={ACCESS_TS_CODE} file="src/vex/access.ts" />
          </div>
        </div>
      </Container>
    </SectionShell>
  )
}
