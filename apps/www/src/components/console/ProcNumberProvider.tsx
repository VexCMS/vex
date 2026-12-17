"use client"

import type { ReactNode } from "react"

import { createContext, useContext, useMemo } from "react"

/** `blockType`s that always number "00" — a page's hero, never counted into the sequence. */
export const PROC_HERO_BLOCK_TYPES: Readonly<Record<string, true>> = { home_hero: true, page_hero: true }
/** `blockType`s that always number "∎" (the launch sequence), never counted into the sequence. */
export const PROC_LAUNCH_BLOCK_TYPES: Readonly<Record<string, true>> = { cta: true }

/** `ProcNumberableBlock` plus the field that makes it a page procedure. */
export interface ProcLabeledBlock extends ProcNumberableBlock {
  procLabel?: null | string
}

/** The minimal shape `computeProcNumbers`/`useProcNumber` need from a block value. */
export interface ProcNumberableBlock {
  blockType: string
  id: string
}

/**
 * Computes every block's PROC number from its position in `blocks` alone —
 * never stored, so a reorder in the admin changes the numbers on the next
 * render with nothing to migrate. Matches `design/reference/mission-control.css`'s
 * `proc()` helper: the hero is always "00", the launch sequence (the `cta`
 * block) is always "∎", and every other block counts up from "01" in page
 * order — hero and launch excluded from that count, wherever they sit.
 */
export function computeProcNumbers(blocks: readonly ProcNumberableBlock[]): ReadonlyMap<string, string> {
  const numbers = new Map<string, string>()
  let sequence = 0
  for (const block of blocks) {
    if (PROC_HERO_BLOCK_TYPES[block.blockType]) {
      numbers.set(block.id, "00")
    } else if (PROC_LAUNCH_BLOCK_TYPES[block.blockType]) {
      numbers.set(block.id, "∎")
    } else {
      sequence += 1
      numbers.set(block.id, String(sequence).padStart(2, "0"))
    }
  }
  return numbers
}

/** How many of a page's blocks are PROC-labelled procedures — a hero's `procMeta` ("6 procedures"). */
export function countProcLabeledBlocks(blocks: readonly ProcLabeledBlock[]): number {
  return blocks.filter(isProcLabeled).length
}

/**
 * Whether a block counts as a page procedure: it has a `procLabel` and
 * isn't the hero/launch sequence. Shared by `countProcLabeledBlocks` here
 * and `ProcIndexRail`'s `deriveProcIndexItems`, so a page's procedure count
 * and its procedure index never disagree on which blocks count.
 */
export function isProcLabeled(block: ProcLabeledBlock): boolean {
  return Boolean(block.procLabel) && !PROC_HERO_BLOCK_TYPES[block.blockType] && !PROC_LAUNCH_BLOCK_TYPES[block.blockType]
}

const ProcNumberContext = createContext<ReadonlyMap<string, string>>(new Map())

/**
 * Supplies every block's computed PROC number to the tree below it —
 * `PageContent` wraps `RenderBlocks` with this, passing the current page's
 * own `blocks` in document order. `ProcHeader`/`SectionShell` read a single
 * block's number back out through `useProcNumber`.
 */
export function ProcNumberProvider(props: { blocks: readonly ProcNumberableBlock[]; children: ReactNode }) {
  const numbers = useMemo(() => computeProcNumbers(props.blocks), [props.blocks])
  return <ProcNumberContext.Provider value={numbers}>{props.children}</ProcNumberContext.Provider>
}

/**
 * The current page's procedure count — every block numbered "01"… under
 * `ProcNumberProvider` (the hero's "00" and the launch sequence's "∎"
 * excluded). For a hero's `procMeta` ("6 procedures").
 *
 * Reads straight off `ProcNumberProvider`'s own context instead of taking
 * a `blocks` prop — a hero only ever receives its own `block`
 * (`BlockComponentProps` never passes siblings), so this is the one piece
 * of PROC data that has to come from context, not a prop.
 */
export function useProcCount(): number {
  const numbers = useContext(ProcNumberContext)
  let count = 0
  for (const number of numbers.values()) {
    if (number !== "00" && number !== "∎") {count += 1}
  }
  return count
}

/**
 * This block's own PROC number, or `undefined` outside a `ProcNumberProvider`
 * (or for a `blockId` that provider's `blocks` didn't include).
 */
export function useProcNumber(blockId: string | undefined): string | undefined {
  const numbers = useContext(ProcNumberContext)
  return blockId ? numbers.get(blockId) : undefined
}
