import type { Highlighter } from "shiki"

import { createHighlighter } from "shiki"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"

import type { CodeLanguage } from "./highlight"

import { CODE_LANGUAGES, CODE_THEME_INPUTS, codeToInnerHtml } from "./highlight"

let browserHighlighterPromise: null | Promise<Highlighter> = null

/**
 * Highlights code in the browser, for panes the server never saw (live
 * preview). Uses shiki's JavaScript regex engine instead of WebAssembly, to
 * avoid widening the CSP.
 */
export async function highlightCodeInBrowser(props: {
  code: string
  language: CodeLanguage
}): Promise<string> {
  browserHighlighterPromise ??= createHighlighter({
    langs: [...CODE_LANGUAGES],
    themes: [...CODE_THEME_INPUTS],
    engine: createJavaScriptRegexEngine(),
  })
  return codeToInnerHtml(await browserHighlighterPromise, props)
}
