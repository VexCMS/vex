"use client"

import type { ReactNode } from "react"

import { createContext, useContext } from "react"

const PageMetaContext = createContext<number | undefined>(undefined)

/**
 * Supplies the current page document's `updatedAt` to the client tree below
 * `PageContent` — the only path a block renderer has to its own page
 * document, since `BlockComponentProps` is `{ block }` only.
 *
 * @param props.updatedAt - `page.updatedAt`, or `undefined` before the page
 *   document has loaded.
 * @param props.children - The rendered blocks.
 */
export function PageMetaProvider(props: { children: ReactNode; updatedAt: number | undefined }) {
  return <PageMetaContext.Provider value={props.updatedAt}>{props.children}</PageMetaContext.Provider>
}

/**
 * Reads the current page's `updatedAt`, for Hero's compact `statusChip`
 * `{updatedAt}` token. `undefined` outside a `PageMetaProvider` or before the
 * page document has loaded.
 */
export function usePageUpdatedAt(): number | undefined {
  return useContext(PageMetaContext)
}
