import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { CommitTsField } from "./CommitTsField";

const { fieldContext, formContext } = createFormHookContexts();
const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { CommitTsField },
  formComponents: {},
});

function Harness(props: { initialValue: number | undefined; label?: string; format?: "date" | "datetime" | "relative" }) {
  const form = useAppForm({ defaultValues: { updatedAt: props.initialValue } });
  return (
    <form.AppForm>
      <form.AppField name="updatedAt">
        {(field) => <field.CommitTsField label={props.label} format={props.format} />}
      </form.AppField>
    </form.AppForm>
  );
}

describe("CommitTsField", () => {
  it("renders nothing when the value is undefined", () => {
    const { container } = render(<Harness initialValue={undefined} label="Updated At" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders the label and formatted value, with the full datetime in a tooltip", async () => {
    const timestamp = Date.UTC(2025, 5, 15, 14, 30);
    render(<Harness initialValue={timestamp} label="Updated At" />);
    expect(screen.getByText("Updated At")).toBeInTheDocument();
    expect(screen.getByText("Jun 15, 2025 2:30 PM")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.hover(screen.getByText("Jun 15, 2025 2:30 PM"));
    expect(await screen.findByText("Jun 15, 2025 2:30:00 PM", {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it("always marks its group disabled, muting the label like a locked/system field", () => {
    render(<Harness initialValue={Date.UTC(2025, 5, 15, 14, 30)} label="Updated At" />);
    const group = screen.getByRole("group");
    expect(group).toHaveAttribute("data-disabled", "true");
    expect(screen.getByText("Updated At").className).toContain("group-data-[disabled=true]/field:opacity-50");
  });

  it("falls back to the field's form path when no label is set", () => {
    render(<Harness initialValue={Date.UTC(2025, 5, 15, 14, 30)} />);
    expect(screen.getByText("updatedAt")).toBeInTheDocument();
  });

  it("formats via format: relative", () => {
    render(<Harness initialValue={Date.now() - 5 * 60 * 1000} label="Updated At" format="relative" />);
    expect(screen.getByText(/minutes? ago$/)).toBeInTheDocument();
  });

  it("formats via format: date (no time component)", () => {
    render(<Harness initialValue={Date.UTC(2025, 5, 15, 14, 30)} label="Updated At" format="date" />);
    expect(screen.getByText("Jun 15, 2025")).toBeInTheDocument();
  });

  it("formats via format: datetime (the default)", () => {
    render(<Harness initialValue={Date.UTC(2025, 5, 15, 14, 30)} label="Updated At" format="datetime" />);
    expect(screen.getByText("Jun 15, 2025 2:30 PM")).toBeInTheDocument();
  });
});
