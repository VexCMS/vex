---
"@vexcms/react": patch
---

`ListViewLayout`'s props gain an optional `tabsSlot?: ReactNode` — when given, it replaces the
inline `<SavedListViewTabs>` call entirely (same pattern as the existing `tableSlot`), so a
caller with no backend (sample data, no Convex client) can render its own inert tabs row
instead; omitted, `ListViewLayout` is unchanged. `ListViewLayout` and `ListViewLayoutProps` are
now exported from `@vexcms/react/admin`.
