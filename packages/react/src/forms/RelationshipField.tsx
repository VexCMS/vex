"use client";

import { useState, type ReactNode } from "react";
import { format as formatDate } from "date-fns";
import { useStore } from "@tanstack/react-form";
import { useFieldContext, useFormContext } from "./formContext";
import { isFieldShowingError } from "./FormFieldLayout";
import { Button } from "../ui/button";
import { Icon } from "../ui/Icon";
import { Input } from "../ui/input";
import { Dialog, DialogContent } from "../ui/dialog";
import { ScrollSection } from "../ui/ScrollSection";
import { Skeleton } from "../ui/skeleton";
import { Droppable, Draggable, DragHandle } from "../ui/dnd";
import { FieldError, FieldGroupBox } from "../ui/field";
import { LocalDateTime } from "../ui/LocalDateTime";
import { cn } from "../utils/cn";
import type { BaseFormFieldProps } from "./types";

/** One resolved document for {@link RelationshipField}'s filled state or picker results. */
export interface RelationshipFieldDocument {
  id: string;
  /** The document's title — the admin's `doc[useAsTitle] ?? doc._id` text, used as the default preview. */
  title: string;
  /** Epoch ms, when the target collection has an `updatedAt` field. */
  updatedAt?: number;
}

/** A document/index pair passed to {@link RelationshipFieldProps.renderDocumentPreview}. */
export interface RelationshipFieldPreviewProps {
  document: RelationshipFieldDocument;
  /** The document's position within whichever list rendered it (filled rows or picker results) — NOT a cross-list identity. */
  index: number;
}

/** Props for {@link RelationshipField}. */
export interface RelationshipFieldProps extends BaseFormFieldProps<string[] | string | undefined> {
  /** `false` (default) caps the selection at one document. */
  hasMany?: boolean;
  /** Caps the number of selected documents when `hasMany`. */
  max?: number;
  /** Target collection labels shown on the empty/filled/picker buttons. */
  collectionLabel: { singular: string; plural: string };
  /** Resolved documents for the field's CURRENT value, in value order. */
  documents: RelationshipFieldDocument[];
  /** The picker's current result page. */
  searchResults: RelationshipFieldDocument[];
  /** Called with the picker's search text on every keystroke. */
  onSearch: (query: string) => void;
  /** Fetches the next page of `searchResults`. */
  onLoadMore: () => void;
  /** Whether another page of `searchResults` remains. */
  hasMore: boolean;
  /** Whether `searchResults` is currently (re)loading. */
  isLoading: boolean;
  /** Notified with the committed id(s) after a selection/remove/clear commits. */
  onSelect?: (ids: string[]) => void;
  /** Hides the "Create" button. */
  disableCreate?: boolean;
  /** Opens the caller's own create-document flow. */
  onCreate?: () => void;
  /** Controls the picker's open state — omit for the leaf's own local state (the common case: a demo form, or an admin field with no deep link to wire). */
  isPickerOpen?: boolean;
  /** Notified on every open/close request, controlled or not — an admin field wires this (+ `isPickerOpen`) to its own deep-linkable state. */
  onPickerOpenChange?: (isPickerOpen: boolean) => void;
  /**
   * Overrides each document's rendered preview, in both the filled rows
   * and the picker's result rows — same pattern as `BaseFormFieldProps.renderControl`.
   * An admin field fills this from a custom `fieldDef.admin.components.preview`;
   * omit for the default plain title text.
   */
  renderDocumentPreview?: (props: RelationshipFieldPreviewProps) => ReactNode;
}

function formatUpdatedAt(value: number): string {
  return formatDate(new Date(value), "MMM d, yyyy h:mm a");
}

function RelationshipFieldRow(props: {
  doc: RelationshipFieldDocument;
  index: number;
  readOnly?: boolean;
  showDragHandle?: boolean;
  renderPreview?: (props: RelationshipFieldPreviewProps) => ReactNode;
  onRemove: () => void;
}): ReactNode {
  return (
    <div className="flex items-center justify-between rounded border-2 border-border px-2">
      <div className="flex w-full items-center gap-2 font-mono">
        {props.showDragHandle && <DragHandle disabled={props.readOnly} aria-label={`Reorder ${props.doc.title}`} />}
        <div className="flex min-w-0 flex-col py-1.5">
          <span className={cn("truncate text-[13px]", props.readOnly && "opacity-50")} title={props.doc.title}>
            {props.renderPreview ? props.renderPreview({ document: props.doc, index: props.index }) : props.doc.title}
          </span>
          {props.doc.updatedAt !== undefined && (
            <span className="text-xs text-muted-foreground">
              Updated <LocalDateTime value={props.doc.updatedAt} format={formatUpdatedAt} />
            </span>
          )}
        </div>
      </div>
      <Button
        variant="ghost"
        className="p-0 transition-colors duration-300 hover:text-destructive"
        type="button"
        title="Remove"
        onClick={props.onRemove}
        disabled={props.readOnly}
        icon="X"
        iconPosition="center"
      />
    </div>
  );
}

function RelationshipFieldEmptyState(props: {
  readOnly?: boolean;
  collectionLabel: { singular: string; plural: string };
  disableCreate?: boolean;
  onBrowse: () => void;
  onCreate?: () => void;
}): ReactNode {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-input p-8 text-center">
      <p className="text-sm text-muted-foreground">No {props.collectionLabel.plural.toLowerCase()} selected</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="outline" size="sm" icon="Search" onClick={props.onBrowse} disabled={props.readOnly}>
          Select {props.collectionLabel.plural}
        </Button>
        {!props.disableCreate && props.onCreate && (
          <Button variant="ghost" size="sm" icon="Plus" onClick={props.onCreate} disabled={props.readOnly}>
            Create {props.collectionLabel.singular}
          </Button>
        )}
      </div>
    </div>
  );
}

function RelationshipFieldFilledState(props: {
  hasMany: boolean;
  readOnly?: boolean;
  documents: RelationshipFieldDocument[];
  collectionLabel: { singular: string; plural: string };
  atMax: boolean;
  max?: number;
  fieldName: string;
  renderPreview?: (props: RelationshipFieldPreviewProps) => ReactNode;
  onRemove: (id: string) => void;
  onClear: () => void;
  onReorder?: (from: number, to: number) => void;
  onBrowse: () => void;
}): ReactNode {
  return (
    <div className="flex flex-col gap-2">
      {props.hasMany && props.onReorder ? (
        <Droppable id={`relationship-${props.fieldName}`} onReorder={props.onReorder}>
          {props.documents.map((doc, index) => (
            <Draggable key={doc.id} id={doc.id} index={index} isDragDisabled={props.readOnly}>
              <RelationshipFieldRow
                doc={doc}
                index={index}
                renderPreview={props.renderPreview}
                readOnly={props.readOnly}
                showDragHandle
                onRemove={() => props.onRemove(doc.id)}
              />
            </Draggable>
          ))}
        </Droppable>
      ) : (
        <div className="flex flex-col gap-2">
          {props.documents.map((doc, index) => (
            <RelationshipFieldRow
              key={doc.id}
              doc={doc}
              index={index}
              renderPreview={props.renderPreview}
              readOnly={props.readOnly}
              onRemove={() => props.onRemove(doc.id)}
            />
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={props.onBrowse}
          disabled={props.readOnly || props.atMax}
          icon="FilePenLine"
        >
          Select {props.collectionLabel.plural}
        </Button>
        <Button
          variant="ghost"
          className="transition-all duration-300 hover:text-destructive"
          size="sm"
          onClick={props.onClear}
          disabled={props.readOnly || props.documents.length === 0}
          icon="X"
        >
          Clear
        </Button>
        {props.hasMany && props.max !== undefined && (
          <span className={cn("ml-auto font-mono text-[11px]", props.atMax ? "text-destructive" : "text-muted-foreground")}>
            {props.documents.length}/{props.max}
          </span>
        )}
      </div>
    </div>
  );
}

function RelationshipFieldPicker(props: {
  collectionLabel: { singular: string; plural: string };
  hasMany: boolean;
  initialSelectedIds: string[];
  max?: number;
  searchResults: RelationshipFieldDocument[];
  renderPreview?: (props: RelationshipFieldPreviewProps) => ReactNode;
  onSearch: (query: string) => void;
  onLoadMore: () => void;
  hasMore: boolean;
  isLoading: boolean;
  disableCreate?: boolean;
  onCreate?: () => void;
  onSelect: (ids: string[]) => void;
  onCancel: () => void;
}): ReactNode {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(props.initialSelectedIds);
  const atMax = props.max !== undefined && selectedIds.length >= props.max;

  function handleSearchChange(value: string) {
    setSearch(value);
    props.onSearch(value);
  }
  function toggle(id: string) {
    if (props.hasMany) {
      setSelectedIds((current) =>
        current.includes(id) ? current.filter((existing) => existing !== id) : atMax ? current : [...current, id],
      );
    } else {
      setSelectedIds((current) => (current[0] === id ? [] : [id]));
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && props.onCancel()}>
      <DialogContent className="w-[90svw] !max-w-2xl">
        <div className="flex items-center gap-4">
          <div className="flex h-8 w-8 flex-none items-center justify-center rounded bg-accent text-accent-foreground">
            <Icon name="Link" size={20} />
          </div>
          <h1 className="font-mono">Select {props.collectionLabel.plural}</h1>
        </div>
        <div className="border-b border-border p-2">
          <Input
            type="text"
            placeholder={`Search ${props.collectionLabel.plural}…`}
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            isPending={props.isLoading}
          />
        </div>
        <ScrollSection height={360} className="p-0">
          <div className="flex h-full flex-col gap-2 py-2">
            {props.isLoading && props.searchResults.length === 0 ? (
              Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-full rounded" />)
            ) : props.searchResults.length === 0 ? (
              <div className="flex flex-1 items-center justify-center p-4 text-center text-xs text-muted-foreground">
                No {props.collectionLabel.plural.toLowerCase()} found
              </div>
            ) : (
              <>
                {props.searchResults.map((doc, index) => {
                  const isSelected = selectedIds.includes(doc.id);
                  const disabled = props.hasMany && !isSelected && atMax;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => toggle(doc.id)}
                      disabled={disabled}
                      aria-pressed={isSelected}
                      className={cn(
                        isSelected && "bg-accent text-accent-foreground",
                        "flex w-full items-center gap-2 rounded px-3 py-1.5 text-left text-[13px] hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50",
                      )}
                    >
                      {props.hasMany && (
                        <span
                          className={cn(
                            "grid h-4 w-4 flex-shrink-0 place-items-center rounded-sm border border-primary",
                            isSelected ? "bg-primary text-primary-foreground" : "border-input",
                          )}
                        >
                          {isSelected && <span className="text-[10px]">✓</span>}
                        </span>
                      )}
                      <span className="flex-1 truncate">
                        {props.renderPreview ? props.renderPreview({ document: doc, index }) : doc.title}
                      </span>
                    </button>
                  );
                })}
                {props.hasMore && (
                  <Button variant="ghost" size="sm" onClick={props.onLoadMore} isPending={props.isLoading} className="self-center">
                    Load more
                  </Button>
                )}
              </>
            )}
          </div>
        </ScrollSection>
        <div className="flex items-center justify-between pt-4">
          <p className="pt-2 text-xs text-muted-foreground">{selectedIds.length} selected</p>
          <div className="flex gap-2">
            {!props.disableCreate && props.onCreate && (
              <Button variant="ghost" icon="Plus" onClick={props.onCreate}>
                Create {props.collectionLabel.singular}
              </Button>
            )}
            <Button variant="outline" onClick={props.onCancel}>
              Cancel
            </Button>
            <Button onClick={() => props.onSelect(selectedIds)}>
              {props.hasMany && selectedIds.length > 1 ? `Select ${selectedIds.length}` : "Select"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * A relationship field bound to the nearest `<form.AppField name="...">`.
 * Stores `string[]` of target-document ids by default; `hasMany: false`
 * (the default) caps the selection at one, storing a bare
 * `string | undefined` instead. Same empty/filled/picker composition as
 * {@link UploadField} — the caller supplies resolved titles (or a
 * `renderDocumentPreview` override), this leaf owns no Convex access and
 * commits every mutation through its own bound field directly.
 *
 * @param props - See {@link RelationshipFieldProps} and {@link BaseFormFieldProps}.
 * @returns The field's label/description, empty-or-filled body, and the picker while open.
 */
export function RelationshipField(props: RelationshipFieldProps): ReactNode {
  const field = useFieldContext<string[] | string | undefined>();
  const form = useFormContext();
  const submissionAttempts = useStore(form.store, (state) => state.submissionAttempts);
  const [uncontrolledIsPickerOpen, setUncontrolledIsPickerOpen] = useState(false);
  const isPickerOpen = props.isPickerOpen ?? uncontrolledIsPickerOpen;
  const label = props.label ?? field.name;
  const atMax = props.max !== undefined && props.documents.length >= props.max;
  const labelId = `${field.name}-label`;
  const showError = isFieldShowingError({ field, submissionAttempts });
  const errorMessage =
    typeof field.state.meta.errors[0] === "string"
      ? field.state.meta.errors[0]
      : (field.state.meta.errors[0] as { message?: string } | undefined)?.message;

  function setPickerOpen(next: boolean) {
    props.onPickerOpenChange?.(next);
    if (props.isPickerOpen === undefined) setUncontrolledIsPickerOpen(next);
  }
  function commit(ids: string[]) {
    field.handleChange(props.hasMany ? ids : ids[0]);
    props.onSelect?.(ids);
  }
  function handleRemove(id: string) {
    commit(props.hasMany ? props.documents.filter((doc) => doc.id !== id).map((doc) => doc.id) : []);
  }
  function handleClear() {
    commit([]);
  }
  function handleReorder(from: number, to: number) {
    field.moveValue(from, to);
  }
  function handlePickerSelect(ids: string[]) {
    setPickerOpen(false);
    commit(ids);
  }

  const labelNode = (
    <span
      id={labelId}
      className="relative flex min-h-8 items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]/field:pointer-events-none group-data-[disabled=true]/field:opacity-50"
    >
      {props.index !== undefined ? `[${props.index + 1}] - ` : ""}
      {label}
      {props.required && <span className="text-red-500">*</span>}
    </span>
  );

  return (
    <FieldGroupBox
      labelId={labelId}
      label={labelNode}
      description={props.description}
      disabled={props.readOnly}
      error={showError && <FieldError role="alert">{errorMessage}</FieldError>}
      className={props.className}
    >
      {props.before}
      {props.documents.length === 0 ? (
        <RelationshipFieldEmptyState
          readOnly={props.readOnly}
          collectionLabel={props.collectionLabel}
          disableCreate={props.disableCreate}
          onBrowse={() => setPickerOpen(true)}
          onCreate={props.onCreate}
        />
      ) : (
        <RelationshipFieldFilledState
          hasMany={Boolean(props.hasMany)}
          readOnly={props.readOnly}
          documents={props.documents}
          collectionLabel={props.collectionLabel}
          atMax={atMax}
          max={props.max}
          fieldName={field.name}
          renderPreview={props.renderDocumentPreview}
          onRemove={handleRemove}
          onClear={handleClear}
          onReorder={props.hasMany ? handleReorder : undefined}
          onBrowse={() => setPickerOpen(true)}
        />
      )}
      {props.after}
      {isPickerOpen && (
        <RelationshipFieldPicker
          collectionLabel={props.collectionLabel}
          hasMany={Boolean(props.hasMany)}
          initialSelectedIds={props.documents.map((doc) => doc.id)}
          max={props.max}
          searchResults={props.searchResults}
          renderPreview={props.renderDocumentPreview}
          onSearch={props.onSearch}
          onLoadMore={props.onLoadMore}
          hasMore={props.hasMore}
          isLoading={props.isLoading}
          disableCreate={props.disableCreate}
          onCreate={props.onCreate}
          onSelect={handlePickerSelect}
          onCancel={() => setPickerOpen(false)}
        />
      )}
    </FieldGroupBox>
  );
}
