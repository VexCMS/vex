import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { dependencyClosure, duplicateVersions, parseSiteReport, tarballFindings } from "./measure.mjs";

test("packed test files and stray build files group per module; sourcemaps sum per package", () => {
  const files = [
    { path: "dist/index.js", size: 100 },
    { path: "dist/index.js.map", size: 40 },
    { path: "dist/fields/text/testFixture.js", size: 10 },
    { path: "dist/fields/text/testFixture.js.map", size: 3 },
    { path: "dist/fields/text/testFixture.d.ts", size: 4 },
    { path: "dist/db/test/schema.js", size: 5 },
    { path: ".turbo/turbo-build.log", size: 7 },
  ];
  assert.deepEqual(
    tarballFindings({ name: "@x/lib", files }).map((finding) => [finding.id, finding.bytes]),
    [
      ["tarball-sourcemaps:@x/lib", 43],
      ["tarball-stray-file:@x/lib:.turbo/turbo-build.log", 7],
      ["tarball-test-file:@x/lib:dist/db/test/schema", 5],
      ["tarball-test-file:@x/lib:dist/fields/text/testFixture", 17],
    ],
  );
});

test("site report lines parse to KB per app and route", () => {
  const text = "apps/test / (/(frontend)/(site)): 1234.5KB\napps/test /auth/sign-in (/auth/[path]): 2000.0KB (budget 2291KB)\nnoise\n";
  assert.deepEqual(parseSiteReport(text), { "apps/test /": 1234.5 });
});

test("only names with two versions are duplicates", () => {
  const entries = [
    { name: "b", version: "2.0.0" },
    { name: "a", version: "1.0.0" },
    { name: "b", version: "1.0.0" },
    { name: "a", version: "1.0.0" },
  ];
  assert.deepEqual(duplicateVersions({ entries }), [{ name: "b", versions: ["1.0.0", "2.0.0"] }]);
});

test("a dependency closure follows nested and hoisted installs and sums bytes", () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "bundle-measure-")));
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
  };
  write("pkg/node_modules/a/package.json", JSON.stringify({ name: "a", version: "1.0.0", dependencies: { b: "^1" } }));
  write("pkg/node_modules/a/index.js", "x".repeat(10));
  write("node_modules/b/package.json", JSON.stringify({ name: "b", version: "1.2.0" }));
  const closure = dependencyClosure({ fromDir: path.join(root, "pkg"), name: "a" });
  assert.deepEqual(
    closure.map((entry) => [entry.name, entry.version]),
    [["a", "1.0.0"], ["b", "1.2.0"]],
  );
  assert.equal(closure[0].bytes, 10 + fs.statSync(path.join(root, "pkg/node_modules/a/package.json")).size);
});
