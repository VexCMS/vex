---
"create-vexcms": patch
"@vexcms/cli": patch
---

New projects keep their collections, globals, blocks and bound server API in `src/vex/` (imported as `~/vex/*`) instead of `src/vexcms/`. `vex doctor`'s adoption steps list the same paths. Existing projects can keep `src/vexcms/`; nothing in Vex depends on the directory name. Template code samples also drop most explanatory comments.
