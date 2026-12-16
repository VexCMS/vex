import { richtext, type RichTextDocument, type RichTextElement, type RichTextText } from "@vexcms/core"

const ALLOWED_MARK = "code"

/** Same leaf test `@vexcms/richtext-plate/render`'s `StaticNode` uses. */
function isText(node: RichTextElement | RichTextText): node is RichTextText {
  return typeof node.text === "string" && !("children" in node)
}

function findMarkViolation(leaf: RichTextText): string | null {
  const mark = Object.keys(leaf).find((key) => key !== "text" && key !== ALLOWED_MARK && leaf[key])
  return mark ? `Only the "code" mark is allowed on text, found "${mark}".` : null
}

function findInlineChildViolation(node: RichTextElement | RichTextText): string | null {
  if (isText(node)) {
    return findMarkViolation(node)
  }
  if (node.type !== "a") {
    return `Only text and links are allowed inside a paragraph, found "${node.type}".`
  }
  for (const child of node.children) {
    if (!isText(child)) {
      return `Links can only contain text, found "${child.type}".`
    }
    const violation = findMarkViolation(child)
    if (violation) return violation
  }
  return null
}

/**
 * Walks an `inlineRichtext()` value and returns the first way it breaks the
 * field's "paragraphs, links, and a `code` mark — nothing else" rule, or
 * `null` when the document is clean.
 *
 * Used by `inlineRichtext()`'s own `validate`; exported separately so a test
 * (or another caller that needs the message without triggering a throw) can
 * call it directly.
 *
 * @param props.value - The document to check.
 * @returns A human-readable violation message, or `null`.
 */
export function findInlineRichTextViolation(props: { value: RichTextDocument }): string | null {
  for (const node of props.value) {
    if (node.type !== "p") {
      return `Only paragraphs are allowed, found "${node.type}".`
    }
    for (const child of node.children) {
      const violation = findInlineChildViolation(child)
      if (violation) return violation
    }
  }
  return null
}

/**
 * A `richtext()` field restricted to a single inline run: `p` nodes whose
 * children are plain text, a `code`-marked leaf, or an `a` link — nothing
 * else reaches the page (no headings, lists, images, tables, bold/italic).
 * Used for leads and descriptions that still want a link or an inline
 * command, without the admin toolbar growing a second allowed-node set per
 * field — the toolbar stays global; this only narrows what's accepted on
 * save.
 *
 * Rejection throws (never returns a string) — same contract as every other
 * `validate()`: `validateFields` catches it, attaches the field key, and
 * re-throws one `ConvexError` the admin attributes to this input.
 *
 * @param props.label - Field label.
 * @param props.description - Optional field description.
 * @param props.required - Optional; same meaning as `richtext()`'s `required`.
 * @param props.defaultValue - Optional pre-filled value for new documents.
 */
export function inlineRichtext(props: {
  label: string
  description?: string
  required?: boolean
  defaultValue?: RichTextDocument
}) {
  return richtext({
    label: props.label,
    description: props.description,
    required: props.required,
    defaultValue: props.defaultValue,
    validate({ value }) {
      const violation = findInlineRichTextViolation({ value })
      if (violation) {
        throw new Error(violation)
      }
    },
  })
}
