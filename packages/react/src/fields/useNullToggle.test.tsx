import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "@tanstack/react-form";
import type { AnyFormApi } from "../forms";
import type { NullToggleFieldApi } from "./useNullToggle";
import { useNullToggle } from "./useNullToggle";

type Doc = { note: Record<string, unknown> | null };

function NoteField(props: { field: NullToggleFieldApi<Record<string, unknown> | null>; emptyValue: Record<string, unknown> }) {
  const { isNull, onIsNullChange } = useNullToggle({
    field: props.field,
    nullable: true,
    emptyValue: () => props.emptyValue,
  });
  return (
    <div>
      <output data-testid="value">{JSON.stringify(props.field.state.value)}</output>
      <output data-testid="is-null">{String(isNull)}</output>
      <button type="button" onClick={() => onIsNullChange?.(!isNull)}>
        Toggle
      </button>
    </div>
  );
}

function Harness(props: { defaultValues: Doc; emptyValue: Record<string, unknown> }) {
  const form = useForm({ defaultValues: props.defaultValues });
  return (
    <form.Field name="note">
      {(field) => <NoteField field={field} emptyValue={props.emptyValue} />}
    </form.Field>
  );
}

function NoteFieldLoaded(props: { field: NullToggleFieldApi<Record<string, unknown> | null> }) {
  const { isNull, onIsNullChange } = useNullToggle({
    field: props.field,
    nullable: true,
    emptyValue: () => ({}),
  });
  return (
    <div>
      <output data-testid="value">{JSON.stringify(props.field.state.value)}</output>
      <button type="button" onClick={() => onIsNullChange?.(!isNull)}>
        Toggle
      </button>
    </div>
  );
}

function LoadedNullHarness(props: { formRef: { current: AnyFormApi | undefined } }) {
  const form = useForm({ defaultValues: { note: { text: "from stored version" } } as Doc });
  props.formRef.current = form as AnyFormApi;
  return <form.Field name="note">{(field) => <NoteFieldLoaded field={field} />}</form.Field>;
}

function NoteFieldSwitchable(props: { field: NullToggleFieldApi<Record<string, unknown> | null> }) {
  const { isNull, onIsNullChange } = useNullToggle({
    field: props.field,
    nullable: true,
    emptyValue: () => ({ empty: true }),
  });
  return (
    <div>
      <output data-testid="value">{JSON.stringify(props.field.state.value)}</output>
      <button type="button" onClick={() => onIsNullChange?.(!isNull)}>
        Toggle
      </button>
    </div>
  );
}

function SwitchableHarness(props: { defaultValues: Doc; formRef: { current: AnyFormApi | undefined } }) {
  const form = useForm({ defaultValues: props.defaultValues });
  props.formRef.current = form as AnyFormApi;
  return <form.Field name="note">{(field) => <NoteFieldSwitchable field={field} />}</form.Field>;
}

function NoteFieldNotNullable(props: { field: NullToggleFieldApi<Record<string, unknown> | null> }) {
  const { isNull, onIsNullChange } = useNullToggle({
    field: props.field,
    nullable: false,
    emptyValue: () => ({}),
  });
  return <output data-testid="result">{JSON.stringify({ isNull, hasToggle: onIsNullChange !== undefined })}</output>;
}

function NotNullableHarness() {
  const form = useForm({ defaultValues: { note: { text: "x" } } as Doc });
  return <form.Field name="note">{(field) => <NoteFieldNotNullable field={field} />}</form.Field>;
}

function NoteFieldOnRestore(props: { field: NullToggleFieldApi<Record<string, unknown> | null>; restored: unknown[] }) {
  const { isNull, onIsNullChange } = useNullToggle({
    field: props.field,
    nullable: true,
    emptyValue: () => ({}),
    onRestore: (value) => props.restored.push(value),
  });
  return (
    <button type="button" onClick={() => onIsNullChange?.(!isNull)}>
      Toggle
    </button>
  );
}

function OnRestoreHarness(props: { restored: unknown[] }) {
  const form = useForm({ defaultValues: { note: { text: "restorable" } } as Doc });
  return <form.Field name="note">{(field) => <NoteFieldOnRestore field={field} restored={props.restored} />}</form.Field>;
}

describe("useNullToggle", () => {
  it("checking Null writes null, and the typed value survives in memory for restore", async () => {
    const user = userEvent.setup();
    render(<Harness defaultValues={{ note: { text: "hello" } }} emptyValue={{}} />);
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("is-null")).toHaveTextContent("true");
    expect(screen.getByTestId("value")).toHaveTextContent("null");
  });

  it("unchecking after typing restores the in-session value typed before Null was checked", async () => {
    const user = userEvent.setup();
    render(<Harness defaultValues={{ note: { text: "typed" } }} emptyValue={{}} />);
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("value")).toHaveTextContent("null");
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("value")).toHaveTextContent(JSON.stringify({ text: "typed" }));
  });

  it("unchecking with no in-session memory restores the viewed version's stored value (form defaults)", async () => {
    const user = userEvent.setup();
    const formRef: { current: AnyFormApi | undefined } = { current: undefined };
    render(<LoadedNullHarness formRef={formRef} />);
    act(() => {
      formRef.current!.setFieldValue("note", null);
    });
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("value")).toHaveTextContent(JSON.stringify({ text: "from stored version" }));
  });

  it("falls back to the empty default when there is nothing to restore (stored value also null)", async () => {
    const user = userEvent.setup();
    render(<Harness defaultValues={{ note: null }} emptyValue={{ empty: true }} />);
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("value")).toHaveTextContent(JSON.stringify({ empty: true }));
  });

  it("clears the remembered in-session value when the viewed document's stored value changes identity", async () => {
    const user = userEvent.setup();
    const formRef: { current: AnyFormApi | undefined } = { current: undefined };
    const view = render(<SwitchableHarness defaultValues={{ note: { text: "session A" } }} formRef={formRef} />);
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("value")).toHaveTextContent("null");

    act(() => {
      view.rerender(<SwitchableHarness defaultValues={{ note: null }} formRef={formRef} />);
      formRef.current!.reset({ note: null });
    });
    expect(screen.getByTestId("value")).toHaveTextContent("null");

    await user.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("value")).toHaveTextContent(JSON.stringify({ empty: true }));
  });

  it("is a no-op when the field is not nullable", () => {
    render(<NotNullableHarness />);
    expect(screen.getByTestId("result")).toHaveTextContent(
      JSON.stringify({ isNull: false, hasToggle: false }),
    );
  });

  it("calls onRestore with the resolved value before writing it", async () => {
    const user = userEvent.setup();
    const restored: unknown[] = [];
    render(<OnRestoreHarness restored={restored} />);
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    expect(restored).toEqual([{ text: "restorable" }]);
  });
});
