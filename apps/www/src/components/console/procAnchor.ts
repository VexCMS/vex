/**
 * The anchor id a section resolves to — its own `anchorId` field
 * (`sectionFields()`) when an editor set one, else a stable fallback derived
 * from the block's own id. `SectionShell` sets this as the section's `id`;
 * `ProcIndexRail`/`ProcIndexBlock` link to the same value, so a procedure is
 * always linkable even before anyone fills in a custom anchor.
 */
export function procAnchorId(props: { anchorId?: null | string; blockId: string; }): string {
  return props.anchorId && props.anchorId.length > 0 ? props.anchorId : `proc-${props.blockId}`
}
