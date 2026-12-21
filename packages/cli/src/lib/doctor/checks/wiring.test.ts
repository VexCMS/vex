import { afterEach, describe, expect, it } from "vitest";

import { createProjectFixture, type ProjectFixture } from "../test/projectFixture";
import { CONVEX_HTTP_CHECK, CONVEX_SCHEMA_CHECK, GLOBAL_STYLES_CHECK, PATH_ALIAS_CHECK } from "./wiring";

const GENERATED_SCHEMA = [
  "export const posts = defineTable({})",
  "export const account = defineTable({})",
  "export const vex_globals = defineTable({",
  "  slug: v.string(),",
  "})",
].join("\n");

describe("wiring checks", () => {
  let fixture: ProjectFixture;
  afterEach(() => fixture.cleanup());

  it("path-aliases accepts a root-level ~/* and requires @convex/* to point at ./convex", async () => {
    fixture = createProjectFixture({
      "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "~/*": ["./*"], "@convex/*": ["./convex/*"] } } }),
    });
    expect(await fixture.run(PATH_ALIAS_CHECK)).toEqual({ status: "pass", detail: "~/* → ./*" });

    fixture.write({ "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }) });
    expect(await fixture.run(PATH_ALIAS_CHECK)).toMatchObject({
      status: "fail",
      detail: 'tsconfig.json paths: no "~/*" entry; "@convex/*" doesn\'t point to ./convex/*.',
    });
  });

  it("convex-http fails without the file and warns without the auth route", async () => {
    fixture = createProjectFixture();
    expect((await fixture.run(CONVEX_HTTP_CHECK)).status).toBe("fail");

    fixture.write({ "convex/http.ts": "const http = httpRouter();\nexport default http;\n" });
    expect((await fixture.run(CONVEX_HTTP_CHECK)).status).toBe("warn");

    fixture.write({ "convex/http.ts": 'http.route({ handler: (ctx) => createAuth(ctx), pathPrefix: "/api/auth/" });\n' });
    expect((await fixture.run(CONVEX_HTTP_CHECK)).status).toBe("pass");
  });

  it("convex-schema names every generated table convex/schema.ts doesn't register", async () => {
    fixture = createProjectFixture({
      "convex/vex.schema.ts": GENERATED_SCHEMA,
      "convex/schema.ts": `export default defineSchema({\n  tasks: defineTable({}),\n  posts,\n});\n`,
    });

    expect(await fixture.run(CONVEX_SCHEMA_CHECK)).toEqual({
      status: "fail",
      detail: "convex/schema.ts doesn't register: account, vex_globals",
      fix: "Import these tables from ./vex.schema and add them to defineSchema({ ... }).",
    });

    fixture.write({
      "convex/schema.ts": `export default defineSchema({\n  tasks: defineTable({}),\n  posts,\n  account,\n  vex_globals,\n});\n`,
    });
    expect((await fixture.run(CONVEX_SCHEMA_CHECK)).status).toBe("pass");
  });

  it("convex-schema warns until vex dev has generated vex.schema.ts", async () => {
    fixture = createProjectFixture({ "convex/schema.ts": "export default defineSchema({});\n" });

    expect((await fixture.run(CONVEX_SCHEMA_CHECK)).status).toBe("warn");
  });

  it("convex-schema only warns when a spread may hold the tables", async () => {
    fixture = createProjectFixture({
      "convex/vex.schema.ts": GENERATED_SCHEMA,
      "convex/schema.ts": "export default defineSchema({\n  ...appTables,\n});\n",
    });

    expect((await fixture.run(CONVEX_SCHEMA_CHECK)).status).toBe("warn");
  });

  it("global-styles fails without the VexCMS stylesheet", async () => {
    fixture = createProjectFixture({ "app/globals.css": '@import "tailwindcss";\n' });
    expect((await fixture.run(GLOBAL_STYLES_CHECK)).status).toBe("fail");

    fixture.write({ "app/globals.css": '@import "tailwindcss";\n@import "@vexcms/next/styles";\n' });
    expect((await fixture.run(GLOBAL_STYLES_CHECK)).status).toBe("pass");
  });
});
