/**
 * The label a field renders: its configured `label`, else its own key.
 *
 * `name` is the field's form path, so a field nested in an array or group
 * arrives as `teamMembers[0].name` or `seo.title`; the fallback strips the
 * path down to the last key (`name`, `title`).
 *
 * @param props - The field's configured label and its form path.
 * @returns The label to render.
 */
export function fieldLabel(props: { label?: string; name: string }): string {
  if (props.label) return props.label;
  const lastSegment = props.name.split(".").pop() ?? props.name;
  return lastSegment.replace(/\[\d+\]$/, "");
}
