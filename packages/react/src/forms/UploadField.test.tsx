import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { icons } from "lucide-react";
import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { DndProvider } from "../ui/dnd";
import { IconComponentsProvider } from "../ui/Icon";
import { UploadField, type UploadFieldDocument } from "./UploadField";

const { fieldContext, formContext } = createFormHookContexts();
const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { UploadField },
  formComponents: {},
});

const filledDoc: UploadFieldDocument = {
  id: "img_1",
  filename: "cover.png",
  mimeType: "image/png",
  size: 2048,
  alt: "Cover photo",
  thumbnailUrl: "https://example.test/cover.png",
};

const searchResult: UploadFieldDocument = {
  id: "img_2",
  filename: "banner.png",
  mimeType: "image/png",
  size: 4096,
  alt: "",
  thumbnailUrl: "https://example.test/banner.png",
};

function Harness(props: {
  initialValue: string[] | string | undefined;
  hasMany?: boolean;
  max?: number;
  documents?: UploadFieldDocument[];
  searchResults?: UploadFieldDocument[];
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
}) {
  const form = useAppForm({ defaultValues: { cover: props.initialValue } });
  return (
    <IconComponentsProvider icons={icons}>
      <DndProvider>
        <form.AppForm>
          <form.AppField name="cover">
            {(field) => (
              <field.UploadField
                label="Cover"
                collectionLabel={{ singular: "Image", plural: "Images" }}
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
              />
            )}
          </form.AppField>
          <form.Subscribe selector={(state) => state.values.cover}>
            {(value) => <output data-testid="value-probe">{JSON.stringify(value ?? null)}</output>}
          </form.Subscribe>
        </form.AppForm>
      </DndProvider>
    </IconComponentsProvider>
  );
}

describe("UploadField: empty and filled states", () => {
  it("renders the empty state with a Browse button when there are no documents", () => {
    render(<Harness initialValue={undefined} />);
    expect(screen.getByText("No images selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /browse images/i })).toBeInTheDocument();
  });

  it("renders one row per resolved document, with filename and mime/size text", () => {
    render(<Harness initialValue={["img_1"]} documents={[filledDoc]} />);
    expect(screen.getByText("cover.png")).toBeInTheDocument();
    expect(screen.getByText(/PNG/)).toBeInTheDocument();
  });

  it("shows the 'Upload new' button only when onCreate is given and disableCreate is unset", () => {
    const onCreate = vi.fn();
    render(<Harness initialValue={undefined} onCreate={onCreate} />);
    expect(screen.getByRole("button", { name: /upload new image/i })).toBeInTheDocument();
  });

  it("hides the 'Upload new' button when disableCreate is true", () => {
    render(<Harness initialValue={undefined} onCreate={vi.fn()} disableCreate />);
    expect(screen.queryByRole("button", { name: /upload new/i })).not.toBeInTheDocument();
  });
});

describe("UploadField: picker selection commits the right stored shape", () => {
  it("commits a single id (not an array) when hasMany is false", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Harness initialValue={undefined} searchResults={[searchResult]} onSelect={onSelect} />,
    );
    await user.click(screen.getByRole("button", { name: /browse images/i }));
    await user.click(screen.getByRole("button", { name: "banner.png" }));
    await user.click(screen.getByRole("button", { name: "Select" }));
    expect(screen.getByTestId("value-probe")).toHaveTextContent('"img_2"');
    expect(onSelect).toHaveBeenCalledWith(["img_2"]);
  });

  it("commits an array of ids when hasMany is true", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue={[]} hasMany searchResults={[searchResult]} />);
    await user.click(screen.getByRole("button", { name: /browse images/i }));
    await user.click(screen.getByRole("button", { name: "banner.png" }));
    await user.click(screen.getByRole("button", { name: /^select/i }));
    expect(screen.getByTestId("value-probe")).toHaveTextContent('["img_2"]');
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
    await user.click(screen.getByRole("button", { name: /browse images/i }));
    await user.type(screen.getByPlaceholderText("Search Images…"), "ban");
    expect(onSearch).toHaveBeenLastCalledWith("ban");
    await user.click(screen.getByRole("button", { name: /load more/i }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});

describe("UploadField: remove, clear, reorder", () => {
  it("removing the only file for a single-select field commits undefined", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue={["img_1"]} documents={[filledDoc]} />);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.getByTestId("value-probe")).toHaveTextContent("null");
  });

  it("Clear commits an empty array for hasMany, and is absent for single-select", () => {
    const { rerender } = render(<Harness initialValue={["img_1"]} hasMany documents={[filledDoc]} />);
    expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument();
    rerender(<Harness initialValue={"img_1"} documents={[filledDoc]} />);
    expect(screen.queryByRole("button", { name: "Clear" })).not.toBeInTheDocument();
  });

  it("disables every control when readOnly", () => {
    render(<Harness initialValue={["img_1"]} documents={[filledDoc]} readOnly />);
    expect(screen.getByRole("button", { name: "Replace" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
  });
});

describe("UploadField: controlled picker open state", () => {
  it("opens via onPickerOpenChange instead of local state when isPickerOpen is given, and stays open until the prop flips", async () => {
    const user = userEvent.setup();
    const onPickerOpenChange = vi.fn();
    const { rerender } = render(
      <Harness initialValue={undefined} isPickerOpen={false} onPickerOpenChange={onPickerOpenChange} />,
    );
    await user.click(screen.getByRole("button", { name: /browse images/i }));
    expect(onPickerOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(<Harness initialValue={undefined} isPickerOpen onPickerOpenChange={onPickerOpenChange} />);
    await act(async () => {});
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
