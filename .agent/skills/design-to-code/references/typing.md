# Block / Component Typing

When a design port builds block-style components registered against a generic prop/registry
pattern, type them precisely from the start — the half-converted state (some blocks typed, some
still cast) is expensive to find and fix later because the symptoms (a runtime crash, a confusing
`TS2418`) don't point at the actual missing piece.

## Type each block component against its own interface

Write each block component against its own block's prop type via the generic parameter
(`BlockComponentProps<TheirBlock>`), not the bare/default prop type plus an `as TheirBlock` cast
inside the body. The cast compiles but throws away the type safety the generic exists to provide,
and leaves a silent assumption that nothing enforces.

## Type the registry against the project's block union

The registry/map that associates block-type keys with their components must be typed against the
project's own full block union (e.g. `BlockComponents<PageBlock>` or equivalent), not a generic
`Record<string, ComponentType<BlockComponentProps>>`. A `TS2418`-style error on the registry map
is the signal that the map's declared type isn't union-aware yet — fix the map's type, don't
suppress the error with a cast.

## Find every straggler, don't trust a partial pass

A block-typing conversion is easy to leave half-done across a monorepo (some apps/packages
converted, others not) because each file compiles fine in isolation with the looser type. After
converting, grep the whole repo for the cast pattern (e.g. `as \w+Block\b`) to find every
remaining instance, including narrowing casts hiding in wrapper components that re-type a
generic `children`/content prop unnecessarily once the underlying generated type already matches.
