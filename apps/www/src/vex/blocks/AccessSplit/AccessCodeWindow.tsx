import { highlightCodeLine } from "~/components/console/syntax"
import { WindowChrome } from "~/components/console/WindowChrome"

/**
 * The `access.ts` window beside the checklist: `WindowChrome` (for the
 * `channel` field CodePane has no slot for) over a `pre` highlighted
 * line-at-a-time with the shared `highlightCodeLine` tokenizer (same
 * lightweight pass every reel pane uses) — this code never reaches the
 * server's pre-highlight map (it's hardcoded, not a block field), and the
 * tokenizer needs no client-side highlighter to lazily import.
 *
 * Below `lg` the scrollable code region is a fixed `380px` (`.reel-sc{
 * height:380px}` in the design, since the grid is a single column there
 * and nothing stretches it) — the code scrolls inside, it never pushes
 * the checklist column down. From `lg` on it switches to `flex-1`/`h-auto`
 * so `lg:h-full` on the outer wrapper (the split grid's own `align-items:
 * stretch` from `lg`) fills the checklist column's height instead.
 */
export function AccessCodeWindow(props: { channel?: string; code: string; file: string }) {
  const lines = props.code.split("\n")

  return (
    <div className="flex min-w-0 flex-col border border-hairline-strong lg:h-full">
      <WindowChrome channel={props.channel} file={props.file} label="You write" labelTone="authored" />
      <div
        aria-label={`${props.file} code`}
        className="h-[380px] overflow-auto bg-(--color-codepane-bg) p-4 lg:h-auto lg:min-h-0 lg:flex-1"
        role="region"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <pre className="font-mono text-[12.5px] leading-[1.75] whitespace-pre text-(--color-codepane-fg)">
          <code>
            {lines.map((line, index) => (
              <span className="block" key={index}>
                {highlightCodeLine(line)}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  )
}
