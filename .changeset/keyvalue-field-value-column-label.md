---
"@vexcms/react": patch
---

`KeyValueField` now accepts an optional `valueLabel` prop, shown visibly over the value column
on every row the same way the key column's own label already is. Previously only the key
column carried a visible label (`"Key"` plus a required asterisk); a caller whose `renderValue`
is a bare control (a demo form, or a test harness) had no way to label the value column at all.
Omit `valueLabel` when `renderValue`'s own control already renders its own label (e.g. the real
admin's per-type field components, which render their own `FormFieldLayout`) — passing one on
top of that would double it up.
