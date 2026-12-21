import { createHighlighter, type Highlighter, type ThemeRegistration } from "shiki"

import { codeHighlightKey } from "./codeHighlightKey"
import tokyoNightLight from "../code-themes/tokyo-night-light.json"

/** Languages the `language` select on CodeShowcase and Split can produce. */
export const CODE_LANGUAGES = ["bash", "json", "ts", "tsx"] as const

export type CodeLanguage = (typeof CODE_LANGUAGES)[number]

/**
 * Shiki themes for every code pane, server and browser alike: `tokyo-night`
 * in dark mode, enkia's official Tokyo Night Light (vendored in
 * `src/code-themes/`) in light mode.
 *
 * Highlighting runs with `defaultColor: false`, so every token carries both
 * colours as `--shiki-light`/`--shiki-dark` and `globals.css` (`[data-code-
 * themes]`) picks one by the site's `.dark` class. `highlightCode` discards
 * shiki's `<pre>` wrapper, where a theme's own background lives, so the pane
 * takes each theme's background and default text colour from
 * `--color-codepane-bg`/`-fg` (`globals.css`), set per mode.
 */
export const CODE_THEMES = {
  dark: "tokyo-night",
  light: "tokyo-night-light",
} as const

/**
 * Each theme's comment colour is below WCAG AA's 4.5:1 against its own
 * background — Tokyo Night's `#51597d` is 2.50:1 on `#1a1b26`, Tokyo Night
 * Light's `#888b94` 2.76:1 on `#e6e7ed`. Swapped for a shade of the same hue
 * that clears 4.5:1, per theme, at highlight time.
 */
export const CODE_COLOR_REPLACEMENTS: Record<string, Record<string, string>> = {
  "tokyo-night": { "#51597d": "#7b84aa" },
  "tokyo-night-light": { "#888b94": "#64666d" },
}

/** Theme inputs both highlighters load. */
export const CODE_THEME_INPUTS = ["tokyo-night", tokyoNightLight as unknown as ThemeRegistration] as const

/**
 * Per-line tokenize budget, in milliseconds, for both highlighters.
 *
 * Shiki's default is 500 ms. The first `codeToHtml` call compiles grammar
 * regexes lazily, and under load (a busy build worker, a slow phone) that can
 * take longer than 500 ms. Tokenizing then stops partway through a line and the
 * unfinished state carries into the following lines, so everything after a
 * `//` comment renders as comment. The limit still stops a runaway regex on
 * authored code.
 */
export const CODE_TOKENIZE_TIME_LIMIT_MS = 5_000

/**
 * Narrows an authored `language` value to one shiki is loaded for.
 *
 * The field is a `select`, so the value is an array and can also be a stale
 * string left by a hand-edit. Anything unrecognised falls back to `ts`, which
 * is what every pane in the seed uses.
 *
 * @param value - Raw field value.
 * @returns A language shiki has a grammar loaded for.
 */
export function toCodeLanguage(value: string | string[] | undefined): CodeLanguage {
  const raw = Array.isArray(value) ? value[0] : value
  return (CODE_LANGUAGES as readonly string[]).includes(raw ?? "")
    ? (raw as CodeLanguage)
    : "ts"
}

let highlighterPromise: null | Promise<Highlighter> = null

/**
 * Renders source to highlighted HTML in a server component.
 *
 * Shiki's own `<pre>` wrapper is discarded — the pane supplies its own
 * scrolling frame — so this returns only the inner markup.
 *
 * @param props - Input props.
 * @param props.code - Source text, exactly as authored in the CMS.
 * @param props.language - Grammar to highlight with.
 * @returns Highlighted inner HTML, safe to inject.
 */
export async function highlightCode(props: {
  code: string
  language: CodeLanguage
}): Promise<string> {
  return codeToInnerHtml(await getHighlighter(), props)
}

/**
 * Shared by the server and browser highlighters so their output can't drift.
 *
 * @param highlighter - A highlighter loaded with {@link CODE_THEME_INPUTS}.
 * @param props - Source and grammar.
 * @returns Highlighted inner HTML — `<pre>`/`<code>` wrapper stripped.
 */
export function codeToInnerHtml(highlighter: Highlighter, props: { code: string; language: CodeLanguage }): string {
  const html = highlighter.codeToHtml(props.code, {
    colorReplacements: CODE_COLOR_REPLACEMENTS,
    defaultColor: false,
    lang: props.language,
    themes: CODE_THEMES,
    tokenizeTimeLimit: CODE_TOKENIZE_TIME_LIMIT_MS,
  })
  // `codeToHtml` returns `<pre …><code>…</code></pre>`; keep the inner code
  // element's contents and let the pane own the scroll container.
  const match = /<code[^>]*>([\s\S]*)<\/code>/.exec(html)
  return match?.[1] ?? html
}

/**
 * One process-wide highlighter, created lazily.
 *
 * @returns The shared shiki highlighter.
 */
function getHighlighter(): Promise<Highlighter> {
  highlighterPromise ??= createHighlighter({
    langs: [...CODE_LANGUAGES],
    themes: [...CODE_THEME_INPUTS],
  })
  return highlighterPromise
}

/**
 * Map of {@link codeHighlightKey} to highlighted inner HTML, built on the
 * server and handed to the client tree.
 */
export type CodeHighlightMap = Record<string, string>

/**
 * Pre-highlights every code pane a page's blocks contain.
 *
 * Exists because `PageContent` is a client component (live preview overlays
 * its query result), so nothing below it can `await` shiki. The server walks
 * the fetched document, highlights each pane, and passes plain strings across
 * the boundary; `CodePane` then renders synchronously.
 *
 * The walk is structural rather than block-type-aware: any object carrying a
 * string `code` is a pane, wherever a future block puts it, and its language
 * comes from a sibling `language`/`codeLanguage` field.
 *
 * @param blocks - The document's `blocks` array, as fetched.
 * @returns Highlighted HTML keyed by {@link codeHighlightKey}.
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
