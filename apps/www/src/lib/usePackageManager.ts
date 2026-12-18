"use client"

import { useCallback, useSyncExternalStore } from "react"

/** Package managers every install row offers, in menu order. */
export const PACKAGE_MANAGERS = ["npm", "pnpm", "yarn", "bun", "deno"] as const

export type PackageManager = (typeof PACKAGE_MANAGERS)[number]

/** `localStorage` key the chosen manager persists under, shared by every install row on the site. */
export const PACKAGE_MANAGER_STORAGE_KEY = "vex-package-manager"

const CHANGE_EVENT = "vx-package-manager-change"

const noop = (): void => undefined

function isPackageManager(value: unknown): value is PackageManager {
  return (PACKAGE_MANAGERS as readonly unknown[]).includes(value)
}

function readStored(): PackageManager | null {
  if (typeof window === "undefined") return null
  let raw: string | null
  try {
    raw = window.localStorage.getItem(PACKAGE_MANAGER_STORAGE_KEY)
  } catch {
    return null
  }
  return isPackageManager(raw) ? raw : null
}

function subscribe(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return noop
  window.addEventListener("storage", onStoreChange)
  window.addEventListener(CHANGE_EVENT, onStoreChange)
  return () => {
    window.removeEventListener("storage", onStoreChange)
    window.removeEventListener(CHANGE_EVENT, onStoreChange)
  }
}

/**
 * The package manager every install row on the site shares, so switching it
 * in the hero also switches the CTA terminal.
 *
 * SSR-safe: the server snapshot is always `props.initial` (the manager the
 * seeded command was written for), so the prerendered row and the client's
 * first render agree. `useSyncExternalStore` then reconciles against
 * `localStorage` on its own — no `mounted` flag, no flash: a persisted,
 * valid choice applies on the very next commit after hydration. An absent,
 * invalid, or unreadable stored value falls back to `props.initial` rather
 * than throwing or defaulting to `"npm"` outright, so a caller whose seeded
 * command was written for `pnpm` still starts on `pnpm`.
 *
 * @param props.initial - The manager the server-rendered command was written
 *   for; also the server snapshot.
 * @returns The current manager, and a setter that persists it and notifies
 *   every other `usePackageManager` instance on the page (same-tab, via a
 *   custom event — `storage` alone never fires in the tab that wrote the
 *   key) or browser tab (`storage` event).
 */
export function usePackageManager(props: { initial: PackageManager }): {
  manager: PackageManager
  setManager: (next: PackageManager) => void
} {
  const manager = useSyncExternalStore(
    subscribe,
    () => readStored() ?? props.initial,
    () => props.initial
  )

  const setManager = useCallback((next: PackageManager) => {
    if (typeof window === "undefined") return
    try {
      window.localStorage.setItem(PACKAGE_MANAGER_STORAGE_KEY, next)
    } catch {
      return
    }
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }, [])

  return { manager, setManager }
}
