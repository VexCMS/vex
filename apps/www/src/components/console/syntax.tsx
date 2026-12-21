import type { ReactNode } from "react"

/**
 * Lightweight line-at-a-time TypeScript highlighter for the console code
 * windows (reel code panes, the hero pipeline, `AccessCodeWindow`). Ports the
 * design reference's `hl()` (design/reference/redesign.js) so animated code
 * is coloured without shipping shiki to the client.
 *
 * Colours come from the `--tn-*` tokens (`globals.css`, CODE WINDOWS): Tokyo
 * Night in dark mode, Tokyo Night Light in light mode, each sampled from the
 * theme's own shiki output so these windows match `<CodePane>`.
 */
const MODULE_KEYWORDS = /^(?:export|import|from)$/
const KEYWORDS = /^(?:const|async|await|return|default|function|as|type|let|new|interface|extends)$/
const CONSTANTS = /^(?:true|false|null|undefined)$/

const TOKEN_PATTERN =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)(?=\s*\??:)|([A-Za-z_$][\w$]*)|(\d[\d_.]*)|([{}()[\]]+)|([,.:;=<>|?!&+*/-]+)/g

const TOKEN_CLASS = {
  brace: "text-(--tn-brace)",
  comment: "text-(--tn-comment) italic",
  constant: "text-(--tn-constant)",
  function: "text-(--tn-function)",
  keyword: "text-(--tn-keyword) italic",
  module: "text-(--tn-module)",
  property: "text-(--tn-property)",
  punctuation: "text-(--tn-punct)",
  string: "text-(--tn-string)",
  variable: "text-(--tn-variable)",
} as const

type TokenKind = keyof typeof TOKEN_CLASS

function identifierKind(text: string, fallback: TokenKind): TokenKind {
  if (MODULE_KEYWORDS.test(text)) return "module"
  if (KEYWORDS.test(text)) return "keyword"
  if (CONSTANTS.test(text)) return "constant"
  return fallback
}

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
    else if (match[3] !== undefined) kind = identifierKind(text, "function")
    else if (match[4] !== undefined) kind = "property"
    else if (match[5] !== undefined) kind = identifierKind(text, "variable")
    else if (match[6] !== undefined) kind = "constant"
    else if (match[7] !== undefined) kind = "brace"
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
