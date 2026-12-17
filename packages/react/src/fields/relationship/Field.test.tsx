import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm, useStore } from "@tanstack/react-form";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConvexQueryClient } from "@convex-dev/react-query";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { convexTest } from "convex-test";
import { parseAsString, useQueryState } from "nuqs";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, test, vi } from "vitest";
import {
  defineConfig,
  resolveNullableSaveValue,
  type CollectionFieldMeta,
  type RelationshipField,
  type VexClientConfig,
  type VexResourceSlug,
} from "@vexcms/core";

import { AppForm, isFieldShowingError, useFieldContext, useFormContext } from "../../forms";
import { VexConfigContext } from "../../config/VexConfigContext";
import { runFieldInputContractSuite } from "../../testing/fieldInputContract";
import { testCollection } from "../../testing/harness/accessFixtures";
import { createFakeConvexClient } from "../../testing/convex/bridge";
import schema, { testModules } from "../../testing/convex/schema";
import {
  relationshipFieldFixture,
  relationshipTargetCollection,
  scalarRelationshipFieldFixture,
} from "./testFixture";
import { MODALS } from "../../modals/constants";
import { RelationshipFieldAdmin } from "./Field";

/**
 * Replaces the whole `@vexcms/react/form` leaf with a minimal stub that
 * still commits through the SAME bound field (`useFieldContext`) a real
 * `RelationshipField` would, so every admin-layer assertion below —
 * resolved documents, `renderDocumentPreview`, nuqs-driven `isPickerOpen`
 * — exercises `RelationshipFieldAdminInner` for real. Only the leaf's OWN
 * internal empty/filled/picker markup is replaced (covered on its own,
 * unmocked, in `forms/RelationshipField.test.tsx`).
 */
vi.mock("../../forms/RelationshipField", () => ({
  RelationshipField: (props: {
    label?: string;
    description?: string;
    required?: boolean;
    index?: number;
    collectionLabel: { singular: string; plural: string };
    hasMany?: boolean;
    documents: { id: string; title: string }[];
    disableCreate?: boolean;
    readOnly?: boolean;
    isPickerOpen?: boolean;
    onPickerOpenChange?: (isOpen: boolean) => void;
    onCreate?: () => void;
    renderDocumentPreview?: (p: { document: { id: string; title: string }; index: number }) => unknown;
  }) => {
    const field = useFieldContext<string | string[] | undefined>();
    const form = useFormContext();
    const submissionAttempts = useStore(form.store, (state) => state.submissionAttempts);
    const showError = isFieldShowingError({ field, submissionAttempts });
    const rawError = field.state.meta.errors[0];
    const errorMessage =
      typeof rawError === "string" ? rawError : (rawError as { message?: string } | undefined)?.message;
    const labelId = `${field.name}-label`;
    const labelNode = (
      <span id={labelId}>
        {props.index !== undefined ? `[${props.index + 1}] - ` : ""}
        {props.label}
        {props.required && <span>*</span>}
      </span>
    );
    if (props.readOnly && props.documents.length === 0) {
      return (
        <div role="group" aria-labelledby={labelId} aria-disabled={props.readOnly || undefined}>
          {labelNode}
          <p data-slot="form-description" style={props.description ? undefined : { display: "none" }}>
            {props.description}
          </p>
          <span>—</span>
          {showError && <div role="alert">{errorMessage}</div>}
        </div>
      );
    }
    return (
      <div role="group" aria-labelledby={labelId} aria-disabled={props.readOnly || undefined}>
        {labelNode}
        <p data-slot="form-description" style={props.description ? undefined : { display: "none" }}>
          {props.description}
        </p>
        {props.documents.map((doc, index) => (
          <span key={doc.id}>
            {props.renderDocumentPreview
              ? (props.renderDocumentPreview({ document: doc, index }) as ReactNode)
              : doc.title}
          </span>
        ))}
        {props.documents.map((doc) => (
          <button key={`remove-${doc.id}`} type="button" disabled={props.readOnly}>
            Remove
          </button>
        ))}
        <button type="button" onClick={() => props.onPickerOpenChange?.(true)} disabled={props.readOnly}>
          Select {props.collectionLabel.plural}
        </button>
        {props.documents.length > 0 && (
          <button
            type="button"
            onClick={() => field.handleChange(props.hasMany ? [] : undefined)}
            disabled={props.readOnly}
          >
            Clear
          </button>
        )}
        {!props.disableCreate && props.documents.length === 0 && (
          <button type="button" onClick={props.onCreate} disabled={props.readOnly}>
            Create {props.collectionLabel.singular}
          </button>
        )}
        {props.isPickerOpen && (
          <div role="dialog" aria-label="relationship picker stub">
            <button
              type="button"
              onClick={() => {
                field.handleChange(props.hasMany ? ["picked-id"] : "picked-id");
                props.onPickerOpenChange?.(false);
              }}
            >
              confirm pick
            </button>
            <button type="button" onClick={() => props.onPickerOpenChange?.(false)}>
              dismiss picker
            </button>
          </div>
        )}
        {showError && <div role="alert">{errorMessage}</div>}
      </div>
    );
  },
}));

/**
 * Seeds `seedTitles` into a fresh convex-test instance, wires the fake convex
 * client through a real `ConvexQueryClient` + `QueryClient`, and renders
 * `RelationshipFieldAdmin` behind `AppForm` + `VexConfigContext` +
 * `NuqsTestingAdapter` (the picker's open state is URL-driven; the leaf
 * itself is mocked above so this file only exercises `Field.tsx`'s own
 * resolution/empty/filled/read-only/draft-gate/preview logic).
 */
async function renderRelationship(
  overrides: {
    fieldDef?: RelationshipField<VexResourceSlug, CollectionFieldMeta>;
    config?: VexClientConfig;
    initialValue?:
      | string[]
      | string
      | undefined
      | ((seededIds: string[]) => string[] | string | undefined);
    readOnly?: boolean;
    documentStatus?: "draft" | "published";
    seedTitles?: string[];
  } = {},
) {
  const t = convexTest(schema, testModules);
  const seededIds: string[] = [];
  await t.run(async (ctx) => {
    for (const title of overrides.seedTitles ?? ["Alpha", "Bravo"]) {
      seededIds.push(await ctx.db.insert("documents", { title }));
    }
  });

  const convexClient = createFakeConvexClient(t) as ConvexReactClient;
  const convexQueryClient = new ConvexQueryClient(convexClient);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { queryFn: convexQueryClient.queryFn(), retry: false },
    },
  });
  convexQueryClient.connect(queryClient);

  const config =
    overrides.config ??
    defineConfig({ collections: [relationshipTargetCollection] });
  const fieldDef = overrides.fieldDef ?? relationshipFieldFixture.fieldDef;
  const resolvedInitialValue =
    typeof overrides.initialValue === "function"
      ? overrides.initialValue(seededIds)
      : overrides.initialValue;
  const isScalarFixture = fieldDef.schema !== undefined;
  const initialValue = isScalarFixture ? resolvedInitialValue : (resolvedInitialValue ?? []);

  function Harness() {
    const form = useForm({ defaultValues: { testField: initialValue } });
    const rawValue = useStore(form.store, (state) => state.values.testField);
    return (
      <ConvexProvider client={convexClient}>
        <QueryClientProvider client={queryClient}>
          <NuqsTestingAdapter>
            <VexConfigContext.Provider value={config}>
              <AppForm form={form}>
                <RelationshipFieldAdmin
                  name="testField"
                  fieldDef={fieldDef}
                  collection={testCollection}
                  readOnly={overrides.readOnly ?? false}
                  documentStatus={overrides.documentStatus}
                />
              </AppForm>
              <span data-testid="raw-value">{JSON.stringify(rawValue)}</span>
              <span data-testid="save-payload-probe">
                {JSON.stringify(resolveNullableSaveValue({ field: fieldDef, value: rawValue }))}
              </span>
            </VexConfigContext.Provider>
          </NuqsTestingAdapter>
        </QueryClientProvider>
      </ConvexProvider>
    );
  }

  return { ...render(<Harness />), queryClient, seededIds };
}

function FieldLevelPreview({ doc }: { doc: unknown }) {
  return (
    <span>Field preview: {String((doc as Record<string, unknown>).title)}</span>
  );
}

runFieldInputContractSuite({
  fixture: relationshipFieldFixture,
  Component: RelationshipFieldAdmin,
  extra: () => {
    describe("relationship state switch", () => {
      test("renders the missing-target-collection error instead of crashing when the field's target slug isn't registered", async () => {
        await renderRelationship({
          config: defineConfig({ collections: [testCollection] }),
        });

        expect(await screen.findByText(/unknown collection/i)).toBeInTheDocument();
        expect(screen.getByText("documents", { selector: "code" })).toBeInTheDocument();
      });

      test("empty value renders the empty state with Select/Create buttons", async () => {
        await renderRelationship({ initialValue: [] });

        expect(await screen.findByRole("button", { name: /select documents/i })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /create document/i })).toBeInTheDocument();
      });

      test("clicking Select opens the picker dialog", async () => {
        const user = userEvent.setup();
        await renderRelationship({ initialValue: [] });

        await user.click(await screen.findByRole("button", { name: /select documents/i }));

        expect(
          await screen.findByRole("dialog", { name: "relationship picker stub" }),
        ).toBeInTheDocument();
      });

      test("clicking Create opens its own real create-document dialog", async () => {
        const user = userEvent.setup();
        await renderRelationship({ initialValue: [] });

        await user.click(await screen.findByRole("button", { name: /create document/i }));

        expect(await screen.findByRole("dialog")).toBeInTheDocument();
      });

      test("picker confirm writes the selection and closes the dialog", async () => {
        const user = userEvent.setup();
        await renderRelationship({ initialValue: [] });

        await user.click(await screen.findByRole("button", { name: /select documents/i }));
        await user.click(await screen.findByRole("button", { name: "confirm pick" }));

        await waitFor(() =>
          expect(
            screen.queryByRole("dialog", { name: "relationship picker stub" }),
          ).not.toBeInTheDocument(),
        );
      });

      test("non-empty value renders the resolved title and a Select button", async () => {
        await renderRelationship({
          seedTitles: ["Alpha"],
          initialValue: (seededIds) => [seededIds[0]!],
        });

        expect(await screen.findByText("Alpha")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /select documents/i })).toBeInTheDocument();
      });

      test("read-only with an empty value renders an em dash and no Select/Create buttons", async () => {
        await renderRelationship({ readOnly: true, initialValue: [] });

        expect(await screen.findByText("—")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /select documents/i })).not.toBeInTheDocument();
      });

      test("read-only with a value disables Remove", async () => {
        await renderRelationship({
          readOnly: true,
          seedTitles: ["Alpha"],
          initialValue: (seededIds) => [seededIds[0]!],
        });

        expect(await screen.findByText("Alpha")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
      });

      test("field-level admin.components.preview overrides the default title text", async () => {
        const fieldDefWithPreview: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
          ...relationshipFieldFixture.fieldDef,
          admin: {
            ...relationshipFieldFixture.fieldDef.admin,
            components: {
              ...relationshipFieldFixture.fieldDef.admin.components,
              preview: FieldLevelPreview,
            },
          },
        };
        await renderRelationship({
          fieldDef: fieldDefWithPreview,
          seedTitles: ["Alpha"],
          initialValue: (seededIds) => [seededIds[0]!],
        });

        expect(await screen.findByText("Field preview: Alpha")).toBeInTheDocument();
      });
    });
  },
});

runFieldInputContractSuite({
  fixture: scalarRelationshipFieldFixture,
  Component: RelationshipFieldAdmin,
});

describe("relationship scalar storage (schema.validator set)", () => {
  const scalarFieldDef: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
    ...relationshipFieldFixture.fieldDef,
    hasMany: false,
    schema: { validator: "id" },
  };

  test("empty scalar value renders the empty state, same as an empty array would", async () => {
    await renderRelationship({ fieldDef: scalarFieldDef, initialValue: undefined });
    expect(await screen.findByRole("button", { name: /select documents/i })).toBeInTheDocument();
  });

  test("picker confirm writes a bare string, never an array, to the form field", async () => {
    const user = userEvent.setup();
    await renderRelationship({ fieldDef: scalarFieldDef, initialValue: undefined });

    await user.click(await screen.findByRole("button", { name: /select documents/i }));
    await user.click(await screen.findByRole("button", { name: "confirm pick" }));

    await waitFor(() =>
      expect(screen.getByTestId("raw-value")).toHaveTextContent('"picked-id"'),
    );
  });

  test("Clear writes undefined, not [], for scalar storage", async () => {
    const user = userEvent.setup();
    await renderRelationship({
      fieldDef: scalarFieldDef,
      initialValue: "picked-id",
    });

    await user.click(await screen.findByRole("button", { name: "Clear" }));

    await waitFor(() => expect(screen.getByTestId("raw-value")).toBeEmptyDOMElement());
  });

  test("clearing a scalar relationship resolves to null for the save payload, surviving Convex's wire serializer", async () => {
    const user = userEvent.setup();
    await renderRelationship({
      fieldDef: scalarFieldDef,
      initialValue: "picked-id",
    });

    await user.click(await screen.findByRole("button", { name: "Clear" }));

    await waitFor(() =>
      expect(screen.getByTestId("save-payload-probe")).toHaveTextContent("null"),
    );
  });
});

/**
 * Regression coverage for the picker-reopen race: on a real `siteSettings`
 * global, `activeTheme` and `adminTheme` are two SEPARATE `relationship()`
 * fields both pointed at `themes` — and every relationship field's picker
 * shares ONE nuqs url key (`MODALS.relationshipPicker.urlParam`). Confirming
 * a pick in one field must close only that field's dialog, never the
 * sibling's — and the dialog must STAY closed across the real nuqs
 * throttle/commit window, not just the instant after the click.
 */
describe("RelationshipFieldAdmin — sibling picker close race", () => {
  function renderSiblingRelationshipFields() {
    const t = convexTest(schema, testModules);
    const convexClient = createFakeConvexClient(t) as ConvexReactClient;
    const convexQueryClient = new ConvexQueryClient(convexClient);
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { queryFn: convexQueryClient.queryFn(), retry: false },
      },
    });
    convexQueryClient.connect(queryClient);

    const config = defineConfig({ collections: [relationshipTargetCollection] });
    const fieldDefA: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
      ...relationshipFieldFixture.fieldDef,
      hasMany: false,
      required: false,
      label: "Field A",
    };
    const fieldDefB: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
      ...relationshipFieldFixture.fieldDef,
      hasMany: false,
      required: false,
      label: "Field B",
    };

    function Harness() {
      const form = useForm({
        defaultValues: { fieldA: [] as string[], fieldB: [] as string[] },
      });
      return (
        <ConvexProvider client={convexClient}>
          <QueryClientProvider client={queryClient}>
            <NuqsTestingAdapter>
              <VexConfigContext.Provider value={config}>
                <AppForm form={form}>
                  <RelationshipFieldAdmin
                    name="fieldA"
                    fieldDef={fieldDefA}
                    collection={testCollection}
                    readOnly={false}
                  />
                  <RelationshipFieldAdmin
                    name="fieldB"
                    fieldDef={fieldDefB}
                    collection={testCollection}
                    readOnly={false}
                  />
                </AppForm>
              </VexConfigContext.Provider>
            </NuqsTestingAdapter>
          </QueryClientProvider>
        </ConvexProvider>
      );
    }

    return render(<Harness />);
  }

  test("confirming a pick in one field, with a sibling relationship field sharing the picker's url key, closes the dialog without it reopening", async () => {
    const user = userEvent.setup();
    renderSiblingRelationshipFields();

    const fieldAGroup = await screen.findByRole("group", { name: "Field A" });
    await user.click(
      within(fieldAGroup).getByRole("button", { name: /select document/i }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "relationship picker stub",
    });
    await user.click(within(dialog).getByRole("button", { name: "confirm pick" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "relationship picker stub" }),
      ).not.toBeInTheDocument(),
    );
    // Confirming a pick commits a new id to Field A's value, which requeries
    // that document (`useQueries`/convex-test) — a real, unrelated async
    // resolution that can land after `waitFor` above already returns (it
    // only waits for the dialog to close, not for that query to settle).
    // `act()` here, not a bare `setTimeout`, so that resolution's state
    // update is flushed under React's own test instrumentation instead of
    // escaping it and tripping the global console.error-as-failure guard.
    await act(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 100));
    });
    expect(
      screen.queryByRole("dialog", { name: "relationship picker stub" }),
    ).not.toBeInTheDocument();

    expect(
      within(fieldAGroup).getByRole("button", { name: /select document/i }),
    ).toBeInTheDocument();
  });
});

/**
 * Regression coverage for a scalar-storage variant of the sibling picker
 * race above: two `schema: { validator: "id" }` relationship fields (bare
 * `string | undefined` storage, not `string[]`) sharing the picker's url
 * key.
 */
describe("RelationshipFieldAdmin — sibling scalar fields retain independent values", () => {
  function renderSiblingScalarRelationshipFields() {
    const t = convexTest(schema, testModules);
    const convexClient = createFakeConvexClient(t) as ConvexReactClient;
    const convexQueryClient = new ConvexQueryClient(convexClient);
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { queryFn: convexQueryClient.queryFn(), retry: false },
      },
    });
    convexQueryClient.connect(queryClient);

    const config = defineConfig({ collections: [relationshipTargetCollection] });
    const fieldDefA: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
      ...relationshipFieldFixture.fieldDef,
      hasMany: false,
      required: false,
      label: "Field A",
      schema: { validator: "id" },
    };
    const fieldDefB: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
      ...relationshipFieldFixture.fieldDef,
      hasMany: false,
      required: false,
      label: "Field B",
      schema: { validator: "id" },
    };

    function Harness() {
      const form = useForm({
        defaultValues: {
          fieldA: undefined as string | undefined,
          fieldB: undefined as string | undefined,
        },
      });
      const rawA = useStore(form.store, (state) => state.values.fieldA);
      const rawB = useStore(form.store, (state) => state.values.fieldB);
      return (
        <ConvexProvider client={convexClient}>
          <QueryClientProvider client={queryClient}>
            <NuqsTestingAdapter>
              <VexConfigContext.Provider value={config}>
                <AppForm form={form}>
                  <RelationshipFieldAdmin
                    name="fieldA"
                    fieldDef={fieldDefA}
                    collection={testCollection}
                    readOnly={false}
                  />
                  <RelationshipFieldAdmin
                    name="fieldB"
                    fieldDef={fieldDefB}
                    collection={testCollection}
                    readOnly={false}
                  />
                </AppForm>
                <span data-testid="raw-a">{JSON.stringify(rawA)}</span>
                <span data-testid="raw-b">{JSON.stringify(rawB)}</span>
              </VexConfigContext.Provider>
            </NuqsTestingAdapter>
          </QueryClientProvider>
        </ConvexProvider>
      );
    }

    return render(<Harness />);
  }

  test("selecting a value for the second scalar field leaves the first scalar field's value untouched", async () => {
    const user = userEvent.setup();
    renderSiblingScalarRelationshipFields();

    const fieldAGroup = await screen.findByRole("group", { name: "Field A" });
    await user.click(
      within(fieldAGroup).getByRole("button", { name: /select document/i }),
    );
    await user.click(
      within(await screen.findByRole("dialog", { name: "relationship picker stub" })).getByRole(
        "button",
        { name: "confirm pick" },
      ),
    );

    await waitFor(() =>
      expect(screen.getByTestId("raw-a")).toHaveTextContent('"picked-id"'),
    );

    const fieldBGroup = await screen.findByRole("group", { name: "Field B" });
    await user.click(
      within(fieldBGroup).getByRole("button", { name: /select document/i }),
    );
    await user.click(
      within(await screen.findByRole("dialog", { name: "relationship picker stub" })).getByRole(
        "button",
        { name: "confirm pick" },
      ),
    );

    await waitFor(() =>
      expect(screen.getByTestId("raw-b")).toHaveTextContent('"picked-id"'),
    );
    expect(screen.getByTestId("raw-a")).toHaveTextContent('"picked-id"');
  });
});

/**
 * Array-storage control for the scalar sibling test above (`hasMany:
 * false`, NO `schema` override — the pre-existing storage shape): confirms
 * the sibling-value-independence invariant isn't scalar-specific.
 */
describe("RelationshipFieldAdmin — sibling array-storage fields retain independent values", () => {
  function renderSiblingArrayRelationshipFields() {
    const t = convexTest(schema, testModules);
    const convexClient = createFakeConvexClient(t) as ConvexReactClient;
    const convexQueryClient = new ConvexQueryClient(convexClient);
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { queryFn: convexQueryClient.queryFn(), retry: false },
      },
    });
    convexQueryClient.connect(queryClient);

    const config = defineConfig({ collections: [relationshipTargetCollection] });
    const fieldDefA: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
      ...relationshipFieldFixture.fieldDef,
      hasMany: false,
      required: false,
      label: "Field A",
    };
    const fieldDefB: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
      ...relationshipFieldFixture.fieldDef,
      hasMany: false,
      required: false,
      label: "Field B",
    };

    function Harness() {
      const form = useForm({
        defaultValues: { fieldA: [] as string[], fieldB: [] as string[] },
      });
      const rawA = useStore(form.store, (state) => state.values.fieldA);
      const rawB = useStore(form.store, (state) => state.values.fieldB);
      return (
        <ConvexProvider client={convexClient}>
          <QueryClientProvider client={queryClient}>
            <NuqsTestingAdapter>
              <VexConfigContext.Provider value={config}>
                <AppForm form={form}>
                  <RelationshipFieldAdmin
                    name="fieldA"
                    fieldDef={fieldDefA}
                    collection={testCollection}
                    readOnly={false}
                  />
                  <RelationshipFieldAdmin
                    name="fieldB"
                    fieldDef={fieldDefB}
                    collection={testCollection}
                    readOnly={false}
                  />
                </AppForm>
                <span data-testid="raw-a">{JSON.stringify(rawA)}</span>
                <span data-testid="raw-b">{JSON.stringify(rawB)}</span>
              </VexConfigContext.Provider>
            </NuqsTestingAdapter>
          </QueryClientProvider>
        </ConvexProvider>
      );
    }

    return render(<Harness />);
  }

  test("selecting a value for the second array-storage field leaves the first field's value untouched", async () => {
    const user = userEvent.setup();
    renderSiblingArrayRelationshipFields();

    const fieldAGroup = await screen.findByRole("group", { name: "Field A" });
    await user.click(
      within(fieldAGroup).getByRole("button", { name: /select document/i }),
    );
    await user.click(
      within(await screen.findByRole("dialog", { name: "relationship picker stub" })).getByRole(
        "button",
        { name: "confirm pick" },
      ),
    );

    await waitFor(() =>
      expect(screen.getByTestId("raw-a")).toHaveTextContent('["picked-id"]'),
    );

    const fieldBGroup = await screen.findByRole("group", { name: "Field B" });
    await user.click(
      within(fieldBGroup).getByRole("button", { name: /select document/i }),
    );
    await user.click(
      within(await screen.findByRole("dialog", { name: "relationship picker stub" })).getByRole(
        "button",
        { name: "confirm pick" },
      ),
    );

    await waitFor(() =>
      expect(screen.getByTestId("raw-b")).toHaveTextContent('["picked-id"]'),
    );
    expect(screen.getByTestId("raw-a")).toHaveTextContent('["picked-id"]');
  });
});

/**
 * Deterministic reproduction of the live `storage_shapes` sibling-reset bug
 * (:3020, `ownerId` then `ownerRef`): closing field A's picker and, right
 * after, opening field B's can be followed by a STALE write landing late on
 * the shared `MODALS.relationshipPicker.urlParam` nuqs key, which
 * transiently REASSERTS field A's own name as `activeField` while field
 * B's dialog is open. This test injects the exact observed symptom
 * directly — an independent `useQueryState` consumer on the SAME key
 * writing field A's name back onto the url WHILE field B's picker is
 * legitimately open — and asserts each field's open/closed state is
 * immune to it: `isPickerOpen` is local state inside
 * `RelationshipFieldAdminInner`, touched only by this field's own
 * `setPickerOpen` calls, never re-derived from `activeField` on a later
 * render.
 */
describe("RelationshipFieldAdmin — sibling field isOpen is immune to a stale shared-key write", () => {
  function ChaosReassert({ to }: { to: string }) {
    const [, setActiveField] = useQueryState(MODALS.relationshipPicker.urlParam, parseAsString);
    return (
      <button type="button" onClick={() => void setActiveField(to)}>
        chaos: reassert {to}
      </button>
    );
  }

  function renderWithChaos() {
    const t = convexTest(schema, testModules);
    const convexClient = createFakeConvexClient(t) as ConvexReactClient;
    const convexQueryClient = new ConvexQueryClient(convexClient);
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { queryFn: convexQueryClient.queryFn(), retry: false },
      },
    });
    convexQueryClient.connect(queryClient);

    const config = defineConfig({ collections: [relationshipTargetCollection] });
    const fieldDefA: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
      ...relationshipFieldFixture.fieldDef,
      hasMany: false,
      required: false,
      label: "Field A",
    };
    const fieldDefB: RelationshipField<VexResourceSlug, CollectionFieldMeta> = {
      ...relationshipFieldFixture.fieldDef,
      hasMany: false,
      required: false,
      label: "Field B",
    };

    function Harness() {
      const form = useForm({
        defaultValues: { fieldA: [] as string[], fieldB: [] as string[] },
      });
      return (
        <ConvexProvider client={convexClient}>
          <QueryClientProvider client={queryClient}>
            <NuqsTestingAdapter>
              <VexConfigContext.Provider value={config}>
                <AppForm form={form}>
                  <RelationshipFieldAdmin
                    name="fieldA"
                    fieldDef={fieldDefA}
                    collection={testCollection}
                    readOnly={false}
                  />
                  <RelationshipFieldAdmin
                    name="fieldB"
                    fieldDef={fieldDefB}
                    collection={testCollection}
                    readOnly={false}
                  />
                </AppForm>
                <ChaosReassert to="fieldA" />
              </VexConfigContext.Provider>
            </NuqsTestingAdapter>
          </QueryClientProvider>
        </ConvexProvider>
      );
    }

    return render(<Harness />);
  }

  test("a stale write reasserting field A's name while field B's picker is open does not reopen A or close B", async () => {
    const user = userEvent.setup();
    renderWithChaos();

    const fieldAGroup = await screen.findByRole("group", { name: "Field A" });
    const fieldBGroup = await screen.findByRole("group", { name: "Field B" });

    await user.click(
      within(fieldAGroup).getByRole("button", { name: /select document/i }),
    );
    await user.click(
      within(await screen.findByRole("dialog", { name: "relationship picker stub" })).getByRole(
        "button",
        { name: "confirm pick" },
      ),
    );
    await waitFor(() =>
      expect(within(fieldAGroup).queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await user.click(
      within(fieldBGroup).getByRole("button", { name: /select document/i }),
    );
    await waitFor(() =>
      expect(within(fieldBGroup).getByRole("dialog")).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: "chaos: reassert fieldA" }));

    await waitFor(() => {
      expect(within(fieldBGroup).queryByRole("dialog")).toBeInTheDocument();
      expect(within(fieldAGroup).queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(
      within(within(fieldBGroup).getByRole("dialog")).getByRole("button", { name: "confirm pick" }),
    );
    await waitFor(() =>
      expect(within(fieldBGroup).queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });
});
