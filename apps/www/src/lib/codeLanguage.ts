/**
 * `CodeLanguage`/`toCodeLanguage` on their own, split out of `./highlight` —
 * that module's top level calls `createCssVariablesTheme` from `shiki` the
 * moment anything imports it (a module-level side effect, not something
 * tree-shaking can strip), so `CodePane` (a client component rendered on `/`
 * and `/[slug]`) importing `toCodeLanguage` from `./highlight` pulled the
 * entire shiki runtime into those pages' first-load JS even though it only
 * narrows a string — the actual highlighter never runs in that component.
 * This module imports nothing, so it carries zero bundle cost.
 */

/** Languages the `language` select on CodeShowcase and Split can produce. */
export const CODE_LANGUAGES = ["bash", "json", "ts", "tsx"] as const

export type CodeLanguage = (typeof CODE_LANGUAGES)[number]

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
