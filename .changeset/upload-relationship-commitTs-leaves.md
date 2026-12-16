---
"@vexcms/react": patch
---

Three new `@vexcms/react/form` leaves — `UploadField`, `RelationshipField`, `CommitTsField` —
join every other app-form field (`TextField`, `ArrayField`, …): plain props only
(`documents`/`searchResults` resolved by the caller, `onSearch`/`onLoadMore`/`isLoading` for
the picker, `onSelect`/`disableCreate`/`onCreate`), no Convex or `fieldDef` access. Both
array-storage leaves' picker is controllable (`isPickerOpen`/`onPickerOpenChange`, uncontrolled
local state when omitted); `RelationshipField` also takes an optional `renderDocumentPreview`
render prop. The admin panel's `fields/upload/Field.tsx` and `fields/relationship/Field.tsx` now
resolve the field's value and the picker's search page through existing hooks (`useQueries`/`get`,
`usePaginatedSearch`) and render these same leaves — wiring `isPickerOpen`/`onPickerOpenChange` to
the SAME nuqs URL state (`MODALS.editMedia`/`MODALS.relationshipPicker`) as before, and
`renderDocumentPreview` to a resolved `fieldDef.admin.components.preview` override — so there is
one implementation of each with NO behavior change for the real admin panel (deep links, the
back button, and the sibling-field picker race guard are unchanged). `fields/commitTs/Field.tsx`
is a one-line prop mapping onto the new `CommitTsField`. "Create"/"Upload new" stays a separate,
non-nuqs-tracked admin dialog (`ListViewCreateDocumentForm`/`MediaUploadForm`) outside the leaf's
picker. `fields/upload/EmptyInput.tsx`/`FilledInput.tsx` are removed (ported into the leaf, no
other consumer); `relationship/EmptyInput.tsx`/`FilledInput.tsx`/`RelationshipPicker.tsx`/
`RelationshipDocumentList.tsx` are unchanged and still power `fields/keyValue`'s id-keyed row
control and `relationship/FilterInput.tsx`'s filter-row picker — the leaf's own
empty/filled/picker markup is a copy-and-adapt of those pieces, not an import, since they read
Convex/permissions directly (forms.md's blocking rule), the same tradeoff `BytesField.tsx`
already took for `fields/upload/FilledInput.tsx`.
