"use client"

import { DndProvider } from "@vexcms/react/admin"

import { useDemoForm } from "~/lib/demoForm"
import { cn } from "~/lib/utils"

import { DEMO_COVER_DOCUMENT, type DemoAdminValues, type DemoFieldKey } from "./pipelineData"

/**
 * The demo's Admin pane body — the SAME `@vexcms/react/form` leaves a real
 * admin field uses (`useDemoForm`'s hook), so it reads exactly like the
 * admin it's modelled on, not a hand-drawn stand-in. Driven by the loop's
 * own progress: a field mounts the moment its line saves, pre-filled with
 * the demo's fixed sample value. Lives only inside the client-only
 * `DemoPipeline` island: the SSR-sent placeholder's first loop frame has
 * zero fields, so it never imports this (no `@vexcms/react/form`/
 * `DndProvider` in the initial route bundle — see
 * `check-site-bundle.mjs`'s deny list).
 *
 * @param props.live - True while the loop holds the finished file or is
 *   paused (Decision 4 / PROMPT Part D.1): every leaf drops `readOnly` and
 *   the form drops `inert`, so it's genuinely editable — nothing here is
 *   ever saved. Otherwise every leaf stays `readOnly` and the pane `inert`,
 *   matching the mid-type/rewinding frames it has nothing to hand off to.
 * @param props.rewinding - Fades the whole form (opacity only, inside the
 *   pane's own fixed height — Decision 4's "Admin form fields fade") while
 *   the loop's rewind is in flight.
 */
export function AdminFieldsPreview(props: {
  fields: readonly DemoFieldKey[]
  live: boolean
  rewinding?: boolean
  sample: DemoAdminValues
}) {
  const sample = props.sample
  const live = props.live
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
        <div className={cn("space-y-3 transition-opacity duration-[480ms]", props.rewinding && "opacity-0")} inert={live ? undefined : true}>
          {has("title") && (
            <form.AppField name="title">
              {(field) => <field.TextField label="Title" readOnly={!live} required />}
            </form.AppField>
          )}
          {has("slug") && (
            <form.AppField name="slug">{(field) => <field.TextField label="Slug" readOnly={!live} />}</form.AppField>
          )}
          {has("featured") && (
            <form.AppField name="featured">
              {(field) => <field.CheckboxField label="Featured" readOnly={!live} />}
            </form.AppField>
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
                  readOnly={!live}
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
                  readOnly={!live}
                  renderItem={({ name }) => (
                    <form.AppField name={name as "tags[0]"}>
                      {(itemField) => <itemField.TextField label="Tag value" readOnly={!live} />}
                    </form.AppField>
                  )}
                />
              )}
            </form.AppField>
          )}
          {has("minutes") && (
            <form.AppField name="minutes">
              {(field) => <field.NumberField label="Reading minutes" readOnly={!live} />}
            </form.AppField>
          )}
        </div>
      </form.AppForm>
    </DndProvider>
  )
}
