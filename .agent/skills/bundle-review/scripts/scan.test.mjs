import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { declaresSideEffects, scanWorkspace } from "./scan.mjs";

function writeWorkspace(files) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "bundle-scan-")));
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), typeof content === "string" ? content : JSON.stringify(content));
  }
  return root;
}

const FIXTURE = {
  "packages/lib/package.json": {
    name: "@x/lib",
    sideEffects: false,
    exports: { ".": { source: "./src/index.ts", import: "./dist/index.js" } },
    dependencies: { "left-pad": "1.0.0", "unused-dep": "1.0.0", "test-dep": "1.0.0" },
  },
  "packages/lib/tsup.config.ts": "export default { entry: listModuleEntries({ srcDir: 'src' }) };\n",
  "packages/lib/src/index.ts": [
    'import "./register";',
    'export { used } from "./used";',
    'export type { Shape } from "./shapes";',
    'export { Button } from "./Button";',
    'export { Widget } from "./Widget";',
  ].join("\n"),
  "packages/lib/src/used.ts": [
    'import leftPad from "left-pad";',
    'export const used = () => leftPad("a", 2) + helper();',
    "export const helper = () => 1;",
    "export const internalOnly = 1;",
  ].join("\n"),
  "packages/lib/src/shapes.ts": [
    "export interface Shape { a: string; b: number }",
    "export interface ShapeCopy { a: string; b: number }",
  ].join("\n"),
  "packages/lib/src/Button.tsx": '"use client";\nexport function Button() { return null; }\n',
  "packages/lib/src/Widget.tsx": "export function Widget() { return null; }\n",
  "packages/lib/src/register.ts": "globalThis.registered = true;\nexport {};\n",
  "packages/lib/src/dead.ts": "export const dead = 1;\n",
  "packages/lib/src/fixture.ts": "export const fixture = 1;\n",
  "packages/lib/src/used.test.ts": 'import testDep from "test-dep";\nimport { fixture } from "./fixture";\nvoid testDep; void fixture;\n',
};

test("every static finding kind fires on the fixture, and nothing else does", () => {
  const { findings } = scanWorkspace({ root: writeWorkspace(FIXTURE) });
  assert.deepEqual(
    findings.map((finding) => finding.id),
    [
      "client-directive-missing:packages/lib/src/Widget.tsx",
      "dep-test-only:@x/lib:test-dep",
      "dep-unused:@x/lib:unused-dep",
      "duplicate-shape:Shape+ShapeCopy",
      "root-client-reach:packages/lib/src/Button.tsx",
      "side-effect-dropped:packages/lib/src/index.ts->packages/lib/src/register.ts",
      "side-effect-undeclared:packages/lib/src/register.ts",
      "unreachable-file:packages/lib/src/dead.ts",
      "unreachable-file:packages/lib/src/fixture.ts",
      "unused-export:packages/lib/src/shapes.ts#ShapeCopy",
      "unused-export:packages/lib/src/used.ts#internalOnly",
    ],
  );
});

test("a file only tests reach is marked testOnly; a file nothing reaches is not", () => {
  const { findings } = scanWorkspace({ root: writeWorkspace(FIXTURE) });
  const testOnly = Object.fromEntries(findings.filter((f) => f.kind === "unreachable-file").map((f) => [f.file, f.testOnly]));
  assert.deepEqual(testOnly, { "packages/lib/src/dead.ts": false, "packages/lib/src/fixture.ts": true });
});

test("an entry without a source condition is mapped from dist back to src", () => {
  const root = writeWorkspace({
    ...FIXTURE,
    "packages/lib/package.json": { ...FIXTURE["packages/lib/package.json"], exports: { ".": { import: "./dist/index.js" } } },
  });
  const { packages } = scanWorkspace({ root });
  assert.deepEqual(packages[0].entries.public, { ".": ["packages/lib/src/index.ts"] });
});

test("sideEffects patterns match the src path, the dist path, and basenames", () => {
  const dir = "/repo/packages/react";
  const file = "/repo/packages/react/src/adapter.ts";
  assert.equal(declaresSideEffects({ sideEffects: ["./dist/adapter.js"], dir, file }), true);
  assert.equal(declaresSideEffects({ sideEffects: ["./src/adapter.ts"], dir, file }), true);
  assert.equal(declaresSideEffects({ sideEffects: ["*.css"], dir, file }), false);
  assert.equal(declaresSideEffects({ sideEffects: ["*.css"], dir, file: "/repo/packages/react/src/styles.css" }), true);
  assert.equal(declaresSideEffects({ sideEffects: undefined, dir, file }), true);
});
