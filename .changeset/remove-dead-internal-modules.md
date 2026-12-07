---
"@vexcms/core": patch
"@vexcms/react": patch
"@vexcms/next": patch
---

Remove internal modules nothing imported: unused media client-args types in `@vexcms/core`, an
orphaned drag-and-drop context and pagination primitive in `@vexcms/react`, and leftover barrel
files in all three packages. No public export changes; the published packages ship fewer files.
