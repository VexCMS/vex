# Animation & Interaction

Motion, loops, and interactive previews are fidelity requirements, not polish passes — a static
layout gate does not catch any of the following, so they need their own checks.

## Layout shift (CLS) via FLIP, not box collapse

A transform (scale/translate offset) is not scored by Cumulative Layout Shift; a `max-height` or
similar box-size collapse is, even when staggered or slow. Reserve every line/row's slot from
first paint (reveal by opacity, not by growing the box), and drive "collapse/close up" motion with
a static-offset transform, never a height collapse, especially inside a looping demo.

## Fades that "work" on paper but read as instant

A fade confirmed via computed-style inspection can still look instant to a human eye if the curve
is too steep (e.g. most of the opacity change happening in the first 50ms of a longer duration).
Sample the opacity (or other animated property) curve over multiple points in time, not just
start/end, and match the pacing of whichever existing element the developer has said looks right.

## Rewind/reset must fade everything, uniformly

Any animated surface that loops needs its reverse/reset transition to behave like its forward
transition — every participating element (text, titles, cursors) fades out together; a reset that
cuts one element instantly while fading the rest reads as broken, independent of whether the
forward direction was correct.

## Typing/caret effects track the text, not the container

A caret or cursor in a typewriter-style effect must travel from the start to the end of the
*actual text content*, not the bounding container — a caret that just moves across a fixed-width
box looks disconnected from what's being "typed."

## Coupled panels update together

When a design shows two or more panels/surfaces meant to represent the same underlying state
(e.g. a code panel and a live-output panel), verify every panel's state across a **full** loop,
not just the panel named in a bug report — a common failure is one panel animating while a
visually-linked sibling panel stays static.

## Pacing must be readable

Any stepped or scripted animation (a "launch sequence," a guided walkthrough) needs pacing slow
enough for a human to actually read each step before it advances — a sequence that is technically
correct but too fast to follow fails the design's intent.

## Loading/skeleton parity applies to animated demos too

Interactive demo panels (anything simulating real app UI) must behave like the real UI they
simulate: real form-field types rendered correctly (not blank/placeholder icons), working
collapsible/array controls, validation behavior that matches the real form. A demo control that
does nothing must be visibly disabled, not silently inert. Switching between states inside an
interactive panel must not change its layout size — reserve the tallest state's height up front.

## "Compact" means whitespace, not content

When a request asks to make a section "more compact," the fix is trimming surrounding whitespace,
never shrinking the content that is the section's actual point (shrinking a demo pane until its
content is unreadable is the wrong read of that request).
