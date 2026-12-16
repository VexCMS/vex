"use client"

import { CopyButton } from "~/components/CopyButton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { PACKAGE_MANAGERS, usePackageManager, type PackageManager } from "~/lib/usePackageManager"

const CREATE_RE = /^(npm|pnpm|yarn|bun) create (\S+)((?: \S+)*)$/

/**
 * The same `create` command for every package manager, from one seeded command such as
 * `pnpm create vexcms@alpha`. npm needs `--` before flags; Deno runs the `create-` package
 * directly (`deno run -A npm:create-vexcms@alpha`).
 *
 * @param command - A `<npm|pnpm|yarn|bun> create <package>[@tag] [args]` command.
 * @returns One command per manager plus the manager the command was written for, or `null`
 *   when `command` isn't a create command (it then renders as is, without a manager select).
 */
export function createCommands(
  command: string
): null | { commands: Record<PackageManager, string>; written: PackageManager } {
  const match = CREATE_RE.exec(command.trim())
  if (!match) {
    return null
  }
  const written = match[1] as PackageManager
  const pkg = match[2] ?? ""
  const rest = match[3] ?? ""
  const args = rest.trim().split(" ").filter(Boolean)
  const flagAt = args.findIndex((arg) => arg.startsWith("-"))
  const npmArgs = flagAt === -1 ? args : [...args.slice(0, flagAt), "--", ...args.slice(flagAt)]
  return {
    commands: {
      bun: ["bun create", pkg, ...args].join(" "),
      deno: [`deno run -A npm:create-${pkg}`, ...args].join(" "),
      npm: ["npm create", pkg, ...npmArgs].join(" "),
      pnpm: ["pnpm create", pkg, ...args].join(" "),
      yarn: ["yarn create", pkg, ...args].join(" "),
    },
    written,
  }
}

/**
 * The hero's install row — one bordered strip on `bg-code`: a package-manager
 * select, the mono command, and a copy control. The select only appears for
 * a `create` command, and is shared across every install row on the page
 * through `usePackageManager`: switching it here switches every other one
 * too.
 *
 * The select has a fixed width that fits every manager's name, and every
 * manager's command sits in the same grid cell (only the selected one
 * visible), so the strip is as wide as the longest command from the first
 * paint and switching the manager never resizes anything. The first paint
 * shows the manager the seeded command was written for — `usePackageManager`'s
 * server snapshot — so the server render and hydration agree; a persisted
 * choice applies right after.
 *
 * The `$` prompt is decoration: it is `aria-hidden` and never part of the
 * copied string, so pasting the result runs.
 *
 * @param props - Component props.
 * @param props.command - The command to display and copy.
 */
export function InstallCommand({ command }: { command: string }) {
  const derived = createCommands(command)
  const { manager, setManager } = usePackageManager({ initial: derived?.written ?? "npm" })
  const shown = derived ? derived.commands[manager] : command

  return (
    <div className="flex w-full max-w-full items-stretch rounded-sm border border-hairline-strong bg-code sm:w-auto">
      {derived ? (
        <Select onValueChange={(value) => value && setManager(value)} value={manager}>
          <SelectTrigger
            aria-label="Package manager"
            className="h-auto w-24 shrink-0 rounded-none rounded-l-sm border-0 border-r border-border bg-transparent py-1.5 pr-2 pl-3 font-mono text-[13px] text-syn-fg shadow-none dark:bg-transparent"
            size="sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PACKAGE_MANAGERS.map((pm) => (
              <SelectItem className="font-mono" key={pm} value={pm}>
                {pm}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <div className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pr-1.5 pl-3">
        <span aria-hidden className="shrink-0 font-mono text-[13px] text-syn-dim">
          $
        </span>
        {/* Below 640 the command scrolls rather than wrapping to two lines — a
            wrapped shell command reads as two commands. */}
        <code className="grid overflow-x-auto overscroll-x-contain text-left font-mono text-[13px] whitespace-pre text-syn-fg">
          <span className="col-start-1 row-start-1">{shown}</span>
          {derived
            ? PACKAGE_MANAGERS.map((pm) => (
                <span aria-hidden className="invisible col-start-1 row-start-1" key={pm}>
                  {derived.commands[pm]}
                </span>
              ))
            : null}
        </code>
        <CopyButton
          className="text-syn-dim hover:bg-transparent hover:text-syn-fg"
          label={derived ? `Copy install command (${manager})` : "Copy install command"}
          value={shown}
        />
      </div>
    </div>
  )
}
