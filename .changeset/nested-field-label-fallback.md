---
"@vexcms/react": patch
"@vexcms/core": patch
---

Fields without a `label` now render under their own key instead of their full form path: a `name` field inside an array item shows "name", not "teamMembers[0].name". `FieldComponentProps.name` and the field-builder JSDoc examples now describe the label fallback accurately.
