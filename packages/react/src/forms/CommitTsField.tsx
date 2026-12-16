"use client";

import { useId, type ReactNode } from "react";
import { format as formatDate, formatDistanceToNow } from "date-fns";
import { useFieldContext } from "./formContext";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { LocalDateTime } from "../ui/LocalDateTime";
import { cn } from "../utils/cn";

/** Display format for {@link CommitTsField}'s value. */
export type CommitTsFieldFormat = "date" | "datetime" | "relative";

/** Props for {@link CommitTsField}. */
export interface CommitTsFieldProps {
  /** Rendered above the value; falls back to the field's form path when omitted. */
  label?: string;
  /** `"datetime"` (default) shows date+time; `"date"` hides the time; `"relative"` shows "3 hours ago". The tooltip always shows the full datetime with seconds. */
  format?: CommitTsFieldFormat;
  className?: string;
}

function formatCommitTsValue(value: number, format: CommitTsFieldFormat): string {
  const date = new Date(value);
  if (format === "relative") return formatDistanceToNow(date, { addSuffix: true });
  if (format === "date") return formatDate(date, "MMM d, yyyy");
  return formatDate(date, "MMM d, yyyy h:mm a");
}

function formatCommitTsTooltip(value: number): string {
  return formatDate(new Date(value), "MMM d, yyyy h:mm:ss a");
}

/**
 * A read-only timestamp field bound to the nearest `<form.AppField
 * name="...">` — never editable; a `commitTs` value is stamped at commit,
 * never set through a form. Renders nothing while the value is `undefined`.
 *
 * @param props - See {@link CommitTsFieldProps}.
 * @returns A labelled, formatted value with the full datetime in a tooltip, or `null`.
 */
export function CommitTsField(props: CommitTsFieldProps): ReactNode {
  const field = useFieldContext<number | undefined>();
  const labelId = useId();
  const value = field.state.value;
  if (value === undefined) return null;
  const format = props.format ?? "datetime";
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-disabled="true"
      data-disabled="true"
      className={cn("group/field space-y-1 rounded-sm border-2 border-border p-3 text-sm", props.className)}
    >
      <span id={labelId} className="text-muted-foreground group-data-[disabled=true]/field:opacity-50">
        {props.label ?? field.name}
      </span>
      <p className="group-data-[disabled=true]/field:opacity-50">
        <TooltipProvider delay={1000}>
          <Tooltip>
            <TooltipTrigger
              render={
                <span>
                  <LocalDateTime value={value} format={(ms) => formatCommitTsValue(ms, format)} />
                </span>
              }
            />
            <TooltipContent>
              <LocalDateTime value={value} format={formatCommitTsTooltip} />
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </p>
    </div>
  );
}
