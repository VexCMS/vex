"use client";

import { fieldLabel } from "../fieldLabel";
import type { ReactNode } from "react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { type CommitTsField as CommitTsFieldDef, type FieldComponentProps } from "@vexcms/core";
import { CommitTsField } from "../../forms";
import { AdminFieldBinding } from "../AdminFieldBinding";

/**
 * `commitTs` admin field — maps `fieldDef` to `@vexcms/react/form`'s
 * `CommitTsField` props. Never renders an editable control: a `commitTs`
 * field's value is stamped by Convex at commit, never set through the
 * admin form.
 *
 * @param props - {@link FieldComponentProps} narrowed to `CommitTsField`.
 * @returns `CommitTsField`, configured for this field instance.
 */
export function CommitTsFieldAdmin(
  props: FieldComponentProps<{}, CommitTsFieldDef> & { field?: AnyFieldApi },
): ReactNode {
  return (
    <AdminFieldBinding name={props.name} field={props.field}>
      <CommitTsField label={fieldLabel({ label: props.fieldDef.label, name: props.name })} format={props.fieldDef.admin.format} />
    </AdminFieldBinding>
  );
}
