"use client"

import type { AppFieldExtendedReactFormApi } from "@tanstack/react-form"
import type { ComponentType, ReactNode } from "react"
import { Suspense, useMemo, useState } from "react"

import {
  color,
  colorFieldToInputSchema,
  email,
  emailFieldToInputSchema,
  number,
  numberFieldToInputSchema,
  url,
  urlFieldToInputSchema,
  type RichTextDocument,
} from "@vexcms/core"
import { ActionsMenu, SurfacedAction } from "@vexcms/react"
import { ArrowDownIcon, ArrowUpIcon, CopyIcon, TrashIcon } from "lucide-react"
import { plateEditor } from "@vexcms/richtext-plate"

import {
  FIELD_EXPLORER_AUTHORS,
  FIELD_EXPLORER_BLOCK_TYPES,
  FIELD_EXPLORER_IMAGES,
  type FieldExplorerAuthor,
  type FieldExplorerBlockFieldSpec,
  type FieldExplorerImage,
} from "./sampleData"
import {
  FIELD_EXPLORER_TYPES,
  type FieldExplorerHighlight,
  type FieldExplorerSampleBlock,
  type FieldExplorerType,
} from "./fieldTypeCatalog"

const PRODUCT_STATUS_OPTIONS = [
  { label: "Draft", value: "draft" },
  { label: "Active", value: "active" },
  { label: "Archived", value: "archived" },
]

/**
 * On-blur validators for the format-checked chips (`number`'s min/max,
 * `url`/`email`'s address format, `color`'s notation) — the same Zod
 * schemas `useFieldsForm` wires for every real admin field, built from a
 * `field()` def matching each chip's own "You write" config line
 * (`fieldTypeCatalog.ts`'s `FIELD_EXPLORER_CONFIGS`) byte-for-byte, so an
 * out-of-range/malformed value reports the identical admin-form error on
 * blur rather than relying on the native `<input min max>` attributes
 * (which clamp silently, with no message).
 */
const NUMBER_VALIDATOR = numberFieldToInputSchema({
  field: number({ label: "Price", description: "Monthly price in USD.", min: 1, max: 999 }),
})
const URL_VALIDATOR = urlFieldToInputSchema({ field: url({ label: "Website" }) })
const EMAIL_VALIDATOR = emailFieldToInputSchema({ field: email({ label: "Support Email" }) })
const COLOR_VALIDATOR = colorFieldToInputSchema({ field: color({ label: "Brand Color" }) })

/** Each block type's own example fields (`sampleData.ts`'s `FIELD_EXPLORER_BLOCK_TYPES`), keyed by `blockType` — used by `BlocksRenderer` to render real fields matching each sample block's name instead of a bare label. */
const BLOCK_FIELD_SPECS: Record<string, readonly FieldExplorerBlockFieldSpec[]> = Object.fromEntries(
  FIELD_EXPLORER_BLOCK_TYPES.map((type) => [type.type, type.fields]),
)

/**
 * Opaque form-with-leaves API type — every chip's `useDemoForm` instance,
 * generics erased to `any` the same way `@vexcms/react/form`'s own
 * `AnyFormApi` erases `ReactFormExtendedApi`'s. Built from
 * `AppFieldExtendedReactFormApi` rather than that `AnyFormApi` because this
 * type needs `.AppField`/`.AppForm`, which a bare `ReactFormExtendedApi`
 * (what `AnyFormApi` wraps) doesn't expose — those are only added by
 * `createFormHook`'s per-consumer `useAppForm`, which www's own
 * `useDemoForm` is.
 */
export type AnyAppFormApi = AppFieldExtendedReactFormApi<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  any, any, any, any, any, any, any, any, any, any, any, any, any, any
>

/**
 * One chip's field callback parameter — only the members every renderer
 * below actually reads off a TanStack `FieldApi` (`name`, `state.value`,
 * `handleChange`, `handleBlur`), intersected with every leaf component
 * `useDemoForm` registers (`field.TextField`, `field.NumberField`, …).
 * `@tanstack/form-core`'s own `FieldApi` isn't used here — it's only a
 * transitive dependency of `@tanstack/react-form`, not a direct one, and
 * its 23 validator generics would need the same erasure as
 * {@link AnyAppFormApi} above for no extra precision: every renderer below
 * already narrows `state.value` itself with its own cast.
 */
export type AnyAppFieldApi = Record<string, ComponentType<FieldComponentPassthroughProps>> & {
  name: string
  state: { value: unknown; meta: Record<string, unknown> }
  handleChange: (value: unknown) => void
  handleBlur: () => void
}

/** Every leaf component's own props flow through unchecked — `AnyAppFieldApi`'s whole point is being the one erased seam a generic `createFormHook` leaf map can't otherwise cross. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FieldComponentPassthroughProps = any
/** Props every type renderer below receives — the active chip's live form. */
export interface FieldExplorerRendererProps {
  form: AnyAppFormApi
}

function TextRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => (
        <field.TextField label="Name" required description="Product name." />
      )}
    </form.AppField>
  )
}

function TextareaRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => (
        <field.TextareaField
          label="Description"
          maxLength={500}
          rows={3}
          className="[&_textarea]:max-h-28 [&_textarea]:overflow-y-auto"
        />
      )}
    </form.AppField>
  )
}

function NumberRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value" validators={{ onBlur: NUMBER_VALIDATOR }}>
      {(field: AnyAppFieldApi) => (
        <field.NumberField
          label="Price"
          description="Monthly price in USD."
          min={1}
          max={999}
        />
      )}
    </form.AppField>
  )
}

function CheckboxRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => (
        <field.CheckboxField
          label="Archived"
          description="Hidden from the Catalog and Pricing views."
        />
      )}
    </form.AppField>
  )
}

function SelectRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => (
        <field.SelectField label="Status" required scalar options={PRODUCT_STATUS_OPTIONS} />
      )}
    </form.AppField>
  )
}

function DateRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => <field.DateField label="Launched On" use12HourFormat />}
    </form.AppField>
  )
}

function UrlRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value" validators={{ onBlur: URL_VALIDATOR }}>
      {(field: AnyAppFieldApi) => <field.UrlField label="Website" />}
    </form.AppField>
  )
}

function EmailRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value" validators={{ onBlur: EMAIL_VALIDATOR }}>
      {(field: AnyAppFieldApi) => <field.EmailField label="Support Email" />}
    </form.AppField>
  )
}

function ColorRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value" validators={{ onBlur: COLOR_VALIDATOR }}>
      {(field: AnyAppFieldApi) => <field.ColorField label="Brand Color" />}
    </form.AppField>
  )
}

/** Filters a sample list by a case-insensitive substring of its display text. */
function filterByText<T>(items: readonly T[], query: string, text: (item: T) => string): T[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return [...items]
  return items.filter((item) => text(item).toLowerCase().includes(needle))
}

function UploadRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  const [query, setQuery] = useState("")
  const results = useMemo(
    () => filterByText(FIELD_EXPLORER_IMAGES, query, (image) => image.filename),
    [query],
  )
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => {
        const current = field.state.value as string | undefined
        const documents: FieldExplorerImage[] = current
          ? FIELD_EXPLORER_IMAGES.filter((image) => image.id === current)
          : []
        return (
          <field.UploadField
            label="Cover"
            collectionLabel={{ singular: "Image", plural: "Images" }}
            documents={documents}
            searchResults={results}
            onSearch={setQuery}
            onLoadMore={() => undefined}
            hasMore={false}
            isLoading={false}
            onSelect={() => setQuery("")}
            disableCreate
          />
        )
      }}
    </form.AppField>
  )
}

function RelationshipRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  const [query, setQuery] = useState("")
  const results = useMemo(
    () => filterByText(FIELD_EXPLORER_AUTHORS, query, (author) => author.title),
    [query],
  )
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => {
        const current = (field.state.value as string[] | undefined) ?? []
        // `documents` must render in the field's OWN value order (the
        // leaf's own contract: "Resolved documents for the field's CURRENT
        // value, in value order") — filtering the static author list keeps
        // ITS order instead, silently discarding every reorder the moment
        // this re-renders (every keystroke/blur), which is why a drag
        // reorder looked like it "snapped back".
        const documents: FieldExplorerAuthor[] = current
          .map((id) => FIELD_EXPLORER_AUTHORS.find((author) => author.id === id))
          .filter((author): author is FieldExplorerAuthor => author !== undefined)
        return (
          <field.RelationshipField
            label="Authors"
            hasMany
            collectionLabel={{ singular: "Author", plural: "Authors" }}
            documents={documents}
            searchResults={results}
            onSearch={setQuery}
            onLoadMore={() => undefined}
            hasMore={false}
            isLoading={false}
            onSelect={() => setQuery("")}
            disableCreate
          />
        )
      }}
    </form.AppField>
  )
}

function GroupRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => (
        <field.GroupField label="Specs" fieldCount={2}>
          <form.AppField name="value.sku">
            {(sku: AnyAppFieldApi) => <sku.TextField label="SKU" />}
          </form.AppField>
          <form.AppField name="value.weightGrams">
            {(weight: AnyAppFieldApi) => <weight.NumberField label="Weight (g)" />}
          </form.AppField>
        </field.GroupField>
      )}
    </form.AppField>
  )
}

function ArrayRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField mode="array" name="value">
      {(field: AnyAppFieldApi) => (
        <field.ArrayField
          label="Highlights"
          itemLabel="Highlight"
          pluralLabel="highlights"
          itemsHaveOwnHeader
          createItem={(): FieldExplorerHighlight => ({ title: "", detail: "" })}
          renderItem={({ name, index }: { name: string; index: number }) => (
            <form.AppField name={name as "value[0]"}>
              {(item: AnyAppFieldApi) => (
                <item.GroupField label="Highlight" fieldCount={2} index={index} defaultOpen={false}>
                  <form.AppField name={`${name}.title` as "value[0].title"}>
                    {(title: AnyAppFieldApi) => <title.TextField label="Title" required />}
                  </form.AppField>
                  <form.AppField name={`${name}.detail` as "value[0].detail"}>
                    {(detail: AnyAppFieldApi) => <detail.TextField label="Detail" />}
                  </form.AppField>
                </item.GroupField>
              )}
            </form.AppField>
          )}
          itemActions={({
            index,
            itemCount,
            placement,
            onDuplicate,
            onMoveUp,
            onMoveDown,
            onRemove,
          }: {
            index: number
            itemCount: number
            placement: "inline" | "menu"
            onDuplicate: () => void
            onMoveUp: () => void
            onMoveDown: () => void
            onRemove: () => void
          }) => {
            const actions = (
              <>
                <SurfacedAction
                  placement={placement}
                  icon={<CopyIcon className="size-4" />}
                  label="Duplicate"
                  ariaLabel={`Duplicate item ${index + 1} from Highlights`}
                  disabled={false}
                  onClick={onDuplicate}
                />
                <SurfacedAction
                  placement={placement}
                  icon={<ArrowUpIcon className="size-4" />}
                  label="Move up"
                  ariaLabel={`Move item ${index + 1} up`}
                  disabled={index === 0}
                  onClick={onMoveUp}
                />
                <SurfacedAction
                  placement={placement}
                  icon={<ArrowDownIcon className="size-4" />}
                  label="Move down"
                  ariaLabel={`Move item ${index + 1} down`}
                  disabled={index === itemCount - 1}
                  onClick={onMoveDown}
                />
                <SurfacedAction
                  placement={placement}
                  icon={<TrashIcon className="size-4" />}
                  label="Remove"
                  ariaLabel={`Remove item ${index + 1} from Highlights`}
                  disabled={false}
                  onClick={onRemove}
                  destructive
                />
              </>
            )
            return placement === "menu" ? (
              <ActionsMenu label={`Item ${index + 1} actions`}>{actions}</ActionsMenu>
            ) : (
              actions
            )
          }}
        />
      )}
    </form.AppField>
  )
}

function BlocksRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  const blockTypes = useMemo(
    () =>
      FIELD_EXPLORER_BLOCK_TYPES.map((type) => ({
        type: type.type,
        label: type.label,
        defaultCollapsed: true,
        newBlock: (): FieldExplorerSampleBlock => ({
          id: crypto.randomUUID(),
          blockType: type.type,
          blockName: type.label,
          fields: Object.fromEntries(type.fields.map((spec) => [spec.key, ""])),
        }),
      })),
    [],
  )
  return (
    <form.AppField mode="array" name="value">
      {(field: AnyAppFieldApi) => (
        <field.BlocksField
          label="Content"
          blockTypes={blockTypes}
          renderBlock={({ name, block }: { name: string; block: FieldExplorerSampleBlock }) => {
            const specs = BLOCK_FIELD_SPECS[block.blockType] ?? []
            return (
              <div className="flex flex-col gap-3">
                {specs.map((spec) => (
                  <form.AppField key={spec.key} name={`${name}.fields.${spec.key}` as "value[0].fields.heading"}>
                    {(fieldApi: AnyAppFieldApi) =>
                      spec.kind === "textarea" ? (
                        <fieldApi.TextareaField label={spec.label} rows={2} />
                      ) : spec.kind === "url" ? (
                        <fieldApi.UrlField label={spec.label} />
                      ) : (
                        <fieldApi.TextField label={spec.label} />
                      )
                    }
                  </form.AppField>
                ))}
              </div>
            )
          }}
        />
      )}
    </form.AppField>
  )
}

/**
 * `plateEditor()` must be called from INSIDE a component, not hoisted to a
 * module-level const — this chunk only ever loads behind
 * `FieldExplorerIsland`'s `React.lazy` split point, and a module-scope call
 * there gets its result's `editorComponent` renamed to the enclosing
 * binding's own name by the dev bundler's Fast Refresh instrumentation
 * (observed: a `richTextEditorComponent` module const made `editorComponent`
 * report `.name === "richTextEditorComponent"`), which React then reads as a
 * literal (lowercase-compared) HTML tag string instead of a function
 * component — render failure, no error boundary catch, blank stage. Memoized
 * per mount instead so the editor chunk isn't re-imported on every render.
 */
function RichtextRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  const Editor = useMemo(() => plateEditor().editorComponent, [])
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => (
        <div>
          <p className="mb-2 text-sm font-medium text-foreground">Body</p>
          <Suspense fallback={<div className="h-24 rounded-md border border-border" />}>
            <Editor
              value={field.state.value as RichTextDocument}
              onChange={field.handleChange}
              name={field.name}
              label="Body"
            />
          </Suspense>
        </div>
      )}
    </form.AppField>
  )
}

function JsonRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => (
        <field.JsonField label="Metadata" description="Arbitrary integration metadata blob." />
      )}
    </form.AppField>
  )
}

function KeyValueRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => (
        <field.KeyValueField
          label="Scores"
          keyLabel="Key"
          valueLabel="Score"
          entryLabel="Score"
          pluralLabel="scores"
          createValue={() => 0}
          renderKey={({ row, onChange }: { row: { key: string }; onChange: (key: string) => void }) => (
            <input
              aria-label="Key"
              className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              value={row.key}
              onChange={(event) => onChange(event.target.value)}
            />
          )}
          renderValue={({
            row,
            onChange,
          }: {
            row: { value: number }
            onChange: (value: number) => void
          }) => (
            <input
              aria-label="Score"
              type="number"
              required
              className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              value={row.value}
              onChange={(event) => onChange(Number(event.target.value))}
            />
          )}
        />
      )}
    </form.AppField>
  )
}

function BytesRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => <field.BytesField label="Payload" />}
    </form.AppField>
  )
}

function VariantRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value.kind">
      {(kindField: AnyAppFieldApi) => {
        const kind = (kindField.state.value as "email" | "sms" | undefined) ?? "email"
        return (
          <kindField.VariantField
            label="Notification channel"
            discriminated
            options={[
              { key: "email", label: "Email" },
              { key: "sms", label: "SMS" },
            ]}
            activeKey={kind}
            onActiveKeyChange={(key: string) => kindField.handleChange(key)}
          >
            {kind === "email" ? (
              <form.AppField name="value.address">
                {(address: AnyAppFieldApi) => <address.TextField label="address" required />}
              </form.AppField>
            ) : (
              <form.AppField name="value.phoneNumber">
                {(phone: AnyAppFieldApi) => <phone.TextField label="phoneNumber" required />}
              </form.AppField>
            )}
          </kindField.VariantField>
        )
      }}
    </form.AppField>
  )
}

function CommitTsRenderer({ form }: FieldExplorerRendererProps): ReactNode {
  return (
    <form.AppField name="value">
      {(field: AnyAppFieldApi) => <field.CommitTsField label="publishedCommitTs" />}
    </form.AppField>
  )
}

/** Generic type → leaf mapping: one component per chip, each reading/writing `form`'s `value` field. */
export const FIELD_EXPLORER_RENDERERS: Record<FieldExplorerType, ComponentType<FieldExplorerRendererProps>> = {
  text: TextRenderer,
  textarea: TextareaRenderer,
  number: NumberRenderer,
  checkbox: CheckboxRenderer,
  select: SelectRenderer,
  date: DateRenderer,
  url: UrlRenderer,
  email: EmailRenderer,
  color: ColorRenderer,
  upload: UploadRenderer,
  relationship: RelationshipRenderer,
  group: GroupRenderer,
  array: ArrayRenderer,
  blocks: BlocksRenderer,
  richtext: RichtextRenderer,
  json: JsonRenderer,
  keyValue: KeyValueRenderer,
  bytes: BytesRenderer,
  variant: VariantRenderer,
  commitTs: CommitTsRenderer,
}
