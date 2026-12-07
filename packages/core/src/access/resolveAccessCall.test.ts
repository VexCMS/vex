import { describe, expect, it } from "vitest";
import { expectConsole } from "@vexcms/test-utils/consoleGuard";
import { defineAccess } from "./config";
import { defineCollection, text } from "../index";
import { resolveAccessCall } from "./resolveAccessCall";

const articles = defineCollection({
  slug: "articles",
  fields: { title: text({ required: true }), status: text({ index: "by_status" }) },
});
const users = defineCollection({
  slug: "users",
  fields: { name: text({ required: true }), roles: text() },
});

const access = defineAccess({
  roles: ["editor"] as const,
  resources: [articles, users],
  userCollectionSlug: "users",
  userRolesField: "roles",
  customActions: { articles: { query: ["listFeatured"], mutation: ["publish"] } },
  permissions: { editor: { articles: { read: true } } },
});
const config = { access } as never;

describe("resolveAccessCall", () => {
  it("defaults to the function's natural verb and echoes the resource", () => {
    // `resource` is echoed back so call sites can destructure all three and use
    // shorthand at every check site: `hasPermission({ access, action, resource, … })`.
    expect(resolveAccessCall({ config, defaultAction: "read", resource: "articles" })).toEqual({
      access,
      action: "read",
      resource: "articles",
    });
  });

  it("uses an explicit custom action", () => {
    expect(
      resolveAccessCall({
        config,
        access: { action: "listFeatured" },
        defaultAction: "read",
        resource: "articles",
      }).action,
    ).toBe("listFeatured");
  });

  it("drops the matrix when bypassed — the RBAC-off path, not a new branch", () => {
    expect(
      resolveAccessCall({
        config,
        access: { bypass: true },
        defaultAction: "read",
        resource: "articles",
      }).access,
    ).toBeUndefined();
  });

  it("returns undefined access when RBAC is not configured at all", () => {
    expect(
      resolveAccessCall({ config: {} as never, defaultAction: "read", resource: "articles" })
        .access,
    ).toBeUndefined();
  });

  it("warns when an explicit action is not declared for the subject", () => {
    expectConsole("warn", "listFeatued");
    resolveAccessCall({
      config,
      access: { action: "listFeatued" },
      defaultAction: "read",
      resource: "articles",
    });
  });

  it("does not warn for a declared custom action, a built-in, or a draft action", () => {
    for (const action of ["listFeatured", "publish", "read", "readDrafts"]) {
      resolveAccessCall({
        config,
        access: { action },
        defaultAction: "read",
        resource: "articles",
      });
    }
  });

  it("warns when bypass is set but RBAC is already off", () => {
    expectConsole("warn", /access\.bypass was set for/);
    resolveAccessCall({
      config: {} as never,
      access: { bypass: true },
      defaultAction: "read",
      resource: "articles",
    });
  });
});
