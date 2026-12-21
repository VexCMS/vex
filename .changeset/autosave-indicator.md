---
"@vexcms/react": patch
---

Autosave drafts no longer save silently. `CollectionEditView` and `GlobalEditView`'s edit header now shows an autosave indicator to the left of the ⋯ actions menu, growing leftward so the header buttons never shift: "Saving…" while a save is in flight, a checkmarked "Saved" for a few seconds after, fading to a persistent "Autosaved <relative time>" label. On narrow screens, where the header has no room for inline text, a throttled "Changes autosaved" toast fires instead.
