"use client";

import { useState, type ReactNode } from "react";
import { useStore } from "@tanstack/react-form";
import { formatBytes, formatMimeType } from "@vexcms/core";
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
import { cn } from "../utils/cn";
import type { BaseFormFieldProps } from "./types";

/** One resolved file for {@link UploadField}'s filled state or picker results. */
export interface UploadFieldDocument {
  /** The media document's id. */
  id: string;
  filename: string;
  mimeType: string;
  /** File size in bytes. */
  size: number;
  alt: string;
  /** `null` until the document's thumbnail URL has resolved. */
  thumbnailUrl: string | null;
}

/** Props for {@link UploadField}. */
export interface UploadFieldProps extends BaseFormFieldProps<string[] | string | undefined> {
  /** `false` (default) caps the selection at one file. */
  hasMany?: boolean;
  /** Caps the number of selected files when `hasMany`. */
  max?: number;
  /** Informational only — the picker never uploads a raw file itself. */
  accept?: string;
  /** Collection labels shown on the empty/filled/picker buttons. */
  collectionLabel: { singular: string; plural: string };
  /** Resolved documents for the field's CURRENT value, in value order. */
  documents: UploadFieldDocument[];
  /** The picker's current result page. */
  searchResults: UploadFieldDocument[];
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
  /** Hides the "Upload new" button. */
  disableCreate?: boolean;
  /** Opens the caller's own upload flow — a plain-props leaf cannot itself perform a Convex storage upload. */
  onCreate?: () => void;
  /** Controls the picker's open state — omit for the leaf's own local state (the common case: a demo form, or an admin field with no deep link to wire). */
  isPickerOpen?: boolean;
  /** Notified on every open/close request, controlled or not — an admin field wires this (+ `isPickerOpen`) to its own deep-linkable state. */
  onPickerOpenChange?: (isPickerOpen: boolean) => void;
}

function UploadThumbnail(props: { doc: UploadFieldDocument; size?: number }): ReactNode {
  const isImage = props.doc.mimeType.startsWith("image/") && props.doc.mimeType !== "image/svg+xml";
  const boxStyle = props.size !== undefined ? { width: props.size, height: props.size } : undefined;
  const boxClassName = props.size !== undefined ? "shrink-0" : "h-full w-full";
  if (isImage && props.doc.thumbnailUrl) {
    return (
      <img
        src={props.doc.thumbnailUrl}
        alt={props.doc.alt || props.doc.filename}
        style={boxStyle}
        className={cn(boxClassName, "rounded-sm object-cover")}
      />
    );
  }
  const iconName = props.doc.mimeType.startsWith("video/")
    ? "Video"
    : props.doc.mimeType.startsWith("audio/")
      ? "Music"
      : "File";
  return (
    <div style={boxStyle} className={cn(boxClassName, "flex items-center justify-center rounded-sm bg-muted")}>
      <Icon name={iconName} size={props.size ? Math.round(props.size * 0.5) : 24} className="text-muted-foreground" />
    </div>
  );
}

function UploadFieldRow(props: {
  doc: UploadFieldDocument;
  readOnly?: boolean;
  showDragHandle?: boolean;
  onRemove: () => void;
}): ReactNode {
  return (
    <div className="flex items-center justify-between gap-2 rounded border-2 border-border px-2">
      <div className="flex min-w-0 flex-1 items-center gap-2 font-mono">
        {props.showDragHandle && (
          <DragHandle disabled={props.readOnly} aria-label={`Reorder ${props.doc.filename}`} />
        )}
        <UploadThumbnail doc={props.doc} size={44} />
        <div className="min-w-0">
          <div className={cn("truncate text-sm", props.readOnly && "opacity-50")} title={props.doc.filename}>
            {props.doc.filename}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {formatMimeType(props.doc.mimeType)} · {formatBytes(props.doc.size)}
          </div>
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

function UploadFieldEmptyState(props: {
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
          Browse {props.collectionLabel.plural}
        </Button>
        {!props.disableCreate && props.onCreate && (
          <Button variant="ghost" size="sm" icon="Upload" onClick={props.onCreate} disabled={props.readOnly}>
            Upload new {props.collectionLabel.singular.toLowerCase()}
          </Button>
        )}
      </div>
    </div>
  );
}

function UploadFieldFilledState(props: {
  hasMany: boolean;
  readOnly?: boolean;
  documents: UploadFieldDocument[];
  collectionLabel: { singular: string; plural: string };
  atMax: boolean;
  max?: number;
  fieldName: string;
  onRemove: (id: string) => void;
  onClear: () => void;
  onReorder?: (from: number, to: number) => void;
  onBrowse: () => void;
}): ReactNode {
  return (
    <div className="flex flex-col gap-2">
      {props.hasMany && props.onReorder ? (
        <Droppable id={`upload-${props.fieldName}`} onReorder={props.onReorder}>
          {props.documents.map((doc, index) => (
            <Draggable key={doc.id} id={doc.id} index={index} isDragDisabled={props.readOnly}>
              <UploadFieldRow doc={doc} readOnly={props.readOnly} showDragHandle onRemove={() => props.onRemove(doc.id)} />
            </Draggable>
          ))}
        </Droppable>
      ) : (
        <div className="flex flex-col gap-2">
          {props.documents.map((doc) => (
            <UploadFieldRow key={doc.id} doc={doc} readOnly={props.readOnly} onRemove={() => props.onRemove(doc.id)} />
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
          {props.hasMany ? `Select ${props.collectionLabel.plural}` : "Replace"}
        </Button>
        {props.hasMany && (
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
        )}
        {props.hasMany && props.max !== undefined && (
          <span className={cn("ml-auto font-mono text-[11px]", props.atMax ? "text-destructive" : "text-muted-foreground")}>
            {props.documents.length}/{props.max}
          </span>
        )}
      </div>
    </div>
  );
}

function UploadFieldPicker(props: {
  collectionLabel: { singular: string; plural: string };
  hasMany: boolean;
  initialSelectedIds: string[];
  max?: number;
  searchResults: UploadFieldDocument[];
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
            <Icon name="Image" size={20} />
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
          <div className="grid h-full grid-cols-4 gap-2 py-2">
            {props.isLoading && props.searchResults.length === 0 ? (
              Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-sm" />)
            ) : props.searchResults.length === 0 ? (
              <div className="col-span-4 flex h-full items-center justify-center p-4 text-center text-xs text-muted-foreground">
                No {props.collectionLabel.plural.toLowerCase()} found
              </div>
            ) : (
              props.searchResults.map((doc) => {
                const isSelected = selectedIds.includes(doc.id);
                const disabled = props.hasMany && !isSelected && atMax;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => toggle(doc.id)}
                    disabled={disabled}
                    aria-pressed={isSelected}
                    title={doc.filename}
                    className={cn(
                      "relative aspect-square overflow-hidden rounded-sm border-2",
                      isSelected ? "border-primary" : "border-transparent hover:border-input",
                      "disabled:cursor-not-allowed disabled:opacity-50",
                    )}
                  >
                    <UploadThumbnail doc={doc} />
                  </button>
                );
              })
            )}
          </div>
          {props.hasMore && (
            <Button
              variant="ghost"
              size="sm"
              onClick={props.onLoadMore}
              isPending={props.isLoading}
              className="mt-2 self-center"
            >
              Load more
            </Button>
          )}
        </ScrollSection>
        <div className="flex items-center justify-between pt-4">
          <p className="pt-2 text-xs text-muted-foreground">{selectedIds.length} selected</p>
          <div className="flex gap-2">
            {!props.disableCreate && props.onCreate && (
              <Button variant="ghost" icon="Upload" onClick={props.onCreate}>
                Upload new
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
 * An upload field bound to the nearest `<form.AppField name="...">`. Stores
 * `string[]` of media-document ids by default; `hasMany: false` (the
 * default) caps the selection at one, storing a bare `string | undefined`
 * instead. Composes an empty state (Browse/Upload buttons), a filled state
 * (one row per {@link UploadFieldDocument}, reorderable when `hasMany`),
 * and a self-contained picker dialog fed by `searchResults`/`onSearch`/
 * `onLoadMore`/`isLoading` — the caller supplies the data, this leaf owns
 * no Convex access and commits every mutation (select, remove, clear,
 * reorder) through its own bound field directly.
 *
 * @param props - See {@link UploadFieldProps} and {@link BaseFormFieldProps}.
 * @returns The field's label/description, empty-or-filled body, and the picker while open.
 */
export function UploadField(props: UploadFieldProps): ReactNode {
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
        <UploadFieldEmptyState
          readOnly={props.readOnly}
          collectionLabel={props.collectionLabel}
          disableCreate={props.disableCreate}
          onBrowse={() => setPickerOpen(true)}
          onCreate={props.onCreate}
        />
      ) : (
        <UploadFieldFilledState
          hasMany={Boolean(props.hasMany)}
          readOnly={props.readOnly}
          documents={props.documents}
          collectionLabel={props.collectionLabel}
          atMax={atMax}
          max={props.max}
          fieldName={field.name}
          onRemove={handleRemove}
          onClear={handleClear}
          onReorder={props.hasMany ? handleReorder : undefined}
          onBrowse={() => setPickerOpen(true)}
        />
      )}
      {props.after}
      {isPickerOpen && (
        <UploadFieldPicker
          collectionLabel={props.collectionLabel}
          hasMany={Boolean(props.hasMany)}
          initialSelectedIds={props.documents.map((doc) => doc.id)}
          max={props.max}
          searchResults={props.searchResults}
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
