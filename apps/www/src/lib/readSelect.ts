/**
 * Narrows a `select` field's raw stored value to one of its known options.
 *
 * A `select` field always stores an array (`["band"]`), but a hand-edited
 * document can leave a stale scalar string, `null`, or `undefined` behind.
 * Every block that reads a `select` field's value funnels through this
 * instead of hand-rolling its own `readVariant`/`readTone` copy.
 *
 * @param props - Input props.
 * @param props.value - The field's raw stored value.
 * @param props.options - Every value the caller treats as valid.
 * @param props.fallback - Returned when `value` is absent or not one of
 *   `options`.
 * @returns The narrowed option, or `props.fallback`.
 */
export function readSelect<T extends string>(props: {
  value: string | string[] | null | undefined
  options: readonly T[]
  fallback: T
}): T {
  const raw = Array.isArray(props.value) ? props.value[0] : props.value
  return (props.options as readonly string[]).includes(raw ?? "") ? (raw as T) : props.fallback
}
