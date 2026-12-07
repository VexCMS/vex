---
"@vexcms/core": patch
"@vexcms/react": patch
"create-vexcms": patch
---

Fix three warnings that pointed at real defects. A `SelectField` rendered as radios no longer
switches Base UI's radio group from uncontrolled to controlled on the first selection. A
read-only hasMany relationship no longer registers its rows as drag items without a drag handle.
A field-permission map that gates `_creationTime` no longer warns that the field is undeclared.
Scaffolded versioned collections declare `draftStatus` on their `by_slug` index, so published-only
reads by slug no longer fall back to `.filter()`.
