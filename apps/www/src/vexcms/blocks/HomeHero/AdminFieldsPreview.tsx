"use client"

import { DndProvider } from "@vexcms/react/admin"

import { useDemoForm } from "~/lib/demoForm"

import { DEMO_COVER_DOCUMENT, type DemoAdminValues, type DemoFieldKey } from "./pipelineData"

/**
 * The demo's Admin pane body — the SAME `@vexcms/react/form` leaves a real
 * admin field uses (`useDemoForm`'s hook), so it reads exactly like the
 * admin it's modelled on, not a hand-drawn stand-in. Driven by the loop's
 * own progress rather than user input: a field mounts the moment its line
 * saves, pre-filled with the demo's fixed sample value, and the whole
 * pane is `inert` + every leaf `readOnly` — there's nothing to hand off
 * to. Lives only inside the client-only `DemoPipeline` island: the
 * SSR-sent placeholder's first loop frame has zero fields, so it never
 * imports this (no `@vexcms/react/form`/`DndProvider` in the initial
 * route bundle — see `check-site-bundle.mjs`'s deny list).
 */
export function AdminFieldsPreview(props: { fields: readonly DemoFieldKey[]; sample: DemoAdminValues }) {
  const sample = props.sample
  const form = useDemoForm({
    defaultValues: {
      cover: sample.cover ? DEMO_COVER_DOCUMENT.id : (undefined as string | undefined),
      featured: sample.featured,
      minutes: sample.minutes,
      slug: sample.slug,
      tags: sample.tags,
      title: sample.title,
    },
  })
  const has = (key: DemoFieldKey) => props.fields.includes(key)

  return (
    <DndProvider>
      <form.AppForm>
        <div className="space-y-3" inert>
          {has("title") && (
            <form.AppField name="title">{(field) => <field.TextField label="Title" readOnly required />}</form.AppField>
          )}
          {has("slug") && <form.AppField name="slug">{(field) => <field.TextField label="Slug" readOnly />}</form.AppField>}
          {has("featured") && (
            <form.AppField name="featured">{(field) => <field.CheckboxField label="Featured" readOnly />}</form.AppField>
          )}
          {has("cover") && (
            <form.AppField name="cover">
              {(field) => (
                <field.UploadField
                  accept="image/*"
                  collectionLabel={{ plural: "images", singular: "image" }}
                  disableCreate
                  documents={field.state.value ? [DEMO_COVER_DOCUMENT] : []}
                  hasMore={false}
                  isLoading={false}
                  label="Cover"
                  onLoadMore={() => undefined}
                  onSearch={() => undefined}
                  readOnly
                  searchResults={[]}
                />
              )}
            </form.AppField>
          )}
          {has("tags") && (
            <form.AppField mode="array" name="tags">
              {(field) => (
                <field.ArrayField
                  createItem={() => ""}
                  itemLabel="Tag"
                  label="Tags"
                  pluralLabel="tags"
                  readOnly
                  renderItem={({ name }) => (
                    <form.AppField name={name as "tags[0]"}>
                      {(itemField) => <itemField.TextField label="Tag value" readOnly />}
                    </form.AppField>
                  )}
                />
              )}
            </form.AppField>
          )}
          {has("minutes") && (
            <form.AppField name="minutes">{(field) => <field.NumberField label="Reading minutes" readOnly />}</form.AppField>
          )}
        </div>
      </form.AppForm>
    </DndProvider>
  )
}
