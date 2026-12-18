import { createElement, type ReactNode } from "react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { defineConfig, defineCollection, text, type TDocument } from "@vexcms/core";
import { VexConfigProvider } from "../../config/VexConfigContext";
import { VexAuthProvider } from "../../auth/VexAuthContext";
import { getCollectionColumnDefs } from "../../fields";
import { ListViewContextProvider, type ListViewContextState } from "./ListViewContext";
import { ListViewLayout } from "./ListViewLayout";
import { expectNoA11yViolations } from "../../testing/a11y";

// `ListViewToolbar`'s own `ListViewModifiedControls` calls `useSavedListViews()`/
// `useSaveView()` unconditionally regardless of `tabsSlot` (it only replaces the
// `SavedListViewTabs` row, not the toolbar) — same lightweight stubs
// `ListViewToolbar.test.tsx` already established, reused verbatim here rather than
// mounting a real Convex client/`ConvexProvider`.
vi.mock("convex/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("convex/react")>();
  return { ...actual, useConvex: () => ({ url: "https://example.convex.cloud" }) };
});

vi.mock("@convex-dev/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@convex-dev/react-query")>();
  return {
    ...actual,
    convexQuery: (reference: unknown, args: unknown) => ({ __reference: reference, __args: args }),
    useConvexMutation: () => async () => {},
  };
});

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...actual,
    useQuery: (options: { __reference?: unknown; initialData?: unknown }) =>
      "__reference" in options
        ? { data: options.initialData ?? [], isPending: false }
        : { data: undefined, isPending: true },
    useMutation: () => ({ mutateAsync: async () => {}, isPending: false }),
  };
});

const collection = defineCollection({
  slug: "pages",
  labels: { singular: "Page", plural: "Pages" },
  fields: {
    title: text({ required: false }),
    slug: text({ required: false }),
  },
});

const testConfig = defineConfig({ collections: [collection] });

const sampleRows: TDocument[] = Array.from({ length: 7 }, (_, index) => ({
  _id: `row-${index}`,
  title: `Sample page ${index}`,
  slug: `sample-page-${index}`,
}) as unknown as TDocument);

const columns = getCollectionColumnDefs({ collection });

function renderLayout(props: { tabsSlot?: ReactNode }) {
  const value: ListViewContextState = {
    collection,
    urlState: {
      q: "",
      qf: undefined,
      sort: undefined,
      filter: undefined,
      size: undefined,
      view: undefined,
      peek: undefined,
      setQ: vi.fn(),
      setQf: vi.fn(),
      setSort: vi.fn(),
      setFilter: vi.fn(),
      setSize: vi.fn(),
      setView: vi.fn(),
      setPeek: vi.fn(),
      applyView: vi.fn(),
    } as unknown as ListViewContextState["urlState"],
    selection: {
      selectedIds: [],
      selectedDocs: [],
      setSelectedIds: vi.fn(),
      canDelete: false,
    },
    density: "comfortable",
    onDensityChange: vi.fn(),
    columns: [{ field: "title" }, { field: "slug" }],
    onColumnsChange: vi.fn(),
    onColumnsStateChange: vi.fn(),
    peekWidth: 384,
    peekWidthTouched: false,
    onPeekWidthChange: vi.fn(),
    columnMenuEntries: [
      { field: "title", label: "Title", hideable: true },
      { field: "slug", label: "Slug", hideable: true },
    ],
    hasActiveView: false,
    isSearchFetching: false,
    onInspect: vi.fn(),
    viewPrefetch: {
      onTabPointerEnter: vi.fn(),
      onTabPointerLeave: vi.fn(),
      onTabFocus: vi.fn(),
      pendingViewId: undefined,
    } as unknown as ListViewContextState["viewPrefetch"],
    filterValueTitles: {},
    setFilterValueTitle: vi.fn(),
  };

  return render(
    createElement(NuqsTestingAdapter, {
      children: createElement(VexConfigProvider, {
        config: testConfig,
        children: createElement(VexAuthProvider, {
          value: { user: { _id: "u1", roles: "admin" } } as never,
          children: createElement(ListViewContextProvider, {
            value,
            children: createElement(ListViewLayout, {
              collection,
              rows: sampleRows,
              columns,
              isDone: true,
              isPending: false,
              totalCount: 7,
              canCreate: true,
              canDelete: false,
              initialPreferences: { density: "comfortable", chipsVisible: true, peekWidth: 384, peekTab: "fields" },
              tabsSlot: props.tabsSlot,
            }),
          }),
        }),
      }),
    }),
  );
}

describe("ListViewLayout", () => {
  it("renders the given rows and the footer's exact count text", async () => {
    renderLayout({ tabsSlot: createElement("div", { "data-testid": "inert-tabs" }, "All") });
    // `DataTable`'s `ScrollArea` measures its viewport via a `ResizeObserver` effect
    // that fires after the initial commit — flushed here so the console guard
    // doesn't see an unwrapped state update.
    await act(async () => {});

    for (const row of sampleRows) {
      expect(screen.getByText(row.title as string)).toBeInTheDocument();
    }
    expect(screen.getByText((_, node) => node?.textContent === "Showing 7 of 7")).toBeInTheDocument();
  });

  it("renders tabsSlot content and never mounts SavedListViewTabs", async () => {
    renderLayout({ tabsSlot: createElement("div", { "data-testid": "inert-tabs" }, "All views") });
    await act(async () => {});

    expect(screen.getByTestId("inert-tabs")).toBeInTheDocument();
    expect(screen.getByText("All views")).toBeInTheDocument();
    // `SavedListViewTabs` renders Radix `Tabs.List`/`role="tablist"` — absent once `tabsSlot` replaces it.
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  // Regression for a real axe `td-has-header` finding (PR #120 lighthouse CI): with
  // `enableRowSelection` always on plus `useColumnsWithActions`'s trailing column, this
  // table always has 4+ `<th>` columns (select, title, slug, actions) and 7 rows — large
  // enough that axe's `td-has-header` check (>= 3 rows/cols) applies. The actions column's
  // header cell used to render completely empty (`header: ""`), so axe found no non-empty
  // header associated with the actions column's `<td>` cells.
  it("has no axe violations, including td-has-header on the actions column", async () => {
    const { container } = renderLayout({
      tabsSlot: createElement("div", { "data-testid": "inert-tabs" }, "All"),
    });
    await act(async () => {});
    await expectNoA11yViolations(container);
  });
});
