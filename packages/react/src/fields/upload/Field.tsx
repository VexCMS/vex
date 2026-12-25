"use client";

import { fieldLabel } from "../fieldLabel";
import { useState, type ReactNode } from "react";
import { useQueries } from "@tanstack/react-query";
import { GenericId } from "convex/values";
import { parseAsString, useQueryState } from "nuqs";
import type { AnyFieldApi } from "@tanstack/react-form";
import type {
  CollectionSlug,
  FieldComponentProps,
  UploadField as UploadFieldDef,
  VexMediaDocument,
} from "@vexcms/core";
import { useFieldContext } from "../../forms";
import { UploadField, type UploadFieldDocument } from "../../forms/UploadField";
import { get } from "../../client";
import { useVexConfig } from "../../config";
import { usePaginatedSearch } from "../../hooks";
import { AdminFieldBinding } from "../AdminFieldBinding";
import { MediaUploadForm } from "../../media/MediaUploadForm";
import { Dialog, DialogContent } from "../../ui/dialog";
import { MODALS } from "../../modals";

function toUploadFieldDocument(id: string, doc: VexMediaDocument | null | undefined): UploadFieldDocument {
  if (!doc) {
    return { id, filename: "", mimeType: "application/octet-stream", size: 0, alt: "", thumbnailUrl: null };
  }
  return { id, filename: doc.filename, mimeType: doc.mimeType, size: doc.size, alt: doc.alt, thumbnailUrl: doc.src };
}

/**
 * Upload admin field's own render body — resolves the field's current value
 * to real media documents (`useQueries` over `get()`, one query per id) and
 * the picker's search page (`usePaginatedSearch`), then renders
 * `@vexcms/react/form`'s `UploadField` leaf. The picker's open state is
 * driven by `MODALS.editMedia`'s nuqs url param, unchanged from the
 * pre-refactor design — `isOpen` is LOCAL state, not derived from
 * `activeField` on every render (only read once, lazily, to honor a deep
 * link on first mount): two sibling upload fields on one document share
 * this exact `useQueryState` key, and nuqs's async url round trip can race
 * closing field A's picker against opening field B's, so deriving `isOpen`
 * from a per-field render would let a late write reopen/close the wrong
 * field. `setActiveField` is still called (fire-and-forget) purely so the
 * url stays shareable/inspectable. "Upload new" opens a SEPARATE,
 * non-nuqs-tracked dialog around the existing `MediaUploadForm`, whose
 * `onComplete` commits the created id(s) through the SAME bound field the
 * leaf itself writes to.
 *
 * @param props - {@link FieldComponentProps} narrowed to `UploadField`.
 * @returns The `UploadField` leaf, plus the "Upload new" dialog while open.
 */
function UploadFieldAdminInner(props: FieldComponentProps<{}, UploadFieldDef>): ReactNode {
  const field = useFieldContext<string | string[] | undefined>();
  const config = useVexConfig();
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeField, setActiveField] = useQueryState(MODALS.editMedia.urlParam, parseAsString);
  const [isPickerOpen, setIsPickerOpenState] = useState(() => activeField === props.name);
  const isScalar = props.fieldDef.schema !== undefined;
  const isReadOnly = props.readOnly || props.fieldDef.admin.readOnly;
  const rawValue = field.state.value;
  const value: string[] = isScalar
    ? typeof rawValue === "string"
      ? [rawValue]
      : []
    : ((rawValue as string[] | undefined) ?? []);

  const targetCollectionConfig = config.mediaCollections.find((mc) => mc.slug === props.fieldDef.to);
  if (!targetCollectionConfig) {
    throw new Error(`Media collection "${props.fieldDef.to}" not found in config.`);
  }

  function setPickerOpen(next: boolean) {
    setIsPickerOpenState(next);
    void setActiveField(next ? props.name : null);
  }

  const docQueries = useQueries({
    queries: value.map((id) => ({
      ...get({ id: id as GenericId<CollectionSlug>, collection: targetCollectionConfig.slug }),
    })),
  });
  const documents = value.map((id, index) =>
    toUploadFieldDocument(id, docQueries[index]?.data as VexMediaDocument | null | undefined),
  );

  const picker = usePaginatedSearch<VexMediaDocument>({ collection: targetCollectionConfig, query: search });
  const searchResults = picker.documents.map((doc) => toUploadFieldDocument(doc._id as string, doc));

  function commitCreated(ids: string[]) {
    setIsCreateOpen(false);
    field.handleChange(isScalar ? ids[0] : props.fieldDef.hasMany ? [...value, ...ids] : ids);
  }

  return (
    <>
      <UploadField
        label={fieldLabel({ label: props.fieldDef.label, name: props.name })}
        description={props.fieldDef.description}
        required={props.fieldDef.required}
        readOnly={isReadOnly}
        index={props.index}
        hasMany={!isScalar}
        max={props.fieldDef.max?.[0]}
        accept={props.fieldDef.accept}
        collectionLabel={targetCollectionConfig.labels}
        documents={documents}
        searchResults={searchResults}
        onSearch={setSearch}
        onLoadMore={picker.loadMore}
        hasMore={picker.hasMore}
        isLoading={picker.isPending || picker.isLoadingMore}
        isPickerOpen={isPickerOpen}
        onPickerOpenChange={setPickerOpen}
        onCreate={() => setIsCreateOpen(true)}
      />
      {isCreateOpen && (
        <Dialog open onOpenChange={(open) => !open && setIsCreateOpen(false)}>
          <DialogContent className="w-[90svw] !max-w-2xl">
            <MediaUploadForm
              collectionConfig={targetCollectionConfig}
              multi={Boolean(props.fieldDef.hasMany)}
              fieldDef={props.fieldDef}
              onComplete={commitCreated}
              onCancel={() => setIsCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

/**
 * Upload admin field — binds `props.name` to the nearest `<AppForm>` (or an
 * explicit `field` prop) via `AdminFieldBinding`, then renders the
 * resolved `UploadField` leaf.
 *
 * @param props - {@link FieldComponentProps} narrowed to `UploadField`.
 * @returns The bound `UploadField` leaf.
 */
export function UploadFieldAdmin(
  props: FieldComponentProps<{}, UploadFieldDef> & { field?: AnyFieldApi },
): ReactNode {
  return (
    <AdminFieldBinding name={props.name} field={props.field}>
      <UploadFieldAdminInner {...props} />
    </AdminFieldBinding>
  );
}
