import { array, checkbox, defineCollection, defineConfig, generateVexSchema, number, text, upload } from "@vexcms/core"
import { defineMediaCollection } from "@vexcms/file-storage-convex/client"
import { describe, expect, it } from "vitest"

import { buildSchemaLines, DEMO_FIELD_ORDER } from "./pipelineData"

function extractTable(source: string, tableName: string): string {
  const start = source.indexOf(`export const ${tableName} = defineTable({`)
  if (start === -1) {throw new Error(`"${tableName}" table not found in: ${source}`)}
  const rest = source.slice(start)
  const nextExport = rest.indexOf("\nexport const", 1)
  const slice = nextExport === -1 ? rest : rest.slice(0, nextExport)
  // Whitespace-insensitive, not just whitespace-collapsing: `buildSchemaLines`
  // reformats its own long field/index lines across more lines (CH 02 locks to
  // 27.5% of the demo row at laptop+, too narrow for a single-line type
  // expression — developer review 2026-12-20), which never changes a token,
  // only where the line breaks fall.
  return slice.replace(/\s+/g, "")
}

describe("CodeShowcase demo schema", () => {
  it("matches generateVexSchema's real output for the demo's posts + images config, field for field", () => {
    const images = defineMediaCollection({ fields: {}, slug: "images" })
    const posts = defineCollection({
      admin: { useAsTitle: "title" },
      fields: {
        title: text({ label: "Title", required: true }),
        slug: text({ index: "by_slug", label: "Slug" }),
        featured: checkbox({ label: "Featured" }),
        cover: upload({ label: "Cover", to: "images" }),
        tags: array({ items: text(), label: "Tags" }),
        minutes: number({ label: "Reading minutes" }),
      },
      slug: "posts",
    })
    const config = defineConfig({ collections: [posts], mediaCollections: [images] })
    const generated = generateVexSchema({ config })

    const expected = buildSchemaLines({ fields: [...DEMO_FIELD_ORDER], freshField: null })
      .map((line) => line.text)
      .join("\n")

    expect(extractTable(generated.contents, "posts")).toBe(extractTable(expected, "posts"))
  })
})
