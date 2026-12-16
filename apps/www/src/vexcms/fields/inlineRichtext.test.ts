import { defineCollection, validateFields, type VexConfig } from "@vexcms/core"
import type { GenericDataModel, GenericMutationCtx } from "convex/server"
import { describe, expect, it } from "vitest"

import { code, link, paragraph } from "~/lib/richTextNodes"

import { findInlineRichTextViolation, inlineRichtext } from "./inlineRichtext"

const fixtureCtx = {} as GenericMutationCtx<GenericDataModel>
const fixtureConfig = { collections: [], globals: [] } as unknown as VexConfig

const collection = defineCollection({
  slug: "posts",
  fields: { lead: inlineRichtext({ label: "Lead" }) },
})

async function runValidate(value: unknown) {
  return validateFields({
    fields: collection.fields,
    doc: { lead: value },
    keys: ["lead"],
    ctx: fixtureCtx,
    config: fixtureConfig,
  })
}

describe("findInlineRichTextViolation", () => {
  it("accepts paragraphs mixing plain text, a code mark, and a link", () => {
    const value = [
      paragraph(
        "Run ",
        code({ text: "pnpm create vexcms@alpha" }),
        ", then read ",
        link({ url: "/docs", text: "the docs" }),
        "."
      ),
    ]
    expect(findInlineRichTextViolation({ value })).toBeNull()
  })

  it("rejects a non-paragraph top-level node", () => {
    const value = [{ type: "h2", children: [{ text: "Nope" }] }]
    expect(findInlineRichTextViolation({ value })).toBe('Only paragraphs are allowed, found "h2".')
  })

  it("rejects a mark other than code on a text leaf", () => {
    const value = [{ type: "p", children: [{ text: "Loud", bold: true }] }]
    expect(findInlineRichTextViolation({ value })).toBe(
      'Only the "code" mark is allowed on text, found "bold".'
    )
  })

  it("rejects an inline node that is neither text nor a link", () => {
    const value = [{ type: "p", children: [{ type: "img", url: "/x.png", children: [] }] }]
    expect(findInlineRichTextViolation({ value })).toBe(
      'Only text and links are allowed inside a paragraph, found "img".'
    )
  })

  it("rejects a link whose child is not text", () => {
    const value = [
      {
        type: "p",
        children: [{ type: "a", url: "/x", children: [{ type: "b", children: [{ text: "nested" }] }] }],
      },
    ]
    expect(findInlineRichTextViolation({ value })).toBe('Links can only contain text, found "b".')
  })
})

describe("inlineRichtext", () => {
  it("resolves when the document is clean", async () => {
    const value = [paragraph("See ", link({ url: "/terms", text: "the terms" }), ".")]
    await expect(runValidate(value)).resolves.toBeUndefined()
  })

  it("rejects an h2, attributing the failure to the field", async () => {
    const value = [{ type: "h2", children: [{ text: "Nope" }] }]
    await expect(runValidate(value)).rejects.toMatchObject({
      data: { field: "lead", message: 'Only paragraphs are allowed, found "h2".' },
    })
  })

  it("rejects a bold mark, attributing the failure to the field", async () => {
    const value = [{ type: "p", children: [{ text: "Loud", bold: true }] }]
    await expect(runValidate(value)).rejects.toMatchObject({
      data: { field: "lead", message: 'Only the "code" mark is allowed on text, found "bold".' },
    })
  })
})
