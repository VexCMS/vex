import type { Id } from "@convex/_generated/dataModel";
import type { MutationCtx } from "@convex/_generated/server";

import type { Image, Page } from "~/vex.types";

import { TABLE_SLUG_IMAGES } from "~/db/constants";

declare const ctx: MutationCtx;
declare const image: Image;
declare const page: Page;

/**
 * Compile-time pin: a freshly inserted doc's `Id<"images">` assigns straight into an
 * `upload()` field without a cast — proves the examples' `as never` cast comes from
 * laundering the id through a `Map`, not from a library gap.
 */
async function pinInsertedIdAcceptsUploadField() {
  const insertedId: Id<"images"> = await ctx.db.insert(TABLE_SLUG_IMAGES, {
    alt: "pin",
    filename: "pin.jpg",
    height: 1,
    mimeType: "image/jpeg",
    size: 1,
    src: "",
    storageId: image.storageId,
    width: 1,
  });

  await ctx.db.patch(page._id, { testImage: [insertedId] });
}

/**
 * Compile-time pin for the cast pattern the examples' `convex/seedImages.ts` carry
 * (`getUrl`/`patch` with `storageId`). `defineMediaCollection`'s `storageId` field
 * overrides its generated type to `Id<"_storage">`, matching `ctx.storage`'s
 * non-deprecated overloads. `pnpm typecheck` IS the assertion.
 */
async function pinStorageIdAcceptsRealImageDocument() {
  const url = await ctx.storage.getUrl(image.storageId);
  void url;
  await ctx.storage.delete(image.storageId);
}

export { pinInsertedIdAcceptsUploadField, pinStorageIdAcceptsRealImageDocument };
