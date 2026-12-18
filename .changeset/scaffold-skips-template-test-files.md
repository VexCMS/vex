---
"create-vexcms": patch
---

Scaffolding no longer copies template `*.test.ts(x)` files into generated projects.
Those tests run only in create-vexcms's own suite; a scaffolded app has no test
runner or vitest/@testing-library types, so a shipped test file broke the generated
app's `tsc --noEmit`.
