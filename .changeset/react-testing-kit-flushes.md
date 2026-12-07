---
"@vexcms/react": patch
---

`@vexcms/react/testing`: the nested-container, data-table, media, admin-layout and RBAC-state
suites now await their renders, so suites run in your project no longer print React `act()`
warnings from Base UI's deferred measurements, a suspended layout, or a mocked query settling
after a sync render returned.

The setup also stops jsdom's "Not implemented: HTMLCanvasElement.prototype.getContext" message
that every accessibility check printed when the optional `canvas` package isn't installed. When
`canvas` is installed in your project (or next to `@vexcms/react`), the real implementation is
kept.
