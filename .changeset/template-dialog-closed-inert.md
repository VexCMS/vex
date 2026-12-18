---
"create-vexcms": patch
---

The base template's `Dialog` no longer leaves the page unclickable while a dialog is closed.
`DialogContent` marked `#main` inert as soon as it rendered, even with the dialog closed, so a
dialog kept in the tree (for example a confirmation that opens on a button press) made the whole
page inert. `#main` is now inert only while a dialog is actually open.
