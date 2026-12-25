"use client";

import { fieldLabel } from "../fieldLabel";
import { useState, type ReactNode } from "react";
import { useQueries } from "@tanstack/react-query";
import { GenericId } from "convex/values";
import { parseAsString, useQueryState } from "nuqs";
import type { AnyFieldApi } from "@tanstack/react-form";
import {
  VERSION_STATUSES,
  type CollectionConfig,
  type CollectionFieldMeta,
  type CollectionSlug,
  type FieldComponentProps,
  type RelationshipField as RelationshipFieldDef,
  type VexDocument,
  type VexResourceSlug,
} from "@vexcms/core";
import { useFieldContext } from "../../forms";
import {
  RelationshipField,
  type RelationshipFieldDocument,
  type RelationshipFieldPreviewProps,
} from "../../forms/RelationshipField";
import { get } from "../../client";
import { useVexConfig } from "../../config/VexConfigContext";
import { usePaginatedSearch } from "../../hooks";
import { AdminFieldBinding } from "../AdminFieldBinding";
import { ListViewCreateDocumentForm } from "../../collections/listView/create/ListViewCreateDocumentForm";
import { Dialog, DialogContent } from "../../ui/dialog";
import { MODALS } from "../../modals/constants";
import { resolveRelationshipPreview } from "./preview";

function toRelationshipFieldDocument(
  id: string,
  doc: VexDocument | null | undefined,
  useAsTitle: string,
): RelationshipFieldDocument {
  if (!doc) return { id, title: "" };
  const record = doc as Record<string, unknown>;
  const updatedAt = typeof record.updatedAt === "number" ? record.updatedAt : undefined;
  return { id, title: String(record[useAsTitle] ?? doc._id), updatedAt };
}

/**
 * Relationship admin field's own render body — resolves the field's
 * current value to real target documents (`useQueries` over `get()`) and
 * the picker's search page (`usePaginatedSearch`), then renders
 * `@vexcms/react/form`'s `RelationshipField` leaf. The picker's open state
 * is driven by `MODALS.relationshipPicker`'s nuqs url param, unchanged
 * from the pre-refactor design (same local-`isOpen`-not-derived-from-
 * `activeField` reasoning as `fields/upload/Field.tsx`'s own comment —
 * sibling relationship fields on one document share this url key and a
 * late nuqs write must never reopen/close the wrong one). "Create" opens a
 * SEPARATE, non-nuqs-tracked dialog around the existing
 * `ListViewCreateDocumentForm`, whose `onCreated` commits the new
 * document's id through the SAME bound field the leaf itself writes to.
 *
 * A custom `fieldDef.admin.components.preview` is resolved through the
 * unchanged `relationship/preview.tsx` and passed to the leaf as
 * `renderDocumentPreview` — a closure over a `rawDocsById` map built from
 * BOTH this render's `docQueries` (filled rows) and `picker.documents`
 * (search-result rows), since the leaf's own `RelationshipFieldDocument`
 * only carries `{ id, title, updatedAt }` and a custom preview component
 * needs the full document. Omitted (left `undefined`) when no override is
 * configured, so the leaf falls back to its own plain title text.
 *
 * @param props - {@link FieldComponentProps} narrowed to `RelationshipField`.
 * @returns The `RelationshipField` leaf, plus the Create dialog while open.
 */
function RelationshipFieldAdminInner(
  props: FieldComponentProps<CollectionFieldMeta, RelationshipFieldDef<VexResourceSlug, CollectionFieldMeta>>,
): ReactNode {
  const field = useFieldContext<string | string[] | undefined>();
  const config = useVexConfig();
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeField, setActiveField] = useQueryState(MODALS.relationshipPicker.urlParam, parseAsString);
  const [isPickerOpen, setIsPickerOpenState] = useState(() => activeField === props.name);
  const isReadOnly = props.readOnly || props.fieldDef.admin.readOnly;
  const drafts = props.documentStatus === VERSION_STATUSES.draft.key;
  const isScalar = props.fieldDef.schema !== undefined;
  const rawValue = field.state.value;
  const value: string[] = isScalar
    ? typeof rawValue === "string"
      ? [rawValue]
      : []
    : ((rawValue as string[] | undefined) ?? []);

  const targetCollection = config.collections.find((c) => c.slug === props.fieldDef.collection.slug);

  function setPickerOpen(next: boolean) {
    setIsPickerOpenState(next);
    void setActiveField(next ? props.name : null);
  }

  // Called unconditionally — never after the `!targetCollection` early return
  // below — because `config.collections` can change identity across
  // renders of this SAME mounted instance (Fast Refresh re-evaluating a
  // collection file, `VexConfigContext`'s own doc comment), so
  // `targetCollection` is not a mount-time constant a conditional hook call
  // could safely key off.
  const docQueries = useQueries({
    queries: targetCollection
      ? value.map((id) => ({ ...get({ id: id as GenericId<CollectionSlug>, collection: targetCollection.slug, drafts }) }))
      : [],
  });
  const picker = usePaginatedSearch<VexDocument>({
    collection: targetCollection ?? (props.collection as unknown as CollectionConfig),
    query: search,
    drafts,
    enabled: targetCollection !== undefined,
  });

  if (!targetCollection) {
    return (
      <div className="flex flex-col gap-1.5" role="group" aria-labelledby={`${props.name}-label`}>
        <span id={`${props.name}-label`} className="text-sm font-medium">
          {fieldLabel({ label: props.fieldDef.label, name: props.name })}
        </span>
        <p className="text-xs text-destructive">
          Unknown collection: <code>{props.fieldDef.collection.slug}</code>
        </p>
      </div>
    );
  }

  const rawDocsById = new Map<string, VexDocument>();
  value.forEach((id, index) => {
    const doc = docQueries[index]?.data as VexDocument | null | undefined;
    if (doc) rawDocsById.set(id, doc);
  });
  const documents = value.map((id, index) =>
    toRelationshipFieldDocument(id, docQueries[index]?.data as VexDocument | null | undefined, targetCollection.admin.useAsTitle),
  );
  picker.documents.forEach((doc) => rawDocsById.set(doc._id as string, doc));
  const searchResults = picker.documents.map((doc) =>
    toRelationshipFieldDocument(doc._id as string, doc, targetCollection.admin.useAsTitle),
  );

  const hasCustomPreview = props.fieldDef.admin.components?.preview !== undefined;
  const Preview = resolveRelationshipPreview({ fieldDef: props.fieldDef, targetCollection });
  function renderDocumentPreview(previewProps: RelationshipFieldPreviewProps): ReactNode {
    const rawDoc = rawDocsById.get(previewProps.document.id);
    if (!rawDoc) return null;
    return <Preview doc={rawDoc} fieldKey="_id" config={targetCollection as never} />;
  }

  function commitCreated(id: string) {
    setIsCreateOpen(false);
    field.handleChange(isScalar ? id : props.fieldDef.hasMany ? [...value, id] : [id]);
  }

  return (
    <>
      <RelationshipField
        label={fieldLabel({ label: props.fieldDef.label, name: props.name })}
        description={props.fieldDef.description}
        required={props.fieldDef.required}
        readOnly={isReadOnly}
        index={props.index}
        hasMany={!isScalar}
        max={props.fieldDef.max?.[0]}
        collectionLabel={targetCollection.labels}
        documents={documents}
        searchResults={searchResults}
        renderDocumentPreview={hasCustomPreview ? renderDocumentPreview : undefined}
        onSearch={setSearch}
        onLoadMore={picker.loadMore}
        hasMore={picker.hasMore}
        isLoading={picker.isPending || picker.isLoadingMore}
        disableCreate={targetCollection.disableCreate}
        isPickerOpen={isPickerOpen}
        onPickerOpenChange={setPickerOpen}
        onCreate={() => setIsCreateOpen(true)}
      />
      {isCreateOpen && (
        <Dialog open onOpenChange={(open) => !open && setIsCreateOpen(false)}>
          <DialogContent className="w-[90svw] !max-w-2xl">
            <ListViewCreateDocumentForm collection={targetCollection} onCreated={commitCreated} onCancel={() => setIsCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

/**
 * Relationship admin field — binds `props.name` to the nearest `<AppForm>`
 * (or an explicit `field` prop) via `AdminFieldBinding`, then renders the
 * resolved `RelationshipField` leaf.
 *
 * @param props - {@link FieldComponentProps} narrowed to `RelationshipField`.
 * @returns The bound `RelationshipField` leaf.
 */
export function RelationshipFieldAdmin(
  props: FieldComponentProps<CollectionFieldMeta, RelationshipFieldDef<VexResourceSlug, CollectionFieldMeta>> & {
    field?: AnyFieldApi;
  },
): ReactNode {
  return (
    <AdminFieldBinding name={props.name} field={props.field}>
      <RelationshipFieldAdminInner {...props} />
    </AdminFieldBinding>
  );
}
