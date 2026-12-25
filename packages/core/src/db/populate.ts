import { getAll } from "convex-helpers/server/relationships";
import type { GenericDataModel, GenericDocument, GenericQueryCtx } from "convex/server";
import type { GenericId } from "convex/values";
import type { CollectionSlug } from "../types/generated";
import type { HiddenDocument, Populated, PopulateShape, VexApiAuth } from "./types";
import { isHiddenDocument } from "./isHiddenDocument";
import { VERSION_STATUSES, VERSION_SYSTEM_FIELDS } from "../versions/constants";
import type { VexConfig } from "../config";
import { convertCommitTsFieldsToMs, findCollectionConfig, resolveCollectionSlug } from "./documents";
import { ADMIN_FIELDS, getDataFields } from "../fields";
import type { AdminDataField, AdminField } from "../fields";
import { CRUD_ACTIONS, hasPermission, resolveFieldPermissions, stripDeniedFields } from "../access";
import type { VexAccessConfig } from "../access";

/**
 * Resolves the collection a populated relationship target's `id` belongs
 * to — used both to look up that collection's `commitTs` field keys below
 * AND as the `resource` a target's own read rule is checked against — a
 * non-throwing wrapper over `resolveCollectionSlug` (which hard-errors on an
 * unresolvable id, a stronger guarantee than populate needs: a target id
 * this function can't place just skips ms-conversion/RBAC, the same
 * graceful degrade `config` being entirely omitted already has).
 *
 * Only used when the caller did NOT pass declared `fields` for this
 * container level — once a field map is known, the target collection comes
 * from the field's OWN `collection.slug`/`to` declaration, never from the
 * data an attacker-controlled key happens to hold.
 *
 * @returns The resolved `CollectionSlug`, or `undefined` when `id` can't be
 *   placed on any collection declared in `config`.
 */
function tryResolveTargetCollectionSlug<DataModel extends GenericDataModel>(props: {
  ctx: GenericQueryCtx<DataModel>;
  config: VexConfig;
  id: GenericId<CollectionSlug>;
}): CollectionSlug | undefined {
  try {
    return resolveCollectionSlug(props);
  } catch {
    return undefined;
  }
}

/**
 * Strips any number of wrapping `array()` layers off a field definition,
 * returning the field the array ultimately stores per item — the same
 * "array is transparent" unwrap `buildFieldDepthPopulate` (`db/depth.ts`)
 * performs when walking a declared field map. Used so `array()`-wrapped
 * relationships/uploads/groups/blocks/variants/keyValue fields are
 * recognized the same way their bare counterparts are.
 *
 * @param field - The declared field, possibly array-wrapped, or `undefined` when undeclared.
 * @returns The innermost non-array field, or `undefined` when `field` is.
 */
function unwrapArrayField(field: AdminDataField | undefined): AdminDataField | undefined {
  let current = field;
  while (current?.type === ADMIN_FIELDS.array.type) {
    current = current.items;
  }
  return current;
}

/**
 * Walks `docs` and replaces each relationship field listed in `populate` with
 * the resolved target doc(s). Returns a shallow-copied array; original docs
 * are not mutated.
 *
 * **Only declared `relationship()`/`upload()` fields are ever followed.**
 * When `fields` is supplied (the container's own declared field map — a
 * collection's or global's top-level `fields`), every key in `populate` is
 * cross-checked against it: a key that isn't declared at all, or is declared
 * as something other than a relationship/upload (optionally wrapped in one
 * or more `array()` layers) or one of the container field types
 * (`group()`/`blocks()`/`keyValue()`/discriminated `variant()`), is left
 * completely untouched — closing the fail-open path where a caller named an
 * arbitrary key in `populate` (`find`/`get`/`search` all accept `populate:
 * v.any()`) and had it treated as an id or id array regardless of what that
 * key actually held. The relationship/upload TARGET also always comes from
 * the field's own declaration (`collection.slug`/`to`), never from
 * resolving an attacker-supplied id against the database — every id
 * (scalar or array) is additionally validated with `ctx.db.normalizeId`
 * against that declared target, dropping any that don't belong to it.
 *
 * `fields` omitted (`undefined`) keeps the PRE-EXISTING, permissive
 * behavior: any key whose value looks like an id/id-array is followed, and
 * its target collection is guessed from the first id's own table. This is
 * for callers that genuinely have no field map to check against; every
 * `find`/`get`/`search`/global-get server function above `populateDocs`
 * threads its own resolved collection/global `fields` through, so the
 * permissive path is no longer reachable from a public request.
 *
 * Each target collection's own read rule (and field-permission map) is
 * applied exactly as a direct `get` on that collection would — resolved
 * ONCE per field per call (not once per row: every id a given field
 * references, across every doc in `docs`, shares one target collection and
 * one resolved read decision), then evaluated per target document since a
 * row-scoped rule reads that document's own data. A target the caller's
 * resolved read decision denies becomes a {@link HiddenDocument} placeholder
 * in its place; a target the caller may read, but not every field of,
 * keeps its denied fields stripped — same two outcomes a direct `get` on
 * the target collection would produce.
 *
 * A declared field's target may legitimately NOT be a registered Vex
 * collection (e.g. a relationship pointing at a table an auth adapter or a
 * partial migration owns, with no `defineCollection`/access resource for
 * it) — no RBAC rule can exist for a subject nothing declared, so such a
 * target is only ever returned when its table name is explicitly listed in
 * `access.populateUnregisteredTables`; otherwise it resolves to a
 * {@link HiddenDocument} placeholder, same as an explicit deny. `access` is
 * the ALREADY-RESOLVED config the top-level call itself checked against
 * (`undefined` when RBAC is unconfigured or the top-level call set
 * `access.bypass: true`) — bypass is never re-decided per target
 * collection, it simply propagates: a bypassed top-level call populates
 * every target in full (registered or not), exactly as before this check
 * existed.
 *
 * The `TPopulate` generic is the caller-supplied populate shape. The return
 * type `Populated<TCollectionSlug, TPopulate>[]` is what TypeScript sees at call sites
 * — the `as unknown as` cast at the bottom bridges runtime
 * `Record<string, unknown>[]` to the compile-time `Populated` shape. All
 * callers (`find`, `get`, `search` server functions) benefit without writing
 * their own casts.
 *
 * @param ctx - The Convex query context (any DataModel).
 * @param docs - Documents to populate.
 * @param populate - Relationship fields to resolve, optionally nested.
 * @param drafts - Is this request want to read drafts? default `false`
 * @param config - The resolved `VexConfig`, used only to look up a populated
 *   relationship target's `commitTs`-typed fields so their resolved
 *   `bigint` is converted to a plain ms `number` before the target doc is
 *   attached, and to tell a declared field's target apart from a registered
 *   Vex collection vs an unregistered table. Omitted (no conversion
 *   attempted, every declared-field target treated as unregistered), RBAC is
 *   skipped the same way bypass skips it (nothing to check a rule against).
 * @param access - The top-level call's own ALREADY-RESOLVED access config
 *   (`resolveReadCall`/`resolveAccessCall`'s `access` return) — `undefined`
 *   when access is bypassed or unconfigured, which populates every target
 *   in full, same as before this check existed.
 * @param auth - The caller, forwarded from the top-level call. Unused when
 *   `access` is `undefined`.
 * @param fields - The top-level docs' OWN declared field map (the
 *   collection's/global's `fields`) — see the function's own doc comment
 *   above for what passing this unlocks. Omitted keeps the pre-existing
 *   permissive behavior.
 * @returns Same docs with relationship Id arrays replaced by Doc arrays (or
 *   {@link HiddenDocument} placeholders for a denied target), typed as
 *   `Populated<TCollectionSlug, TPopulate>[]`.
 */
export async function populateDocs<
  DataModel extends GenericDataModel,
  TCollectionSlug extends CollectionSlug = CollectionSlug,
  const TPopulate extends PopulateShape<TCollectionSlug> = PopulateShape<TCollectionSlug>,
>(
  ctx: GenericQueryCtx<DataModel>,
  docs: Record<string, unknown>[],
  populate: TPopulate,
  drafts?: boolean,
  config?: VexConfig,
  access?: VexAccessConfig,
  auth?: VexApiAuth,
  fields?: Record<string, AdminField>,
): Promise<Populated<TCollectionSlug, TPopulate>[]> {
  const out: Record<string, unknown>[] = docs.map((doc) => ({ ...doc }));
  await populateContainers({
    ctx,
    containers: out,
    populate: populate as Record<string, unknown>,
    fields,
    drafts,
    config,
    access,
    auth,
  });

  // Single cast: the runtime walk produces the correct shape that
  // Populated<TCollectionSlug, TPopulate>[] describes, but TypeScript can't verify
  // a mapped type transformation from a runtime Object.entries loop.
  return out as unknown as Populated<TCollectionSlug, TPopulate>[];
}

/**
 * Shared guts of `populateDocs`, generalized over "containers" rather than
 * top-level docs — the SAME function recurses into a `group()` object, a
 * `blocks()` block item, or an `array()` item, since each is just another
 * object some of whose keys may hold id arrays. Mutates `containers`
 * in place (every caller already owns a clone at this level — the public
 * `populateDocs` clones once at the top; nested callers below clone each
 * container object/array they pull out before mutating it).
 *
 * Detects a `variant()` field's own entry structurally —
 * `"discriminator" in opts && "variants" in opts` — rather than via a
 * `kind`-tagged check like the `record` branch above it: `opts` here is
 * `buildPopulateMapEntry`'s `{ kind: "variant", discriminator, variants }`
 * shape (`db/depth.ts`'s runtime equivalent), merged onto the caller's own
 * populate request before reaching this loop, and only a variant entry
 * carries both of these keys at once. {@link populateVariantContainer}'s
 * own doc comment covers where `discriminator`/`variants` come from and how
 * they route the recursion.
 *
 * When `fields` is supplied, `populate`'s keys are cross-checked against
 * it (`populateDocs`'s own doc comment covers why) — `dataFields` is the
 * flattened (`getDataFields`) field map for THIS container level, and an
 * unknown or wrongly-typed key is left untouched rather than followed.
 *
 * @param props.containers - Container objects to populate, batched across
 *   every parent doc/block/array-item — the field-per-call batching
 *   `populateDocs`'s own doc comment describes applies at EVERY nesting
 *   level this way, never once per row.
 * @param props.populate - A `PopulateShape`-compatible object (or one of
 *   its nested container shapes) at this level.
 * @param props.fields - This container's own declared field map, when
 *   known. @see populateDocs
 */
async function populateContainers<DataModel extends GenericDataModel>(props: {
  ctx: GenericQueryCtx<DataModel>;
  containers: Record<string, unknown>[];
  populate: Record<string, unknown>;
  fields?: Record<string, AdminField>;
  drafts?: boolean;
  config?: VexConfig;
  access?: VexAccessConfig;
  auth?: VexApiAuth;
}): Promise<void> {
  const { ctx, containers, populate, fields, drafts, config, access, auth } = props;
  const user = auth?.user ?? null;
  const organization = auth?.organization;
  const dataFields = fields !== undefined ? getDataFields({ fields }) : undefined;
  // Under enforced RBAC, populate only what this container DECLARES. Without a
  // field map there is no declared target to validate ids against, and
  // guessing one from the id itself is what let a caller follow a plain text
  // field into any table. Fail closed: leave the values unpopulated.
  if (access !== undefined && dataFields === undefined) return;

  for (const [fieldKey, opts] of Object.entries(populate)) {
    const fieldDef = dataFields?.[fieldKey];
    // A field map is known at this level, but `fieldKey` isn't declared on
    // it at all — leave it completely untouched rather than following it.
    if (dataFields !== undefined && fieldDef === undefined) continue;
    const effectiveFieldDef = unwrapArrayField(fieldDef);

    if (typeof opts === "object" && opts !== null && (opts as { kind?: unknown }).kind === "record") {
      if (fieldDef !== undefined && effectiveFieldDef?.type !== ADMIN_FIELDS.keyValue.type) continue;
      await populateRecordContainers({
        ctx,
        containers,
        fieldKey,
        opts: (opts as { populate: unknown }).populate,
        fields:
          effectiveFieldDef?.type === ADMIN_FIELDS.keyValue.type
            ? { __value: effectiveFieldDef.value }
            : undefined,
        drafts,
        config,
        access,
        auth,
      });
      continue;
    }
    const isLeaf = opts === true || (typeof opts === "object" && opts !== null && "populate" in opts);
    if (!isLeaf) {
      if (typeof opts === "object" && opts !== null && "discriminator" in opts && "variants" in opts) {
        if (fieldDef !== undefined && effectiveFieldDef?.type !== ADMIN_FIELDS.variant.type) continue;
        const declaredVariants: Record<string, { fields: Record<string, AdminField> }> | undefined =
          effectiveFieldDef?.type === ADMIN_FIELDS.variant.type && "variants" in effectiveFieldDef
            ? (effectiveFieldDef.variants as Record<string, { fields: Record<string, AdminField> }>)
            : undefined;
        await populateVariantContainer({
          ctx,
          containers,
          fieldKey,
          discriminator: opts.discriminator as string,
          variants: opts.variants as Record<string, Record<string, unknown>>,
          declaredVariants,
          declared: fieldDef !== undefined,
          drafts,
          config,
          access,
          auth,
        });
      } else if (typeof opts === "object" && opts !== null) {
        await populateNestedContainer({
          ctx,
          containers,
          fieldKey,
          opts: opts as Record<string, unknown>,
          fieldDef: effectiveFieldDef,
          declared: fieldDef !== undefined,
          drafts,
          config,
          access,
          auth,
        });
      }
      continue;
    }

    // Leaf: only a relationship/upload field (optionally `array()`-wrapped)
    // may be followed. A declared field of any other type is left as-is.
    if (
      fieldDef !== undefined &&
      effectiveFieldDef?.type !== ADMIN_FIELDS.relationship.type &&
      effectiveFieldDef?.type !== ADMIN_FIELDS.upload.type
    ) {
      continue;
    }
    const declaredTargetSlug: CollectionSlug | undefined =
      effectiveFieldDef?.type === ADMIN_FIELDS.relationship.type
        ? effectiveFieldDef.collection.slug
        : effectiveFieldDef?.type === ADMIN_FIELDS.upload.type
          ? (effectiveFieldDef.to as CollectionSlug)
          : undefined;
    const isDeclaredField = declaredTargetSlug !== undefined;

    const idsByContainerIndex: unknown[][] = [];
    const scalarValueByContainerIndex = new Map<number, string>();
    let hasArrayValue = false;
    for (let i = 0; i < containers.length; i++) {
      const value = containers[i][fieldKey];
      if (Array.isArray(value)) {
        hasArrayValue = true;
        idsByContainerIndex[i] = value;
      } else if (typeof value === "string") {
        scalarValueByContainerIndex.set(i, value);
      }
    }
    if (!hasArrayValue && scalarValueByContainerIndex.size === 0) continue;

    let targetSlug: CollectionSlug | undefined = declaredTargetSlug;
    let commitTsKeys: string[] = [];
    if (targetSlug === undefined && config) {
      const firstScalarValue =
        scalarValueByContainerIndex.size > 0 ? [...scalarValueByContainerIndex.values()][0] : undefined;
      const firstArrayId = idsByContainerIndex.find((ids) => ids && ids.length > 0)?.[0];
      const sampleId = (firstArrayId ?? firstScalarValue) as GenericId<CollectionSlug> | undefined;
      if (sampleId !== undefined) {
        targetSlug = tryResolveTargetCollectionSlug({ ctx, config, id: sampleId });
      }
    }
    const targetCollection =
      targetSlug !== undefined && config ? findCollectionConfig({ config, slug: targetSlug }) : undefined;
    if (targetCollection) {
      commitTsKeys = Object.entries(targetCollection.fields)
        .filter(([, f]) => f.type === ADMIN_FIELDS.commitTs.type)
        .map(([key]) => key);
    }
    const resource = targetSlug;
    // A declared field's target isn't among `config`'s registered
    // collections/media collections — only decidable (and only relevant)
    // once we actually know the target came from a declared field; a
    // target the legacy sample-id guess resolves is, by construction,
    // always a registered collection (`resolveCollectionSlug` only
    // succeeds against one).
    const targetIsUnregistered = isDeclaredField && targetCollection === undefined;

    const allIds: GenericId<CollectionSlug>[] = [];
    const scalarIdByContainerIndex = new Map<number, GenericId<CollectionSlug>>();
    const unvalidatedScalarIds: GenericId<CollectionSlug>[] = [];
    for (const [i, value] of scalarValueByContainerIndex) {
      if (targetSlug) {
        const normalized = ctx.db.normalizeId(targetSlug, value);
        if (normalized !== null) {
          scalarIdByContainerIndex.set(i, normalized as GenericId<CollectionSlug>);
          allIds.push(normalized as GenericId<CollectionSlug>);
        }
        continue;
      }
      const candidateId = value as GenericId<CollectionSlug>;
      scalarIdByContainerIndex.set(i, candidateId);
      unvalidatedScalarIds.push(candidateId);
    }
    // Every id in an array value is validated against the resolved target
    // too — not just a scalar value — so a mixed-table array (ids from
    // several different tables under the same key) only ever resolves ids
    // that actually belong to the declared/resolved target collection.
    for (let i = 0; i < idsByContainerIndex.length; i++) {
      const raw = idsByContainerIndex[i];
      if (!raw) continue;
      if (targetSlug) {
        const validated: GenericId<CollectionSlug>[] = [];
        for (const rawId of raw) {
          if (typeof rawId !== "string") continue;
          const normalized = ctx.db.normalizeId(targetSlug, rawId);
          if (normalized === null) continue;
          validated.push(normalized as GenericId<CollectionSlug>);
          allIds.push(normalized as GenericId<CollectionSlug>);
        }
        idsByContainerIndex[i] = validated;
      } else {
        for (const id of raw) allIds.push(id as GenericId<CollectionSlug>);
      }
    }

    const uniqueIds = [...new Set(allIds)];
    const uniqueUnvalidatedIds = [...new Set(unvalidatedScalarIds)];

    const fetched = uniqueIds.length > 0 ? await getAll(ctx.db, uniqueIds) : [];
    const fetchedUnvalidated = await Promise.all(
      uniqueUnvalidatedIds.map(async (id) => {
        try {
          return await ctx.db.get(id);
        } catch {
          return null;
        }
      }),
    );
    const idRawPairs: [GenericId<CollectionSlug>, unknown][] = [
      ...uniqueIds.map((id, i): [GenericId<CollectionSlug>, unknown] => [id, fetched[i]]),
      ...uniqueUnvalidatedIds.map((id, i): [GenericId<CollectionSlug>, unknown] => [id, fetchedUnvalidated[i]]),
    ];
    const processedById = new Map<string, Record<string, unknown> | HiddenDocument>();
    for (const [id, raw] of idRawPairs) {
      if (raw === null || raw === undefined) continue;

      if (!drafts) {
        const status = (raw as Record<string, unknown>)[VERSION_SYSTEM_FIELDS.status.slug];
        if (!(status === undefined || status === VERSION_STATUSES.published.key)) continue;
      }

      let resolved: Record<string, unknown> = raw as Record<string, unknown>;
      if (access !== undefined && resource !== undefined) {
        if (targetIsUnregistered) {
          const allowed = access.populateUnregisteredTables?.includes(resource) ?? false;
          if (!allowed) {
            processedById.set(id, {
              _id: resolved._id as GenericId<CollectionSlug>,
              code: "ACCESS_DENIED",
              resource,
              action: "read",
            } satisfies HiddenDocument);
            continue;
          }
          // Listed: no RBAC rule can exist for a table nothing declared —
          // the row is returned unfiltered, same as `fetchedUnvalidated`'s
          // rows already were before this check existed.
        } else {
          const allowed = hasPermission({
            access,
            user,
            organization,
            resource,
            action: CRUD_ACTIONS.read,
            data: resolved,
          });
          if (!allowed) {
            processedById.set(id, {
              _id: resolved._id as GenericId<CollectionSlug>,
              code: "ACCESS_DENIED",
              resource,
              action: "read",
            } satisfies HiddenDocument);
            continue;
          }
          resolved = stripDeniedFields(
            resolved,
            resolveFieldPermissions({
              access,
              user,
              organization,
              resource,
              action: CRUD_ACTIONS.read,
              data: resolved,
            }),
          );
        }
      }
      if (commitTsKeys.length > 0) {
        resolved = convertCommitTsFieldsToMs({ doc: resolved as GenericDocument, keys: commitTsKeys });
      }
      processedById.set(id, resolved);
    }

    if (typeof opts === "object" && opts !== null && "populate" in opts && opts.populate) {
      const allowedDocs: Record<string, unknown>[] = [];
      for (const value of processedById.values()) {
        if (!isHiddenDocument(value)) allowedDocs.push(value);
      }
      if (allowedDocs.length > 0) {
        await populateContainers({
          ctx,
          containers: allowedDocs,
          populate: opts.populate as Record<string, unknown>,
          fields: targetCollection?.fields,
          drafts,
          config,
          access,
          auth,
        });
      }
    }

    for (let i = 0; i < containers.length; i++) {
      const ids = idsByContainerIndex[i];
      if (ids) {
        containers[i][fieldKey] = ids
          .map((id) => processedById.get(id as string))
          .filter((value): value is Record<string, unknown> | HiddenDocument => value !== undefined);
        continue;
      }
      const scalarId = scalarIdByContainerIndex.get(i);
      if (scalarId !== undefined) {
        const resolved = processedById.get(scalarId as string);
        if (resolved !== undefined) containers[i][fieldKey] = resolved;
      }
    }
  }
}

/**
 * Routes a non-leaf populate entry (a plain object without its own
 * `populate` key) into the right nested recursion: a `blocks()` field's
 * value is an array of block objects — grouped by `blockType` and matched
 * against `opts`'s own block-slug keys — while a `group()` field's value
 * (or an `array()` field's own items) is populated directly against `opts`.
 *
 * Distinguishes the two purely from the DATA shape (presence of a
 * `blockType` string key on an array item), the same way the top-level
 * leaf pass resolves a target's collection from the id itself rather than
 * from static field config — `blockType` is a framework-injected,
 * always-present key on every block item (never user-definable on a
 * `blocks()` field), so a false negative is not possible; a `group()`
 * declaring its OWN field literally named `blockType` is the only way to
 * misroute, and is rejected by nothing today.
 *
 * When `declared` is true (the caller had a field map for this container
 * level, so `fieldDef` — already `array()`-unwrapped — is the authoritative
 * declaration for `fieldKey`, or `undefined` if that key wasn't declared as
 * a container type at all), the DATA-shape-detected branch's nested field
 * map must also come from `fieldDef`'s own declaration: a `blocks()`
 * payload whose `blockType` isn't one of `fieldDef.blocks`'s own entries,
 * or a `group()`-shaped payload when `fieldDef` isn't a `group()`/`array()`
 * of one, has nothing safe to recurse into and is left as cloned-but-
 * unpopulated, same as an unknown top-level key.
 *
 * Clones every container object (and, for an array value, the array
 * itself) it descends into before mutating it, so a parent container that
 * was not itself freshly cloned (true of a `group()`/array item pulled
 * straight off the ORIGINAL input doc) is never mutated in place.
 */
async function populateNestedContainer<DataModel extends GenericDataModel>(props: {
  ctx: GenericQueryCtx<DataModel>;
  containers: Record<string, unknown>[];
  fieldKey: string;
  opts: Record<string, unknown>;
  fieldDef?: AdminDataField;
  declared: boolean;
  drafts?: boolean;
  config?: VexConfig;
  access?: VexAccessConfig;
  auth?: VexApiAuth;
}): Promise<void> {
  const { ctx, containers, fieldKey, opts, fieldDef, declared, drafts, config, access, auth } = props;
  const blockItemsByType = new Map<string, Record<string, unknown>[]>();
  const groupItems: Record<string, unknown>[] = [];
  let sawBlocks = false;

  for (const container of containers) {
    const value = container[fieldKey];
    if (Array.isArray(value)) {
      const clonedArray = value.map((item) =>
        typeof item === "object" && item !== null ? { ...(item as Record<string, unknown>) } : item,
      );
      container[fieldKey] = clonedArray;
      for (const item of clonedArray) {
        if (typeof item !== "object" || item === null) continue;
        const record = item as Record<string, unknown>;
        if (typeof record.blockType === "string") {
          sawBlocks = true;
          const bucket = blockItemsByType.get(record.blockType) ?? [];
          bucket.push(record);
          blockItemsByType.set(record.blockType, bucket);
        } else {
          groupItems.push(record);
        }
      }
    } else if (typeof value === "object" && value !== null) {
      const cloned = { ...(value as Record<string, unknown>) };
      container[fieldKey] = cloned;
      groupItems.push(cloned);
    }
  }

  if (sawBlocks) {
    const blockConfigs = fieldDef?.type === ADMIN_FIELDS.blocks.type ? fieldDef.blocks : undefined;
    for (const [blockType, blockOpts] of Object.entries(opts)) {
      if (typeof blockOpts !== "object" || blockOpts === null) continue;
      const items = blockItemsByType.get(blockType);
      if (!items || items.length === 0) continue;
      const blockFields = blockConfigs?.find((b) => b.blockType === blockType)?.fields;
      if (declared && blockFields === undefined) continue;
      await populateContainers({
        ctx,
        containers: items,
        populate: blockOpts as Record<string, unknown>,
        fields: blockFields,
        drafts,
        config,
        access,
        auth,
      });
    }
  } else if (groupItems.length > 0) {
    const groupFields = fieldDef?.type === ADMIN_FIELDS.group.type ? fieldDef.fields : undefined;
    if (declared && groupFields === undefined) return;
    await populateContainers({
      ctx,
      containers: groupItems,
      populate: opts,
      fields: groupFields,
      drafts,
      config,
      access,
      auth,
    });
  }
}

/**
 * Routes a DISCRIMINATED `variant()` field's populate entry — distinguished
 * from the generic `populateNestedContainer` dispatch (which recovers a
 * `blocks()` item's own type from its data-level `blockType` key) because a
 * variant's active branch is named by a CONFIGURABLE property (`discriminator`),
 * not a fixed framework key, so the discriminator name itself travels on the
 * populate-map entry (`buildPopulateMapEntry`'s `{ kind: "variant",
 * discriminator, variants }` shape, `db/depth.ts`'s runtime equivalent) and is
 * read back here.
 *
 * Buckets every container's OWN variant-field value (a single object, never
 * an array) by its discriminator value, then recurses `populateContainers`
 * once per bucket against that variant's own sub-populate shape — the same
 * batching-per-field, never-per-row discipline every other pass in this file
 * keeps.
 *
 * `declaredVariants` (present only when `declared` is true) names each
 * variant member's own declared field map; a variant key the caller asked
 * to populate that isn't one of `declaredVariants`'s own entries has
 * nothing safe to recurse into and is skipped.
 */
async function populateVariantContainer<DataModel extends GenericDataModel>(props: {
  ctx: GenericQueryCtx<DataModel>;
  containers: Record<string, unknown>[];
  fieldKey: string;
  discriminator: string;
  variants: Record<string, Record<string, unknown>>;
  declaredVariants?: Record<string, { fields: Record<string, AdminField> }>;
  declared: boolean;
  drafts?: boolean;
  config?: VexConfig;
  access?: VexAccessConfig;
  auth?: VexApiAuth;
}): Promise<void> {
  const {
    ctx,
    containers,
    fieldKey,
    discriminator,
    variants,
    declaredVariants,
    declared,
    drafts,
    config,
    access,
    auth,
  } = props;
  const byVariantKey = new Map<string, Record<string, unknown>[]>();

  for (const container of containers) {
    const value = container[fieldKey];
    if (typeof value !== "object" || value === null) continue;
    const key = (value as Record<string, unknown>)[discriminator];
    if (typeof key !== "string" || !(key in variants)) continue;
    const cloned = { ...(value as Record<string, unknown>) };
    container[fieldKey] = cloned;
    const bucket = byVariantKey.get(key) ?? [];
    bucket.push(cloned);
    byVariantKey.set(key, bucket);
  }

  for (const [key, variantPopulate] of Object.entries(variants)) {
    const items = byVariantKey.get(key);
    if (!items || items.length === 0) continue;
    const variantFields = declaredVariants?.[key]?.fields;
    if (declared && variantFields === undefined) continue;
    await populateContainers({
      ctx,
      containers: items,
      populate: variantPopulate,
      fields: variantFields,
      drafts,
      config,
      access,
      auth,
    });
  }
}

/**
 * Populates one keyValue field's record entries — `container[fieldKey]` is a
 * `Record<string, unknown>`, one entry per record key, each independently
 * populatable per `opts` (the record's shared value field's own depth-populate
 * result: `true`, `{ populate }`, a plain container object, or a nested
 * `{ kind: "record", populate }`).
 *
 * Clones every container's record object before mutating it, same
 * convention as `populateNestedContainer`. Flattens every (container, key)
 * pair into one synthetic one-column container (`{ __value: entryValue }`)
 * so the existing `populateContainers` dispatch — leaf id batching, nested
 * container recursion, or a further `kind: "record"` level — runs UNCHANGED
 * against `{ __value: opts }`, then writes each resolved `__value` back onto
 * its own record entry. `fields` (when supplied) is `{ __value: <the
 * keyValue field's own declared `value` field> }`, so that same unchanged
 * dispatch applies the field-declaration check to the record's value too.
 */
async function populateRecordContainers<DataModel extends GenericDataModel>(props: {
  ctx: GenericQueryCtx<DataModel>;
  containers: Record<string, unknown>[];
  fieldKey: string;
  opts: unknown;
  fields?: Record<string, AdminField>;
  drafts?: boolean;
  config?: VexConfig;
  access?: VexAccessConfig;
  auth?: VexApiAuth;
}): Promise<void> {
  const { ctx, containers, fieldKey, opts, fields, drafts, config, access, auth } = props;
  const entries: { container: Record<string, unknown>; key: string }[] = [];
  const synthetic: Record<string, unknown>[] = [];

  for (const container of containers) {
    const record = container[fieldKey];
    if (typeof record !== "object" || record === null) continue;
    const cloned: Record<string, unknown> = { ...(record as Record<string, unknown>) };
    container[fieldKey] = cloned;
    for (const key of Object.keys(cloned)) {
      entries.push({ container: cloned, key });
      synthetic.push({ __value: cloned[key] });
    }
  }
  if (synthetic.length === 0) return;

  await populateContainers({
    ctx,
    containers: synthetic,
    populate: { __value: opts },
    fields,
    drafts,
    config,
    access,
    auth,
  });

  for (let i = 0; i < entries.length; i++) {
    entries[i]!.container[entries[i]!.key] = synthetic[i]!.__value;
  }
}
