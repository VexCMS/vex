import { createHighlighter, type Highlighter, type ThemeRegistration } from "shiki"

import { codeHighlightKey } from "./codeHighlightKey"
import tokyoNightLight from "../code-themes/tokyo-night-light.json"

/** Languages the `language` select on CodeShowcase and Split can produce. */
export const CODE_LANGUAGES = ["bash", "json", "ts", "tsx"] as const

export type CodeLanguage = (typeof CODE_LANGUAGES)[number]

/** Shiki themes for every code pane: `tokyo-night` in dark mode, Tokyo Night Light in light mode. */
export const CODE_THEMES = {
  dark: "tokyo-night",
  light: "tokyo-night-light",
} as const

/** Comment-colour overrides so each theme clears WCAG AA's 4.5:1 contrast. */
export const CODE_COLOR_REPLACEMENTS: Record<string, Record<string, string>> = {
  "tokyo-night": { "#51597d": "#7b84aa" },
  "tokyo-night-light": { "#888b94": "#64666d" },
}

/** Theme inputs both highlighters load. */
export const CODE_THEME_INPUTS = ["tokyo-night", tokyoNightLight as unknown as ThemeRegistration] as const

/** Per-line tokenize budget, in milliseconds — Shiki's default (500ms) can be too tight under load. */
export const CODE_TOKENIZE_TIME_LIMIT_MS = 5_000

/** Narrows an authored `language` value to one shiki is loaded for, falling back to `ts`. */
export function toCodeLanguage(value: string | string[] | undefined): CodeLanguage {
  const raw = Array.isArray(value) ? value[0] : value
  return (CODE_LANGUAGES as readonly string[]).includes(raw ?? "")
    ? (raw as CodeLanguage)
    : "ts"
}

let highlighterPromise: null | Promise<Highlighter> = null

/** Renders source to highlighted HTML in a server component. */
export async function highlightCode(props: {
  code: string
  language: CodeLanguage
}): Promise<string> {
  return codeToInnerHtml(await getHighlighter(), props)
}

/** Shared by the server and browser highlighters so their output can't drift. */
export function codeToInnerHtml(highlighter: Highlighter, props: { code: string; language: CodeLanguage }): string {
  const html = highlighter.codeToHtml(props.code, {
    colorReplacements: CODE_COLOR_REPLACEMENTS,
    defaultColor: false,
    lang: props.language,
    themes: CODE_THEMES,
    tokenizeTimeLimit: CODE_TOKENIZE_TIME_LIMIT_MS,
  })
  const match = /<code[^>]*>([\s\S]*)<\/code>/.exec(html)
  return match?.[1] ?? html
}

function getHighlighter(): Promise<Highlighter> {
  highlighterPromise ??= createHighlighter({
    langs: [...CODE_LANGUAGES],
    themes: [...CODE_THEME_INPUTS],
  })
  return highlighterPromise
}

/** Map of {@link codeHighlightKey} to highlighted inner HTML, built on the server and handed to the client tree. */
export type CodeHighlightMap = Record<string, string>

/**
 * Pre-highlights every code pane a page's blocks contain, since `PageContent`
 * is a client component and cannot `await` shiki itself.
 */
export async function highlightPageBlocks(blocks: unknown): Promise<CodeHighlightMap> {
  const panes: { code: string; language: CodeLanguage }[] = []

  const collect = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(collect)
      return
    }
    if (node === null || typeof node !== "object") return

    const record = node as Record<string, unknown>
    if (typeof record.code === "string" && record.code.length > 0) {
      panes.push({
        code: record.code,
        language: toCodeLanguage(
          (record.language ?? record.codeLanguage) as string | string[] | undefined
        ),
      })
    }
    Object.values(record).forEach(collect)
  }
  collect(blocks)

  const highlighted: CodeHighlightMap = {}
  for (const pane of panes) {
    const key = codeHighlightKey(pane)
    if (highlighted[key] !== undefined) continue
    highlighted[key] = await highlightCode(pane)
  }
  return highlighted
}
