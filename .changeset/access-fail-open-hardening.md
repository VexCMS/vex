---
"@vexcms/core": patch
---

Security fixes for access control:

- **Populate:** only declared `relationship()`/`upload()` fields are followed, and every id is checked against the field's declared target collection. Before this, a caller could name any string field in `populate` and read rows from any table. If a relationship targets a Convex table that isn't registered with Vex, its rows now come back as a `HiddenDocument` by default. To return them unfiltered, list the table in the new `defineAccess({ populateUnregisteredTables: [...] })` option. `vex_*` tables can't be listed.
- **Live preview:** `livePreviewUrl` checks read access against the stored document, not the caller-supplied `values`. Fields the caller can't read are removed before the resolver runs.
- **Soft delete:** `remove({ softDelete })` must name a declared `checkbox` field and now also requires `update` permission on that field.
- **Publish:** a versioned `create` that lands as published now requires `publish`, and so do `update` and `replace` on a published row.
- **Field maps:** a field map that allows no field now denies. Rows are hidden instead of being returned as `_id`/`_slug` stubs, and a permission check with a document but no `changes` returns `false`.
- **Writes:** `update`, `replace`, `saveDraft` and `publish` are now also checked against the resulting document, so a write can't move a document outside the caller's rule (for example, changing `orgId` to another org). To transfer ownership, use trusted server code.
