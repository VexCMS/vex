import type { GenericDataModel } from "convex/server";

import type {
  GenericMutationServerParams,
  GenericQueryServerParams,
} from "../../collections/api/types";
import type { VexApiAuth } from "../../db/types";
import type { VexConfig } from "../../config";

// ── Generic media args base types ──────────────────────────────────────────
//
// Every server-side media API function's args interface extends one of these
// two types. They factor out `ctx`, `auth` and `config` so per-function args
// interfaces only carry their unique fields.

/**
 * Base shape for server-side args of a media mutation function.
 *
 * @typeParam DataModel - The Convex data model (inferred from `ctx`).
 */
export interface GenericMediaMutationServerParams<
  DataModel extends GenericDataModel = GenericDataModel,
> extends GenericMutationServerParams<DataModel> {
  /** The auth config of the current user making the query.
   * @example
   * ```ts
   * { user: {...}, organization: {...} }
   * ```
   */
  auth?: VexApiAuth;
  /** The resolved `VexConfig` — required for adapter lookup. */
  config: VexConfig;
}

/**
 * Base shape for server-side args of a media query function.
 *
 * @typeParam DataModel - The Convex data model (inferred from `ctx`).
 */
export interface GenericMediaQueryServerParams<
  DataModel extends GenericDataModel = GenericDataModel,
> extends GenericQueryServerParams<DataModel> {
  /** The auth config of the current user making the query.
   * @example
   * ```ts
   * { user: {...}, organization: {...} }
   * ```
   */
  auth?: VexApiAuth;
  /** The resolved `VexConfig` — required for adapter lookup. */
  config: VexConfig;
}

// ── Per-function server args ───────────────────────────────────────────────

/** Server-side args for `generateUploadUrl`. */
export interface GenerateUploadUrlServerArgs<
  TDataModel extends GenericDataModel = GenericDataModel,
> extends GenericMediaMutationServerParams<TDataModel> {
  /** The adapter name — matches `VexStorageAdapter.name`. */
  adapter: string;
  /** The media collection slug where the document will be created. */
  collection: string;
}

/** Server-side args for `createMediaDocument`. */
export interface CreateMediaDocumentServerArgs<
  TDataModel extends GenericDataModel = GenericDataModel,
> extends GenericMediaMutationServerParams<TDataModel> {
  /** The adapter name — matches `VexStorageAdapter.name`. */
  adapter: string;
  /** The media collection slug where the document is stored. */
  collection: string;
  /** Adapter-specific storage ID (e.g., Cloudinary public_id, S3 key). */
  storageId: string;
  /** Original filename of the uploaded file. */
  filename: string;
  /** MIME type of the uploaded file (e.g., "image/png"). */
  mimeType: string;
  /** File size in bytes. */
  size: number;
  /** Alt text for accessibility — defaults to `filename` if omitted. */
  alt?: string;
  /** Pixel width, for an image — measured client-side; omitted for non-image MIME types. */
  width?: number;
  /** Pixel height, for an image — measured client-side; omitted for non-image MIME types. */
  height?: number;
  /** Adapter-specific fields (e.g., Cloudinary transformation params). */
  adapterFields?: Record<string, unknown>;
}

/** Server-side args for `deleteMedia`. */
export interface DeleteMediaServerArgs<
  TDataModel extends GenericDataModel = GenericDataModel,
> extends GenericMediaMutationServerParams<TDataModel> {
  /** The adapter name — matches `VexStorageAdapter.name`. */
  adapter: string;
  /** The media document ID to delete. */
  mediaId: string;
  /** When `true`, sets `deleted: true` instead of physical deletion. */
  softDelete?: boolean;
}

// ── Per-function query server args ─────────────────────────────────────────

/** Server-side args for `getUrl`. */
export interface GetUrlServerArgs<
  TDataModel extends GenericDataModel = GenericDataModel,
> extends GenericMediaQueryServerParams<TDataModel> {
  /** The adapter name — matches `VexStorageAdapter.name`. */
  adapter: string;
  /** The media document ID to get the URL for. */
  mediaId: string;
}

/** Args for `api.vex.media.generateUploadUrl`. */
export interface VexMediaGenerateUploadUrlArgs {
  [key: string]: unknown;
  adapter: string;
  collection: string;
}

/** Return for `api.vex.media.generateUploadUrl`. */
export interface VexMediaGenerateUploadUrlReturn {
  [key: string]: unknown;
  url: string;
}

/** Args for `api.vex.media.createMediaDocument`. */
export interface VexMediaCreateMediaDocumentArgs {
  [key: string]: unknown;
  adapter: string;
  collectionSlug: string;
  storageId: string;
  filename: string;
  mimeType: string;
  size: number;
  alt?: string;
  width?: number;
  height?: number;
  adapterFields?: Record<string, unknown>;
}

/** Return for `api.vex.media.createMediaDocument`. */
export type VexMediaCreateMediaDocumentReturn = string;

/** Args for `api.vex.media.deleteMedia`. */
export interface VexMediaDeleteMediaArgs {
  [key: string]: unknown;
  auth?: VexApiAuth;
  adapter: string;
  mediaId: string;
  softDelete?: boolean;
}

/** Return for `api.vex.media.deleteMedia`. */
export type VexMediaDeleteMediaReturn = boolean;

/** Args for `api.vex.media.getUrl`. */
export interface VexMediaGetUrlArgs {
  [key: string]: unknown;
  auth?: VexApiAuth;
  adapter: string;
  mediaId: string;
}

/** Return for `api.vex.media.getUrl`. */
export interface VexMediaGetUrlReturn {
  [key: string]: unknown;
  url?: string;
  error?: string;
}
