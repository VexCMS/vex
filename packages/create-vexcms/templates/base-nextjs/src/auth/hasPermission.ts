"use client";

import { hasPermission as hasPermissionCore, type HasPermissionProps } from "@vexcms/core";

import { useAuth } from "~/context/AuthContext";

import { access } from "./access";

type Subjects = NonNullable<typeof access.__subjects>;
/**
 * Client-side permission check for UI affordances (advisory — server guards
 * enforce). Kept alongside `@vexcms/react`'s `usePermission` since the
 * frontend tree is not wrapped in the Vex providers.
 *
 * @param props.resource - Subject slug (collection/global/media/`adminPanel`).
 * @param props.action - Action to check.
 * @param props.data - The concrete document for an exact per-doc check.
 * @param props.scope - How to answer when a check needs the document and
 *   `data` was not supplied: `"all"` (default) → false, `"any"` → true,
 *   `"doc"` → throws. No effect when `data` is given.
 * @returns The permission boolean.
 */
export function hasPermission<TSubject extends keyof Subjects, TData extends object = object>(
  props: Omit<
    HasPermissionProps<Subjects, TSubject, TData>,
    "access" | "organization" | "user" | "changes"
  >,
): boolean {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { user, organization } = useAuth();
  return hasPermissionCore({
    access,
    user,
    organization,
    ...props,
  });
}
