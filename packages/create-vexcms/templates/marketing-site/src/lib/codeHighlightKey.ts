/** Stable key identifying one highlighted code pane, computed identically on server and client. */
export function codeHighlightKey(props: { code: string; language: string }): string {
  const input = `${props.language}\u0000${props.code}`
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `${props.language}-${(hash >>> 0).toString(36)}-${props.code.length}`
}
