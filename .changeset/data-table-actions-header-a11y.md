---
"@vexcms/react": patch
---

`DataTable`'s row-actions column header (`ListViewLayout`'s `useColumnsWithActions`) now carries
a visually-hidden "Actions" label instead of an empty string. The header's `<th>` was previously
real markup with no accessible name at all, which axe's `td-has-header`/`empty-table-header`
checks flag on any list view with 3+ rows and 3+ columns — every real admin list, and the
marketing site's `LiveDemo` block, which embeds the same `ListViewLayout`. No visual change
(`sr-only`): the header cell's rendered box is identical.
