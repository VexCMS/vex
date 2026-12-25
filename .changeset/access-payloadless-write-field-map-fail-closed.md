---
"@vexcms/core": patch
---

Security fix: `delete`, `unpublish`, and `deleteVersions` now deny when their permission rule returns a field map. Before this fix, a rule like `delete: () => ({ "*": false })` was ignored and treated as an allow, so `remove` (including bulk removal by ID array) deleted documents the rule was meant to protect. A field map on these actions is now a compile error. A map that still reaches them at runtime is denied with a dev warning; this covers an action-level `"*"` wildcard that returns a map, as well as untyped configs. If you relied on a wildcard map granting delete, add an explicit `delete: true` or a boolean callback. `ownerPredicateCheck` now returns the new `AccessPayloadlessWriteCheck<S>` type, which is assignable to every non-query action.
