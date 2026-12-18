import type { ReactNode } from "react"

/**
 * Lightweight line-at-a-time TypeScript highlighter for the console demos
 * (reels, the hero pipeline, terminals). Ports the design reference's `hl()`
 * (design/reference/redesign.js) so animated code is coloured without shipping
 * shiki to the client. Colours come from the `--color-syn-*` theme tokens.
 *
 * Token classes: keyword, string, comment, function/identifier, property,
 * punctuation — the same six the reference uses.
 */
const KEYWORDS = /^(?:export|const|import|from|async|await|return|default|function|true|false|as|type|let|new|null|undefined)$/

const TOKEN_PATTERN =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)(?=\s*:)|([A-Za-z_$][\w$]*)|([{}()[\],.:;=<>|?!&+*/-]+)/g

const TOKEN_CLASS = {
  comment: "text-syn-dim italic",
  function: "text-syn-fg",
  keyword: "text-syn-keyword font-medium",
  property: "text-syn-ident",
  punctuation: "text-syn-punct",
  string: "text-syn-string",
} as const

type TokenKind = keyof typeof TOKEN_CLASS

/** One highlighted line of TypeScript as React nodes (no HTML strings). */
export function highlightCodeLine(line: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let key = 0
  for (const match of line.matchAll(TOKEN_PATTERN)) {
    const index = match.index
    if (index > last) nodes.push(line.slice(last, index))
    const text = match[0]
    let kind: TokenKind = "punctuation"
    if (match[1] !== undefined) kind = "comment"
    else if (match[2] !== undefined) kind = "string"
    else if (match[3] !== undefined || match[5] !== undefined) kind = KEYWORDS.test(text) ? "keyword" : "function"
    else if (match[4] !== undefined) kind = "property"
    nodes.push(
      <span className={TOKEN_CLASS[kind]} key={key++}>
        {text}
      </span>,
    )
    last = index + text.length
  }
  if (last < line.length) nodes.push(line.slice(last))
  return nodes
}

/**
 * One terminal line: `[vex]` prefix dimmed, `$` prompt + command, `✓` output,
 * `#` notes muted. Plain text stays foreground.
 */
export function highlightTerminalLine(line: string): ReactNode[] {
  const vex = /^\[vex\]\s?/.exec(line)
  if (vex) {
    const rest = line.slice(vex[0].length)
    const ok = /^(?:Generated|Regenerated)\b/.test(rest)
    return [
      <span className="text-syn-dim" key="p">
        {vex[0]}
      </span>,
      <span className={ok ? "text-syn-string" : "text-syn-fg"} key="r">
        {rest}
      </span>,
    ]
  }
  if (line.startsWith("$ ")) {
    return [
      <span className="text-primary" key="p">
        ${" "}
      </span>,
      <span className="text-syn-fg font-medium" key="c">
        {line.slice(2)}
      </span>,
    ]
  }
  if (line.startsWith("#")) return [<span className="text-syn-dim" key="n">{line}</span>]
  if (line.startsWith("✓")) return [<span className="text-syn-string" key="o">{line}</span>]
  return [line]
}
