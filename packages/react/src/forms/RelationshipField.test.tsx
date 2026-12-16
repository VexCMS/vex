import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { icons } from "lucide-react";
import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { DndProvider } from "../ui/dnd";
import { IconComponentsProvider } from "../ui/Icon";
import { RelationshipField, type RelationshipFieldDocument } from "./RelationshipField";

const { fieldContext, formContext } = createFormHookContexts();
const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { RelationshipField },
  formComponents: {},
});

const filledDoc: RelationshipFieldDocument = { id: "doc_1", title: "Getting Started" };
const searchResult: RelationshipFieldDocument = { id: "doc_2", title: "Advanced Guide" };

function Harness(props: {
  initialValue: string[] | string | undefined;
  hasMany?: boolean;
  max?: number;
  documents?: RelationshipFieldDocument[];
  searchResults?: RelationshipFieldDocument[];
  onSearch?: (query: string) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoading?: boolean;
  onSelect?: (ids: string[]) => void;
  onCreate?: () => void;
  disableCreate?: boolean;
  readOnly?: boolean;
  isPickerOpen?: boolean;
  onPickerOpenChange?: (isPickerOpen: boolean) => void;
  renderDocumentPreview?: (props: { document: RelationshipFieldDocument; index: number }) => ReactNode;
}) {
  const form = useAppForm({ defaultValues: { related: props.initialValue } });
  return (
    <IconComponentsProvider icons={icons}>
      <DndProvider>
        <form.AppForm>
          <form.AppField name="related">
            {(field) => (
              <field.RelationshipField
                label="Related"
                collectionLabel={{ singular: "Document", plural: "Documents" }}
                hasMany={props.hasMany}
                max={props.max}
                readOnly={props.readOnly}
                documents={props.documents ?? []}
                searchResults={props.searchResults ?? []}
                onSearch={props.onSearch ?? (() => {})}
                onLoadMore={props.onLoadMore ?? (() => {})}
                hasMore={props.hasMore ?? false}
                isLoading={props.isLoading ?? false}
                onSelect={props.onSelect}
                onCreate={props.onCreate}
                disableCreate={props.disableCreate}
                isPickerOpen={props.isPickerOpen}
                onPickerOpenChange={props.onPickerOpenChange}
                renderDocumentPreview={props.renderDocumentPreview}
              />
            )}
          </form.AppField>
          <form.Subscribe selector={(state) => state.values.related}>
            {(value) => <output data-testid="value-probe">{JSON.stringify(value ?? null)}</output>}
          </form.Subscribe>
        </form.AppForm>
      </DndProvider>
    </IconComponentsProvider>
  );
}

describe("RelationshipField: empty and filled states", () => {
  it("renders the empty state with a Select button when there are no documents", () => {
    render(<Harness initialValue={undefined} />);
    expect(screen.getByText("No documents selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /select documents/i })).toBeInTheDocument();
  });

  it("renders one row per resolved document, with its title", () => {
    render(<Harness initialValue={["doc_1"]} documents={[filledDoc]} />);
    expect(screen.getByText("Getting Started")).toBeInTheDocument();
  });

  it("shows Create only when onCreate is given and disableCreate is unset, hides it when disableCreate is true", () => {
    const { rerender } = render(<Harness initialValue={undefined} onCreate={vi.fn()} />);
    expect(screen.getByRole("button", { name: /create document/i })).toBeInTheDocument();
    rerender(<Harness initialValue={undefined} onCreate={vi.fn()} disableCreate />);
    expect(screen.queryByRole("button", { name: /create document/i })).not.toBeInTheDocument();
  });
});

describe("RelationshipField: picker selection commits the right stored shape", () => {
  it("commits a bare string (not an array) when hasMany is false", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Harness initialValue={undefined} searchResults={[searchResult]} onSelect={onSelect} />);
    await user.click(screen.getByRole("button", { name: /select documents/i }));
    await user.click(screen.getByText("Advanced Guide"));
    await user.click(screen.getByRole("button", { name: "Select" }));
    expect(screen.getByTestId("value-probe")).toHaveTextContent('"doc_2"');
    expect(onSelect).toHaveBeenCalledWith(["doc_2"]);
  });

  it("commits an array of ids when hasMany is true", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue={[]} hasMany searchResults={[searchResult]} />);
    await user.click(screen.getByRole("button", { name: /select documents/i }));
    await user.click(screen.getByText("Advanced Guide"));
    await user.click(screen.getByRole("button", { name: /^select/i }));
    expect(screen.getByTestId("value-probe")).toHaveTextContent('["doc_2"]');
  });

  it("calls onSearch with the typed text and onLoadMore when 'Load more' is clicked", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const onLoadMore = vi.fn();
    render(
      <Harness
        initialValue={undefined}
        searchResults={[searchResult]}
        onSearch={onSearch}
        onLoadMore={onLoadMore}
        hasMore
      />,
    );
    await user.click(screen.getByRole("button", { name: /select documents/i }));
    await user.type(screen.getByPlaceholderText("Search Documents…"), "adv");
    expect(onSearch).toHaveBeenLastCalledWith("adv");
    await user.click(screen.getByRole("button", { name: /load more/i }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});

describe("RelationshipField: remove, clear, readOnly", () => {
  it("removing the only document for a single-select field commits undefined", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue={["doc_1"]} documents={[filledDoc]} />);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.getByTestId("value-probe")).toHaveTextContent("null");
  });

  it("Clear commits an empty array", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue={["doc_1"]} hasMany documents={[filledDoc]} />);
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByTestId("value-probe")).toHaveTextContent("[]");
  });

  it("disables every control when readOnly", () => {
    render(<Harness initialValue={["doc_1"]} documents={[filledDoc]} readOnly />);
    expect(screen.getByRole("button", { name: /select documents/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
  });
});

describe("RelationshipField: renderDocumentPreview override", () => {
  function CustomPreview(props: { document: RelationshipFieldDocument; index: number }) {
    return <span>Preview #{props.index}: {props.document.title}</span>;
  }

  it("renders the override instead of the plain title in filled rows", () => {
    render(<Harness initialValue={["doc_1"]} documents={[filledDoc]} renderDocumentPreview={CustomPreview} />);
    expect(screen.getByText("Preview #0: Getting Started")).toBeInTheDocument();
    expect(screen.queryByText("Getting Started", { selector: "span:not(:has(*))" })).not.toBeInTheDocument();
  });

  it("renders the override in picker result rows too", async () => {
    const user = userEvent.setup();
    render(
      <Harness initialValue={undefined} searchResults={[searchResult]} renderDocumentPreview={CustomPreview} />,
    );
    await user.click(screen.getByRole("button", { name: /select documents/i }));
    expect(screen.getByText("Preview #0: Advanced Guide")).toBeInTheDocument();
  });

  it("falls back to the plain title when no override is given", () => {
    render(<Harness initialValue={["doc_1"]} documents={[filledDoc]} />);
    expect(screen.getByText("Getting Started")).toBeInTheDocument();
  });
});

describe("RelationshipField: controlled picker open state", () => {
  it("opens via onPickerOpenChange instead of local state when isPickerOpen is given, and stays open until the prop flips", async () => {
    const user = userEvent.setup();
    const onPickerOpenChange = vi.fn();
    const { rerender } = render(
      <Harness initialValue={undefined} isPickerOpen={false} onPickerOpenChange={onPickerOpenChange} />,
    );
    await user.click(screen.getByRole("button", { name: /select documents/i }));
    expect(onPickerOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(<Harness initialValue={undefined} isPickerOpen onPickerOpenChange={onPickerOpenChange} />);
    await act(async () => {});
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
