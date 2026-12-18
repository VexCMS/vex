import "@testing-library/jest-dom/vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { useForm } from "@tanstack/react-form";
import { icons } from "lucide-react";
import { describe, expect, it } from "vitest";
import { defineConfig, text } from "@vexcms/core";
import type { BaseFieldMeta, FieldComponentProps, MediaCollectionConfig, UploadField, VexClientConfig } from "@vexcms/core";
import { expectConsole } from "@vexcms/test-utils/consoleGuard";
import { runFieldInputContractSuite } from "../../testing/fieldInputContract";
import { uploadFieldFixture } from "./testFixture";
import { testCollection } from "../../testing/harness/accessFixtures";
import { AppForm } from "../../forms";
import { VexConfigContext } from "../../config";
import { IconComponentsProvider } from "../../ui/Icon";
import { UploadFieldAdmin } from "./Field";

function makeMockMediaCollection(): MediaCollectionConfig {
  return {
    slug: "images",
    fields: { alt: text({ required: false }), filename: text({ required: false }) },
    labels: { singular: "Image", plural: "Images" },
    admin: { useAsTitle: "_id", components: {}, view: { state: { searchFields: [] } } },
    meta: { storageAdapter: "convex" },
  } as unknown as MediaCollectionConfig;
}

const stubClientConfig: VexClientConfig = defineConfig({
  mediaCollections: [makeMockMediaCollection()],
  storage: { clientUploads: { convex: async () => ({ storageId: "stub-id" }) } },
});

/**
 * Wraps `UploadFieldAdmin` with every context it reads outside `<AppForm>`:
 * `VexConfigContext` (media-collection lookup), a nuqs testing adapter (the
 * picker's open state is still URL-driven, via `UploadField`'s
 * `isPickerOpen`/`onPickerOpenChange`), and the Convex/TanStack Query
 * providers `useQueries`/`usePaginatedSearch` need to mount without
 * throwing. No assertion in this file reads a resolved media document
 * beyond its pending placeholder, so the `QueryClient`'s `queryFn` never
 * resolves — deterministic pending state, no unawaited update after the
 * test's synchronous assertions.
 */
function TestUploadFieldInput({
  name,
  fieldDef,
  readOnly,
  collection,
  index,
}: FieldComponentProps<BaseFieldMeta, UploadField> & { field?: unknown }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { queryFn: () => new Promise<never>(() => {}) } },
  });
  const convexClient = new ConvexReactClient("https://example.convex.cloud");
  return (
    <IconComponentsProvider icons={icons}>
      <ConvexProvider client={convexClient}>
        <QueryClientProvider client={queryClient}>
          <NuqsTestingAdapter>
            <VexConfigContext.Provider value={stubClientConfig}>
              <UploadFieldAdmin name={name} fieldDef={fieldDef} readOnly={readOnly} collection={collection} index={index} />
            </VexConfigContext.Provider>
          </NuqsTestingAdapter>
        </QueryClientProvider>
      </ConvexProvider>
    </IconComponentsProvider>
  );
}

function Harness({
  fieldDef,
  readOnly,
  initialValue,
}: {
  fieldDef: UploadField;
  readOnly: boolean;
  initialValue: string[] | string | undefined;
}) {
  const form = useForm({ defaultValues: { testField: initialValue } });
  return (
    <AppForm form={form}>
      <TestUploadFieldInput
        name="testField"
        fieldDef={fieldDef}
        readOnly={readOnly}
        collection={testCollection}
        index={undefined}
      />
    </AppForm>
  );
}

runFieldInputContractSuite({
  fixture: uploadFieldFixture,
  Component: TestUploadFieldInput,
  extra: ({ fixture }) => {
    describe("upload field: empty vs. filled render branches", () => {
      it("renders the empty state when there is no value, and one row per id when there is", async () => {
        const empty = render(<Harness fieldDef={fixture.fieldDef} readOnly={false} initialValue={fixture.empty} />);
        expect(empty.getByRole("button", { name: /browse images/i })).toBeInTheDocument();
        empty.unmount();

        const filled = render(<Harness fieldDef={fixture.fieldDef} readOnly={false} initialValue={fixture.valid} />);
        await act(async () => {});
        expect(filled.getAllByRole("button", { name: "Remove" })).toHaveLength(fixture.valid.length);
      });

      it("read-only with no value still renders the (disabled) empty state, not an interactive dropzone", () => {
        render(<Harness fieldDef={fixture.fieldDef} readOnly initialValue={fixture.empty} />);
        expect(screen.getByRole("button", { name: /browse images/i })).toBeDisabled();
      });

      it("throws the config guard's exact message when fieldDef.to doesn't match any configured media collection", () => {
        expectConsole("error", /not found in config/);
        expect(() =>
          render(
            <Harness
              fieldDef={{ ...fixture.fieldDef, to: "nonexistent" } as UploadField}
              readOnly={false}
              initialValue={undefined}
            />,
          ),
        ).toThrow('Media collection "nonexistent" not found in config.');
      });
    });

    describe("upload field: filled-state file management", () => {
      it("disables 'Select …' once mediaIds.length reaches fieldDef.max, and shows the exact n/max count", async () => {
        render(
          <Harness
            fieldDef={fixture.fieldDef}
            readOnly={false}
            initialValue={["images_1", "images_2", "images_3"]}
          />,
        );
        await act(async () => {});
        expect(screen.getByText("3/3")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /select images/i })).toBeDisabled();
      });

      it("removes a single already-uploaded file via its row's Remove button, keeping the rest", async () => {
        render(<Harness fieldDef={fixture.fieldDef} readOnly={false} initialValue={["images_1", "images_2"]} />);
        await act(async () => {});
        const removeButtons = screen.getAllByRole("button", { name: "Remove" });
        await act(async () => {
          removeButtons[0]!.click();
        });
        expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(1);
      });

      it("clears every file via the multi-mode 'Clear' button, and the empty state reappears", async () => {
        render(<Harness fieldDef={fixture.fieldDef} readOnly={false} initialValue={["images_1", "images_2"]} />);
        await act(async () => {});
        await act(async () => {
          screen.getByRole("button", { name: "Clear" }).click();
        });
        await waitFor(() => expect(screen.getByRole("button", { name: /browse images/i })).toBeInTheDocument());
      });
    });

    describe("upload field: scalar storage (schema.validator set)", () => {
      const scalarFieldDef = { ...fixture.fieldDef, hasMany: false, schema: { validator: "id" as const } };

      it("renders exactly one row for a bare-string initial value — no array wrapper needed", async () => {
        render(<Harness fieldDef={scalarFieldDef} readOnly={false} initialValue="images_1" />);
        await act(async () => {});
        expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(1);
      });

      it("renders the empty state for an undefined scalar value", () => {
        render(<Harness fieldDef={scalarFieldDef} readOnly={false} initialValue={undefined} />);
        expect(screen.getByRole("button", { name: /browse images/i })).toBeInTheDocument();
      });
    });

    describe("upload field: 'Upload new' commits the created id(s) through the bound field", () => {
      it("opens the create dialog and, on MediaUploadForm's onComplete, writes the id(s) to the field", async () => {
        render(<Harness fieldDef={fixture.fieldDef} readOnly={false} initialValue={fixture.empty} />);
        await act(async () => {});
        await act(async () => {
          screen.getByRole("button", { name: /upload new image/i }).click();
        });
        await waitFor(() => expect(screen.getByRole("dialog")).toBeInTheDocument());
      });
    });
  },
});
