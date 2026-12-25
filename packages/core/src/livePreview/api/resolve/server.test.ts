import { convexTest } from "convex-test";
import type { GenericDataModel, GenericMutationCtx } from "convex/server";
import { describe, expect, test } from "vitest";

import { defineAccess } from "../../../access/config";
import type { VexConfig } from "../../../config";
import * as _generatedApi from "../../../db/test/convex/_generated/api";
import schema from "../../../db/test/convex/schema";
import { resolveLivePreviewUrlServer } from "./server";

const modules: Record<string, () => Promise<unknown>> = {
  "./test/convex/_generated/api": () => Promise.resolve(_generatedApi),
};

const DEFAULT_LIVE_PREVIEW: VexConfig["admin"]["livePreview"] = {
  allowedOrigins: [],
  breakpoints: [],
  collections: {},
  globals: {},
  expiredSessions: "allow",
};

function makeConfig(props: { url?: unknown; access?: VexConfig["access"] }): VexConfig {
  return {
    collections: [
      {
        slug: "posts",
        fields: { title: { type: "text" } },
        labels: { singular: "Post", plural: "Posts" },
        admin: { useAsTitle: "title", livePreview: props.url ? { url: props.url } : undefined },
      },
    ],
    globals: [],
    admin: { livePreview: DEFAULT_LIVE_PREVIEW },
    access: props.access,
  } as unknown as VexConfig;
}

describe("resolveLivePreviewUrlOnServer", () => {
  test("merges unsaved values over the saved document before resolving", async () => {
    const t = convexTest(schema, modules);
    const url = await t.run(async (ctx: GenericMutationCtx<GenericDataModel>) => {
      const id = await ctx.db.insert("posts", { title: "Saved", slug: "saved" });
      return resolveLivePreviewUrlServer({
        ctx,
        config: makeConfig({
          server: true,
          url: { server: ({ doc }: { doc: Record<string, unknown> }) => `/${String(doc.slug)}` },
        } as never),
        kind: "collection",
        slug: "posts",
        documentId: id,
        values: { slug: "unsaved" },
      });
    });
    // The point of running server-side at all: the URL reflects what the editor
    // has typed, not what is stored.
    expect(url).toBe("/unsaved");
  });

  test("reads the database through ctx", async () => {
    const t = convexTest(schema, modules);
    const url = await t.run(async (ctx: GenericMutationCtx<GenericDataModel>) => {
      await ctx.db.insert("posts", { title: "Other", slug: "other" });
      const id = await ctx.db.insert("posts", { title: "Current", slug: "current" });
      return resolveLivePreviewUrlServer({
        ctx,
        config: makeConfig({
          url: {
            server: async (props: { ctx: GenericMutationCtx<GenericDataModel> }) => {
              const [first] = await props.ctx.db.query("posts").take(1);
              return `/${String((first as { slug?: string } | undefined)?.slug)}`;
            },
          },
        } as never),
        kind: "collection",
        slug: "posts",
        documentId: id,
        values: {},
      });
    });
    expect(url).toBe("/other");
  });

  test("returns undefined for the string and client-resolver forms", async () => {
    const t = convexTest(schema, modules);
    const results = await t.run(async (ctx: GenericMutationCtx<GenericDataModel>) => {
      const id = await ctx.db.insert("posts", { title: "T", slug: "t" });
      // Mapped to a sentinel: `t.run` serialises its return value as a Convex
      // value, and `undefined` is not one.
      const asSentinel = (value: string | undefined) => value ?? "none";
      return [
        asSentinel(
          await resolveLivePreviewUrlServer({
            ctx,
            config: makeConfig({ url: "/static" }),
            kind: "collection",
            slug: "posts",
            documentId: id,
            values: {},
          }),
        ),
        asSentinel(
          await resolveLivePreviewUrlServer({
            ctx,
            config: makeConfig({ url: (doc: { slug?: string }) => `/${doc.slug}` }),
            kind: "collection",
            slug: "posts",
            documentId: id,
            values: {},
          }),
        ),
      ];
    });
    // Those two resolve in the browser; answering here would mean a pointless
    // round trip on every keystroke.
    expect(results).toEqual(["none", "none"]);
  });

  test("returns no URL to a caller without read permission, without running the resolver", async () => {
    const t = convexTest(schema, modules);
    const access = defineAccess({
      roles: ["denied"] as const,
      resources: [{ slug: "posts" }] as never,
      userCollectionSlug: "users",
      userRolesField: "roles",
      permissions: { denied: { posts: {} } } as never,
    });
    let resolverCalls = 0;
    const result = await t.run(async (ctx: GenericMutationCtx<GenericDataModel>) => {
      const id = await ctx.db.insert("posts", { title: "Secret", slug: "secret" });
      return resolveLivePreviewUrlServer({
        ctx,
        config: makeConfig({
          access: access as never,
          url: {
            server: ({ doc }: { doc: Record<string, unknown> }) => {
              resolverCalls += 1;
              return `/${String(doc.slug)}`;
            },
          },
        }),
        auth: { user: { _id: "u1", roles: "denied" } } as never,
        kind: "collection",
        slug: "posts",
        documentId: id,
        values: {},
      });
    });
    expect(result ?? null).toBeNull();
    expect(resolverCalls).toBe(0);
  });

  test("does not authorize a caller-supplied documentId using attacker-controlled values", async () => {
    const t = convexTest(schema, modules);
    // Row-scoped rule: readable only when `body` (standing in for `orgId`)
    // matches the caller's own org. `body` is a real field on the fixture
    // schema so convexTest will accept it.
    const access = defineAccess({
      roles: ["member"] as const,
      resources: [{ slug: "posts" }] as never,
      userCollectionSlug: "users",
      userRolesField: "roles",
      permissions: {
        member: {
          posts: {
            read: ({ data }: { data?: Record<string, unknown> }) => data?.body === "org-a",
          },
        },
      } as never,
    });
    let resolverCalls = 0;
    const result = await t.run(async (ctx: GenericMutationCtx<GenericDataModel>) => {
      // Victim document belongs to "org-b".
      const id = await ctx.db.insert("posts", { title: "Secret", slug: "secret", body: "org-b" });
      return resolveLivePreviewUrlServer({
        ctx,
        config: makeConfig({
          access: access as never,
          url: {
            server: ({ doc }: { doc: Record<string, unknown> }) => {
              resolverCalls += 1;
              return `/${String(doc.slug)}`;
            },
          },
        }),
        auth: { user: { _id: "u1", roles: "member" } } as never,
        kind: "collection",
        slug: "posts",
        documentId: id,
        // Attacker-controlled `values` claims membership in "org-a" to try to
        // pass the row-scoped rule for a document it does not own.
        values: { body: "org-a" },
      });
    });
    expect(result ?? null).toBeNull();
    expect(resolverCalls).toBe(0);
  });

  test("authorizes a same-org documentId and runs the resolver", async () => {
    const t = convexTest(schema, modules);
    const access = defineAccess({
      roles: ["member"] as const,
      resources: [{ slug: "posts" }] as never,
      userCollectionSlug: "users",
      userRolesField: "roles",
      permissions: {
        member: {
          posts: {
            read: ({ data }: { data?: Record<string, unknown> }) => data?.body === "org-a",
          },
        },
      } as never,
    });
    const url = await t.run(async (ctx: GenericMutationCtx<GenericDataModel>) => {
      const id = await ctx.db.insert("posts", { title: "Saved", slug: "saved", body: "org-a" });
      return resolveLivePreviewUrlServer({
        ctx,
        config: makeConfig({
          access: access as never,
          url: { server: ({ doc }: { doc: Record<string, unknown> }) => `/${String(doc.slug)}` },
        }),
        auth: { user: { _id: "u1", roles: "member" } } as never,
        kind: "collection",
        slug: "posts",
        documentId: id,
        values: { body: "org-a" },
      });
    });
    expect(url).toBe("/saved");
  });

  test("strips a field-permission-denied stored field before the resolver sees it", async () => {
    const t = convexTest(schema, modules);
    // `title` is denied by field map; `slug` stays readable.
    const access = defineAccess({
      roles: ["member"] as const,
      resources: [{ slug: "posts" }] as never,
      userCollectionSlug: "users",
      userRolesField: "roles",
      permissions: {
        member: {
          posts: {
            read: { title: false, slug: true },
          },
        },
      } as never,
    });
    const seenTitle: unknown[] = [];
    await t.run(async (ctx: GenericMutationCtx<GenericDataModel>) => {
      const id = await ctx.db.insert("posts", { title: "Secret Title", slug: "ok" });
      return resolveLivePreviewUrlServer({
        ctx,
        config: makeConfig({
          access: access as never,
          url: {
            server: ({ doc }: { doc: Record<string, unknown> }) => {
              seenTitle.push(doc.title);
              return `/${String(doc.slug)}`;
            },
          },
        }),
        auth: { user: { _id: "u1", roles: "member" } } as never,
        kind: "collection",
        slug: "posts",
        documentId: id,
        values: {},
      });
    });
    expect(seenTitle).toEqual([undefined]);
  });
});
