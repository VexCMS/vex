"use client"

import { createFormHook } from "@tanstack/react-form"
import {
  ArrayField,
  BlocksField,
  BytesField,
  CheckboxField,
  ColorField,
  CommitTsField,
  DateField,
  EmailField,
  GroupField,
  JsonField,
  KeyValueField,
  NumberField,
  RelationshipField,
  SelectField,
  TextareaField,
  TextField,
  UploadField,
  UrlField,
  VariantField,
  fieldContext,
  formContext,
} from "@vexcms/react/form"

/**
 * www's own TanStack app form — every `@vexcms/react/form` leaf, including
 * the upload/relationship/commitTs leaves, registered exactly once. The
 * hero demo (`CodeShowcase/DemoPipeline.tsx`) and the field explorer both
 * build their forms from this hook. Lives only inside dynamic islands —
 * nothing here is statically imported by a page route.
 */
export const { useAppForm: useDemoForm } = createFormHook({
  fieldComponents: {
    ArrayField,
    BlocksField,
    BytesField,
    CheckboxField,
    ColorField,
    CommitTsField,
    DateField,
    EmailField,
    GroupField,
    JsonField,
    KeyValueField,
    NumberField,
    RelationshipField,
    SelectField,
    TextareaField,
    TextField,
    UploadField,
    UrlField,
    VariantField,
  },
  fieldContext,
  formComponents: {},
  formContext,
})
