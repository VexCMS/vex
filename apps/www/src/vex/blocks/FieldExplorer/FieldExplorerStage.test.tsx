import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from "nuqs/adapters/testing"
import { afterEach, describe, expect, it, vi } from "vitest"

import { FIELD_EXPLORER_CONFIGS, FIELD_EXPLORER_SAMPLES, FIELD_EXPLORER_TYPES, type FieldExplorerType } from "./fieldTypeCatalog"
import { FieldExplorerStage, type FieldExplorerItem, type FieldExplorerStageProps } from "./FieldExplorerStage"

/** The visible label a type's leaf renders, matching the sample label every `*Renderer` in `FieldExplorerForm.tsx` passes. */
const LABEL_BY_TYPE: Record<FieldExplorerType, string> = {
  text: "Name",
  textarea: "Description",
  number: "Price",
  checkbox: "Archived",
  select: "Status",
  date: "Launched On",
  url: "Website",
  email: "Support Email",
  color: "Brand Color",
  upload: "Cover",
  relationship: "Authors",
  group: "Specs",
  array: "Highlights",
  blocks: "Content",
  richtext: "Body",
  json: "Metadata",
  keyValue: "Scores",
  bytes: "Payload",
  variant: "Notification channel",
  commitTs: "publishedCommitTs",
}

function buildItems(overrides: Partial<Record<FieldExplorerType, unknown>> = {}): FieldExplorerItem[] {
  return FIELD_EXPLORER_TYPES.map((type) => ({
    type,
    config: FIELD_EXPLORER_CONFIGS[type],
    sample: type in overrides ? overrides[type] : FIELD_EXPLORER_SAMPLES[type],
  }))
}

function renderStage(
  props: Partial<FieldExplorerStageProps> = {},
  adapterProps: Partial<Parameters<typeof NuqsTestingAdapter>[0]> = {}
) {
  return render(
    <NuqsTestingAdapter {...adapterProps}>
      <FieldExplorerStage
        items={buildItems()}
        defaultType="text"
        resetLabel="Reset"
        tryNote="Try it. Nothing here is saved."
        {...props}
      />
    </NuqsTestingAdapter>
  )
}

afterEach(() => {
  cleanup()
})

describe("FieldExplorerStage", () => {
  for (const type of FIELD_EXPLORER_TYPES) {
    it(`renders the ${type} leaf from the generic type → leaf mapping`, async () => {
      // `CommitTsField` renders nothing for an `undefined` value — it is
      // always read-only, stamped by the server — so give this one test a
      // real timestamp so the leaf has something to render.
      const items =
        type === "commitTs" ? buildItems({ commitTs: Date.UTC(2024, 3, 21, 9, 0, 0) }) : buildItems()
      renderStage({ items, defaultType: type })

      expect(await screen.findByText(LABEL_BY_TYPE[type])).toBeInTheDocument()
    })
  }

  it("shows the active chip pressed and switches the stage when another chip is clicked", async () => {
    const user = userEvent.setup()
    renderStage({ defaultType: "text" })

    const chips = screen.getByRole("group", { name: "Field type" })
    expect(within(chips).getByRole("button", { name: "text" })).toHaveAttribute("aria-pressed", "true")
    expect(within(chips).getByRole("button", { name: "number" })).toHaveAttribute("aria-pressed", "false")
    expect(await screen.findByText("Name", { selector: "label" })).toBeInTheDocument()

    await user.click(within(chips).getByRole("button", { name: "number" }))

    expect(within(chips).getByRole("button", { name: "number" })).toHaveAttribute("aria-pressed", "true")
    expect(within(chips).getByRole("button", { name: "text" })).toHaveAttribute("aria-pressed", "false")
    expect(await screen.findByText("Price", { selector: "label" })).toBeInTheDocument()
    expect(screen.queryByText("Name", { selector: "label" })).not.toBeInTheDocument()
  })

  it("resets a changed value back to the chip's sample", async () => {
    const user = userEvent.setup()
    renderStage({ items: buildItems(), defaultType: "text" })

    const input = await screen.findByRole("textbox", { name: /^Name/ })
    expect(input).toHaveValue("Horizon")

    await user.clear(input)
    await user.type(input, "Changed")
    expect(input).toHaveValue("Changed")

    await user.click(screen.getByRole("button", { name: "Reset" }))

    expect(await screen.findByRole("textbox", { name: /^Name/ })).toHaveValue("Horizon")
  })

  it("keeps the stage's fixed-height class when switching chips (layout-stability)", async () => {
    const user = userEvent.setup()
    renderStage({ defaultType: "text" })

    const stage = await screen.findByTestId("field-explorer-admin-stage")
    expect(stage.className).toContain("h-[272px]")

    await user.click(screen.getByRole("button", { name: "number" }))

    // `FieldExplorerForm` remounts on chip switch (the parent's `key={activeType}`),
    // so the testid'd node itself is a new element — the fixed-height class on it is
    // what actually keeps the stage's height constant, not node identity.
    const stageAfter = await screen.findByTestId("field-explorer-admin-stage")
    expect(stageAfter.className).toContain("h-[272px]")
  })

  describe("URL state (nuqs `?type=`)", () => {
    it("starts on the type named by the URL's `type` param", async () => {
      renderStage({}, { searchParams: "?type=number" })

      const chips = screen.getByRole("group", { name: "Field type" })
      expect(within(chips).getByRole("button", { name: "number" })).toHaveAttribute("aria-pressed", "true")
      expect(await screen.findByText("Price", { selector: "label" })).toBeInTheDocument()
    })

    it("falls back to defaultType silently for an unknown `type` value, without crashing", async () => {
      renderStage({ defaultType: "text" }, { searchParams: "?type=not-a-real-type" })

      const chips = screen.getByRole("group", { name: "Field type" })
      expect(within(chips).getByRole("button", { name: "text" })).toHaveAttribute("aria-pressed", "true")
      expect(await screen.findByText("Name", { selector: "label" })).toBeInTheDocument()
    })

    it("replaces (never pushes) the URL when a chip is clicked", async () => {
      const user = userEvent.setup()
      const onUrlUpdate = vi.fn()
      renderStage({ defaultType: "text" }, { onUrlUpdate })

      await user.click(screen.getByRole("button", { name: "number" }))

      expect(onUrlUpdate).toHaveBeenCalled()
      const event = onUrlUpdate.mock.calls.at(-1)?.[0]
      expect(event?.searchParams.get("type")).toBe("number")
      expect(event?.options.history).toBe("replace")
    })

    it("round-trips through a simulated refresh: the URL a click committed restores the same chip on remount", async () => {
      const user = userEvent.setup()
      let committedQueryString = ""
      const onUrlUpdate: OnUrlUpdateFunction = (event) => {
        committedQueryString = event.queryString
      }
      const { unmount } = renderStage({ defaultType: "text" }, { hasMemory: true, onUrlUpdate })

      await user.click(screen.getByRole("button", { name: "json" }))
      expect(committedQueryString).toBe("?type=json")
      unmount()

      renderStage({ defaultType: "text" }, { searchParams: committedQueryString })

      const chips = screen.getByRole("group", { name: "Field type" })
      expect(within(chips).getByRole("button", { name: "json" })).toHaveAttribute("aria-pressed", "true")
      expect(await screen.findByText("Metadata", { selector: "label" })).toBeInTheDocument()
    })
  })
})
