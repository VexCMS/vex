"use client"

import type { ReactNode } from "react"

import { createContext, useContext, useEffect, useState } from "react"

import type { CodeHighlightMap, CodeLanguage } from "~/lib/highlight"

import { codeHighlightKey } from "~/lib/codeHighlightKey"

const CodeHighlightContext = createContext<CodeHighlightMap>({})

/** Supplies the server-built highlight map to the client tree. */
export function CodeHighlightProvider(props: {
  children: ReactNode
  highlights: CodeHighlightMap
}) {
  return (
    <CodeHighlightContext.Provider value={props.highlights}>
      {props.children}
    </CodeHighlightContext.Provider>
  )
}

/**
 * Resolves one pane's highlighted HTML. Server-rendered code hits the
 * precomputed map; code that only exists client-side (live preview) lazily
 * imports shiki and highlights there instead.
 */
export function useCodeHighlight(props: {
  code: string
  language: CodeLanguage
}): string | undefined {
  const highlights = useContext(CodeHighlightContext)
  const key = codeHighlightKey(props)
  const precomputed = highlights[key]
  const [clientHighlighted, setClientHighlighted] = useState<Record<string, string>>({})

  useEffect(() => {
    if (precomputed !== undefined || clientHighlighted[key] !== undefined) return

    let cancelled = false
    void (async () => {
      const { highlightCodeInBrowser } = await import("~/lib/highlightClient")
      const html = await highlightCodeInBrowser(props)
      if (cancelled) return
      setClientHighlighted((previous) => ({ ...previous, [key]: html }))
    })()

    return () => {
      cancelled = true
    }
  }, [key, precomputed, clientHighlighted, props])

  return precomputed ?? clientHighlighted[key]
}
