"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatDistanceToNow } from "date-fns";
import { CheckIcon } from "lucide-react";
import { toast } from "sonner";
import type { AutosaveStatus } from "./useAutosave";

/** How long the "Saved" checkmark stays up before fading to the persistent relative-time label. */
const SAVED_LABEL_MS = 3000;

/** How often the persistent "Autosaved …" label's relative time re-renders while it's showing. */
const RELATIVE_TIME_TICK_MS = 30_000;

/** Minimum gap between two "Changes autosaved" toasts — keyboard-triggered autosaves fire every few seconds, the toast must not. */
const TOAST_THROTTLE_MS = 2 * 60 * 1000;

/**
 * The visible phase {@link useAutosaveIndicatorPhase} derives from {@link AutosaveStatus} —
 * deliberately smaller than `AutosaveStatus` (no `"error"`): a failed autosave has nothing new to
 * show here, the next successful save (or the user's own manual Save) replaces it.
 *
 * `"idle"` covers two renders: before the first save (nothing shown) and the persistent label
 * after `"saved"` has faded (shown whenever `lastSavedAt` is set) — {@link AutosaveIndicator}
 * tells them apart via `lastSavedAt`, not via a distinct phase.
 */
export type AutosaveIndicatorPhase = "idle" | "saving" | "saved";

/**
 * Derives {@link AutosaveIndicatorPhase} from `useAutosave`'s own `status`/`lastSavedAt`, adding
 * the one piece of state `useAutosave` itself does not track: how long the "saved" checkmark has
 * been up. `status` stays `"saved"` forever after a successful save (there is nothing in
 * `useAutosave` to revert it) — this hook is what turns that into "`"saved"` for
 * {@link SAVED_LABEL_MS}, then `"idle"`" so the header can fade the checkmark to the quieter
 * persistent label.
 *
 * @param props.status - The owning `useAutosave`'s current status.
 * @param props.lastSavedAt - The owning `useAutosave`'s `lastSavedAt`.
 * @param props.savedLabelMs - Override for {@link SAVED_LABEL_MS} (tests only).
 * @returns The current phase.
 */
export function useAutosaveIndicatorPhase(props: {
  status: AutosaveStatus;
  lastSavedAt: number | null;
  savedLabelMs?: number;
}): AutosaveIndicatorPhase {
  const [phase, setPhase] = useState<AutosaveIndicatorPhase>("idle");

  useEffect(() => {
    if (props.status === "saving") {
      setPhase("saving");
      return;
    }
    if (props.status === "saved" && props.lastSavedAt !== null) {
      setPhase("saved");
      const timeoutId = setTimeout(() => setPhase("idle"), props.savedLabelMs ?? SAVED_LABEL_MS);
      return () => clearTimeout(timeoutId);
    }
    // `"idle"`/`"error"`: leave the phase as it is — an error mid-debounce must not blank out a
    // still-valid "Saved"/persistent label from the last successful save.
    return undefined;
  }, [props.status, props.lastSavedAt, props.savedLabelMs]);

  return phase;
}

/** Props shared by {@link AutosaveIndicator}'s two render paths. */
export interface AutosaveIndicatorProps {
  /** The owning `useAutosave`'s current status. */
  status: AutosaveStatus;
  /** The owning `useAutosave`'s `lastSavedAt`. */
  lastSavedAt: number | null;
  /**
   * `true` on small screens where an inline label would crowd or wrap the header row. Renders
   * nothing inline and instead fires a throttled `sonner` toast on each successful autosave.
   */
  isMobile: boolean;
}

/**
 * Autosave status for a collection/global edit view's header — renders to the LEFT of
 * `DocumentEditActionsMenu` (the ⋯ menu) on a wide header, a throttled toast on a narrow one.
 *
 * Deliberately `position: absolute`, anchored via `right-full` to the left edge of its
 * containing block (the header's `actionsRef` row, rendered `relative` by both
 * `CollectionEditView`/`GlobalEditView` for exactly this), rather than a normal flex child: the
 * label's own text changes width on every phase transition (`"Saving…"` → checkmarked `"Saved"` →
 * `"Autosaved <relative time>"`, each a different length), and nothing to its right —
 * `DocumentEditActionsMenu`'s ⋯ button, the status badge, Save/Cancel/Publish — may shift as it
 * does. Taking it out of flow means its width changes affect nothing: it grows LEFTWARD, into
 * whatever empty header background sits between the truncating title and the actions row,
 * instead of pushing a flex sibling. `pointer-events-none` so it never steals a click from
 * whatever it happens to overlap (the title never has interactive content there, but nothing
 * guarantees that project-wide).
 *
 * Desktop/wide (`props.isMobile === false`): `"Saving…"` while a save is in flight, then a
 * checkmarked `"Saved"` for a few seconds ({@link useAutosaveIndicatorPhase}), fading to a subtle
 * persistent `"Autosaved <relative time>"` (the same `date-fns` `formatDistanceToNow` phrasing
 * `CommitTsField`'s `format: "relative"` uses) that keeps ticking for as long as the view stays
 * mounted. Renders nothing before the first autosave.
 *
 * Small screens (`props.isMobile === true`): renders no inline text at all — the header row has
 * no room for it without wrapping or changing `useHeaderActionsCollapse`'s collapse behavior.
 * Instead, each successful autosave calls `toast("Changes autosaved")`, throttled to at most once
 * per {@link TOAST_THROTTLE_MS} so a burst of keystroke-triggered saves doesn't spam toasts.
 *
 * @param props - See {@link AutosaveIndicatorProps}.
 * @returns The absolutely-positioned label, or `null` on mobile (where a toast fires instead) or
 *   before the first autosave.
 */
export function AutosaveIndicator(props: AutosaveIndicatorProps): ReactNode {
  const { status, lastSavedAt, isMobile } = props;
  const phase = useAutosaveIndicatorPhase({ status, lastSavedAt });
  const lastToastAtRef = useRef(0);
  // Forces a re-render every `RELATIVE_TIME_TICK_MS` so the persistent label's relative time
  // ("a minute ago" → "2 minutes ago") stays current without depending on `status` changing again.
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!isMobile) return;
    if (phase !== "saved" || lastSavedAt === null) return;
    const now = Date.now();
    if (now - lastToastAtRef.current < TOAST_THROTTLE_MS) return;
    lastToastAtRef.current = now;
    toast("Changes autosaved");
  }, [isMobile, phase, lastSavedAt]);

  useEffect(() => {
    if (isMobile || phase !== "idle" || lastSavedAt === null) return;
    const intervalId = setInterval(() => setTick((t) => t + 1), RELATIVE_TIME_TICK_MS);
    return () => clearInterval(intervalId);
  }, [isMobile, phase, lastSavedAt]);

  if (isMobile) return null;

  let content: ReactNode;
  if (phase === "saving") {
    content = "Saving…";
  } else if (phase === "saved") {
    content = (
      <>
        <CheckIcon className="size-3.5" />
        Saved
      </>
    );
  } else if (lastSavedAt !== null) {
    content = `Autosaved ${formatDistanceToNow(lastSavedAt, { addSuffix: true })}`;
  } else {
    // phase === "idle" and never saved yet.
    return null;
  }

  return (
    <span className="pointer-events-none absolute top-1/2 right-full mr-2 flex -translate-y-1/2 items-center gap-1 text-sm whitespace-nowrap text-muted-foreground">
      {content}
    </span>
  );
}
