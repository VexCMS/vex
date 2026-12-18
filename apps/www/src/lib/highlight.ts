import { createCssVariablesTheme, createHighlighter, type Highlighter, type ThemeRegistration } from "shiki"

import { BLOCK_SLUG_FIELD_EXPLORER } from "~/vexcms/blocks/constants"
import { FIELD_EXPLORER_CONFIGS, FIELD_EXPLORER_TYPES, type FieldExplorerType } from "~/vexcms/blocks/FieldExplorer/fieldTypeCatalog"

import { codeHighlightKey } from "./codeHighlightKey"
import { CODE_LANGUAGES, type CodeLanguage, toCodeLanguage } from "./codeLanguage"

export { CODE_LANGUAGES, type CodeLanguage, toCodeLanguage }

/**
 * Shiki theme for every code pane, server and browser alike.
 *
 * A CSS-variables theme, not a baked palette: every token's generated HTML
 * carries `style="color:var(--shiki-token-keyword)"` rather than a literal
 * colour, and `globals.css` maps each `--shiki-*` variable onto the
 * `--color-syn-*` scale. That is what lets code panes follow the site's own
 * light/dark theme — including a theme edited in the admin — with one
 * highlighter pass and no second theme to ship to the client.
 */
export const CODE_THEME: ThemeRegistration = createCssVariablesTheme({ name: "vex-css-variables" })

/**
 * Per-line tokenize budget, in milliseconds, for both highlighters.
 *
 * Shiki's default is 500 ms. The first `codeToHtml` call compiles grammar
 * regexes lazily, and under load (a busy build worker, a slow phone, parallel
 * test runs) that can take longer than 500 ms. Tokenizing then stops partway
 * through a line and the unfinished state carries into the following lines, so
 * everything after a `//` comment renders as comment. The limit still stops a
 * runaway regex on authored code; it just stops cold-start compiles from
 * tripping it.
 */
export const CODE_TOKENIZE_TIME_LIMIT_MS = 5_000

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
  const highlighter = await getHighlighter()
  const html = highlighter.codeToHtml(props.code, {
    lang: props.language,
    theme: CODE_THEME,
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
    themes: [CODE_THEME],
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
 * The one exception is `field_explorer`: its "You write" pane shows config
 * snippets from `fieldTypeCatalog.ts`, which the document only references by
 * `types`. Those are highlighted here too (one per selected type, so chip
 * switches also hit the map); a miss would make every visitor's browser
 * download shiki and compile its grammars during page load.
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
    if (record.blockType === BLOCK_SLUG_FIELD_EXPLORER && Array.isArray(record.types)) {
      for (const type of record.types) {
        if (FIELD_EXPLORER_TYPES.includes(type as FieldExplorerType)) {
          panes.push({ code: FIELD_EXPLORER_CONFIGS[type as FieldExplorerType], language: toCodeLanguage("ts") })
        }
      }
    }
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
