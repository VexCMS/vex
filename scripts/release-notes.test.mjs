import { test } from "node:test";
import assert from "node:assert/strict";

import { buildReleaseNotes } from "./release-notes.mjs";

const CORE = `# @vexcms/core

## 0.1.0-alpha.2

### Patch Changes

- abc1234: Fix the thing.
  Second line of the fix.
- def5678: Add the other thing.

## 0.1.0-alpha.1

### Patch Changes

- 0000000: Old entry.
`;

const REACT = `# @vexcms/react

## 0.1.0-alpha.2

### Patch Changes

- abc1234: Fix the thing.
  Second line of the fix.
- Updated dependencies [abc1234]
  - @vexcms/core@0.1.0-alpha.2
`;

test("one changeset shared by several packages appears once; dependency bumps and older versions are dropped", () => {
  const { version, notes } = buildReleaseNotes({
    published: [
      { name: "@vexcms/core", version: "0.1.0-alpha.2" },
      { name: "@vexcms/react", version: "0.1.0-alpha.2" },
      { name: "@vexcms/cli", version: "0.1.0-alpha.2" },
    ],
    changelogs: { "@vexcms/core": CORE, "@vexcms/react": REACT, "@vexcms/cli": "# @vexcms/cli\n\n## 0.1.0-alpha.2\n" },
  });
  assert.equal(version, "0.1.0-alpha.2");
  assert.equal(
    notes,
    "## Changes\n\n- abc1234: Fix the thing.\n  Second line of the fix.\n- def5678: Add the other thing.\n\n## Published packages\n\n- `@vexcms/core`\n- `@vexcms/react`\n- `@vexcms/cli`\n",
  );
});

test("a package outside the shared version is named with its own version", () => {
  const { version, notes } = buildReleaseNotes({
    published: [
      { name: "@vexcms/core", version: "0.1.0-alpha.2" },
      { name: "@vexcms/react", version: "0.1.0-alpha.2" },
      { name: "@vexcms/paddle", version: "0.0.1-alpha.0" },
    ],
    changelogs: { "@vexcms/react": REACT },
  });
  assert.equal(version, "0.1.0-alpha.2");
  assert.match(notes, /- `@vexcms\/paddle` \(0\.0\.1-alpha\.0\)/);
});
